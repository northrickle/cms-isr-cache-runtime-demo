import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { runScenario } from "./scenario.mjs";
import { createManagementApiClient, createTestStory } from "./storyblok.mjs";

export function connect(child, timeout = 150_000) {
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  child.stdin.on("error", () => child.kill());
  child.on("error", () => child.stdout.destroy());
  let id = 0;
  async function send(command, data = {}) {
    const message = { id: ++id, command, ...data };
    let timer;
    try {
      child.stdin.write(JSON.stringify(message) + "\n");
      const line = await Promise.race([
        lines.next(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("TIMEOUT")), timeout);
        }),
      ]);
      if (line.done) throw new Error("BROWSER");
      const result = JSON.parse(line.value);
      if (result?.id !== id || result.success !== true) throw new Error(result?.error || "BROWSER");
      return result;
    } finally {
      clearTimeout(timer);
    }
  }
  async function close() {
    if (child.exitCode !== null || child.signalCode !== null) return;
    child.stdin.end();
    const timer = setTimeout(() => child.kill("SIGKILL"), 8000);
    try {
      const [code] = await once(child, "exit");
      if (code !== 0) throw new Error("CLEANUP");
    } finally {
      clearTimeout(timer);
    }
  }
  return { send, close };
}

function prepareSeccompProfile(directory) {
  const profile = JSON.parse(readFileSync("/tmp/playwright-seccomp.json", "utf8"));
  // Playwright gates chroot on CAP_SYS_CHROOT, which we drop. Chromium needs
  // the syscall to isolate its processes inside its own user namespace.
  profile.syscalls.push({ names: ["chroot"], action: "SCMP_ACT_ALLOW" });

  const path = join(directory, "seccomp.json");
  writeFileSync(path, JSON.stringify(profile));
  return path;
}

async function withContainerBrowser(containerName, run, { showDiagnostics = false } = {}) {
  using directory = mkdtempDisposableSync(join(tmpdir(), "production-browser-"));
  const seccompProfile = prepareSeccompProfile(directory.path);
  const env = { PATH: process.env.PATH, HOME: process.env.HOME };
  const stderr = showDiagnostics ? "inherit" : "ignore";
  const child = spawn(
    "docker",
    [
      "run",
      "--rm",
      "--init",
      "--name",
      containerName,
      "-i",
      "--shm-size=1g",
      `--security-opt=seccomp=${seccompProfile}`,
      "--security-opt=no-new-privileges",
      "--cap-drop=ALL",
      "production-browser",
    ],
    { env, stdio: ["pipe", "pipe", stderr] },
  );
  const browser = connect(child);
  try {
    await run(browser);
  } finally {
    // The Docker client may have been killed while the container was still running.
    const options = { env, timeout: 10000, stdio: ["ignore", "pipe", stderr] };
    const filter = "name=^/" + containerName + "$";
    try {
      if (execFileSync("docker", ["ps", "-aq", "--filter", filter], options).length)
        execFileSync("docker", ["rm", "-f", containerName], options);
    } catch (error) {
      if (showDiagnostics) console.error("Docker container cleanup failed");
      throw error;
    }
  }
}

async function verifyBrowserStartup() {
  const containerName = `production-browser-smoke-${process.pid}`;
  await withContainerBrowser(
    containerName,
    async (browser) => {
      try {
        await browser.send("start", { slug: "test", origin: "https://example.com" });
      } catch (error) {
        console.error("Chromium startup check failed:", error.message);
        throw error;
      } finally {
        try {
          await browser.close();
        } catch (error) {
          console.error("Chromium shutdown failed:", error.message);
          throw error;
        }
      }
    },
    { showDiagnostics: true },
  );
  console.log("Sandboxed Chromium started");
}

async function runPublicationLifecycle() {
  const { GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT, SITE_URL, STORYBLOK_SPACE_ID, STORYBLOK_E2E_TOKEN } =
    process.env;
  const slug = `e2e-cache-revalidation-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}`;
  const site = new URL(SITE_URL);
  if (site.protocol !== "https:" || ![site.origin, site.origin + "/"].includes(SITE_URL))
    throw new Error();

  const callManagementApi = createManagementApiClient(STORYBLOK_SPACE_ID, STORYBLOK_E2E_TOKEN);
  const story = createTestStory(callManagementApi, slug);
  await withContainerBrowser(slug, async (browser) => {
    try {
      await runScenario(story, browser, { slug, origin: site.origin });
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  });
}

async function main() {
  if (process.argv[2] === "--smoke-test") {
    await verifyBrowserStartup();
    return;
  }
  await runPublicationLifecycle();
}

if (import.meta.main)
  main().catch(() => {
    console.error("Check environment and Docker");
    process.exitCode = 1;
  });

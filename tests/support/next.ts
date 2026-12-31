import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const nextBin = fileURLToPath(new URL("../../node_modules/next/dist/bin/next", import.meta.url));

const startupTimeout = 30_000;
const readinessInterval = 100;
const shutdownTimeout = 5_000;

export async function buildNext(directory: string, env: NodeJS.ProcessEnv) {
  const build = spawnNext(["build"], directory, env);
  const [code] = await once(build.process, "close");

  if (code !== 0) throw new Error("Next build failed: " + build.log());
}

export async function startNext(directory: string, env: NodeJS.ProcessEnv) {
  const server = spawnNext(["start", "--hostname", "127.0.0.1", "--port", "0"], directory, env);

  try {
    await once(server.process, "spawn");
    const origin = await waitForOrigin(server);
    return { origin, stop: () => stopNext(server) };
  } catch (error) {
    await stopNext(server);
    throw error;
  }
}

function spawnNext(args: string[], cwd: string, env: NodeJS.ProcessEnv) {
  const child = spawn(globalThis.process.execPath, [nextBin, ...args], {
    cwd,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (data) => {
    output += data;
  });
  child.stderr.on("data", (data) => {
    output += data;
  });
  return { process: child, log: () => output };
}

type Server = ReturnType<typeof spawnNext>;

async function waitForOrigin(server: Server) {
  const deadline = Date.now() + startupTimeout;
  // A probe to / would warm the home cache before the scenario starts.
  while (Date.now() < deadline && server.process.exitCode === null && !server.process.signalCode) {
    const origin = server.log().match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (origin && /Ready in|Ready on/i.test(server.log())) return origin;
    await delay(readinessInterval);
  }
  throw new Error("Next failed to start: " + server.log());
}

async function stopNext(server: Server) {
  if (!server.process.pid || server.process.exitCode !== null || server.process.signalCode) return;
  const exited = once(server.process, "exit");
  server.process.kill("SIGTERM");
  const timer = setTimeout(() => server.process.kill("SIGKILL"), shutdownTimeout);
  try {
    await exited;
  } finally {
    clearTimeout(timer);
  }
}

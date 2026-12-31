import { spawnSync } from "node:child_process";

for (const suite of [
  "test",
  "test:controller",
  "test:admin",
  "test:browser",
  "test:isr",
  "test:netlify",
  "test:rehearsal",
]) {
  const result = spawnSync(process.execPath, [process.env.npm_execpath, "run", suite], {
    stdio: "inherit",
  });
  if (result.status !== 0) process.exitCode = 1;
}

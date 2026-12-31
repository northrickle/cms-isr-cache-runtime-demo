import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const confirmed = "y\n" + "a".repeat(64);

function runAdmin(
  t,
  { origin = "https://example.com", input = confirmed, http = 200, network = 0 },
) {
  const directory = mkdtempSync(join(tmpdir(), "admin-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const curl = join(directory, "curl");
  const log = join(directory, "requests");
  copyFileSync(new URL("../support/fake-curl.sh", import.meta.url), curl);
  chmodSync(curl, 0o700);

  // The command reads from /dev/tty. Only the fake curl may receive the token.
  const result = spawnSync(
    "script",
    ["-qec", "stty -echo; ./scripts/revalidate-all.sh", "/dev/null"],
    {
      input: input + "\n",
      timeout: 5000,
      env: {
        PATH: directory + ":" + process.env.PATH,
        BASE_URL: origin,
        LOG: log,
        STATUS: String(http),
        NETWORK: String(network),
      },
    },
  );
  if (result.error) throw result.error;
  return { exit: result.status, requested: existsSync(log) };
}

for (const origin of [
  "http://example.com",
  "https://user@example.com",
  "https://example.com/path",
]) {
  test("Rejects unsafe origin " + origin, (t) => {
    assert.deepEqual(runAdmin(t, { origin, input: "n" }), { exit: 2, requested: false });
  });
}
test("Cancellation sends no request", (t) => {
  assert.deepEqual(runAdmin(t, { input: "n" }), { exit: 1, requested: false });
});
for (const token of ["", "invalid"]) {
  test("Rejects an " + (token ? "invalid" : "empty") + " token before sending a request", (t) => {
    assert.deepEqual(runAdmin(t, { input: "y\n" + token }), { exit: 2, requested: false });
  });
}
test("The admin token reaches curl only through stdin", (t) => {
  assert.deepEqual(runAdmin(t, {}), { exit: 0, requested: true });
});
for (const http of [301, 401, 500]) {
  test("HTTP " + http + " fails invalidation", (t) => {
    assert.deepEqual(runAdmin(t, { http }), { exit: 1, requested: true });
  });
}
for (const network of [7, 28]) {
  test("curl error " + network + " fails invalidation", (t) => {
    assert.deepEqual(runAdmin(t, { network, http: "000" }), { exit: 1, requested: true });
  });
}

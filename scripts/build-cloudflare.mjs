import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const stashDir = path.join(root, ".cf-api-stash");

const hasApi = fs.existsSync(apiDir);
try {
  if (hasApi) {
    fs.rmSync(stashDir, { recursive: true, force: true });
    fs.renameSync(apiDir, stashDir);
  }
  const result = spawnSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["next", "build"],
    {
      stdio: "inherit",
      env: { ...process.env, CF_EXPORT: "1" },
      shell: process.platform === "win32",
    },
  );
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
  }
} finally {
  if (hasApi && fs.existsSync(stashDir)) {
    fs.renameSync(stashDir, apiDir);
  }
}

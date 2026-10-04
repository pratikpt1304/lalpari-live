import { renameSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDir = path.resolve(__dirname, "..");

const apiDir = path.join(frontendDir, "src", "app", "api");
const apiStashDir = path.join(frontendDir, "src", "app", "_api_stash");

const middlewareFile = path.join(frontendDir, "src", "middleware.ts");
const middlewareStashFile = path.join(frontendDir, "src", "_middleware_stash.ts");

let apiStashed = false;
let middlewareStashed = false;

try {
  if (existsSync(apiDir)) {
    console.log("[build:static] Temporarily stashing server API routes (src/app/api -> _api_stash)...");
    renameSync(apiDir, apiStashDir);
    apiStashed = true;
  }

  if (existsSync(middlewareFile)) {
    console.log("[build:static] Temporarily stashing server middleware (src/middleware.ts -> _middleware_stash.ts)...");
    renameSync(middlewareFile, middlewareStashFile);
    middlewareStashed = true;
  }

  console.log("[build:static] Running Next.js static export build...");
  const isWindows = process.platform === "win32";
  const nextBin = path.join(frontendDir, "node_modules", "next", "dist", "bin", "next");

  const result = spawnSync("node", [nextBin, "build"], {
    cwd: frontendDir,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_EXPORT: "true",
    },
  });

  if (result.status !== 0) {
    process.exitCode = result.status || 1;
  }
} finally {
  if (apiStashed && existsSync(apiStashDir)) {
    console.log("[build:static] Restoring server API routes (_api_stash -> src/app/api)...");
    renameSync(apiStashDir, apiDir);
  }

  if (middlewareStashed && existsSync(middlewareStashFile)) {
    console.log("[build:static] Restoring server middleware (_middleware_stash.ts -> src/middleware.ts)...");
    renameSync(middlewareStashFile, middlewareFile);
  }
}

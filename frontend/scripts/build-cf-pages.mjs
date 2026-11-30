import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const frontendDir = path.resolve(import.meta.dirname, "..");
const appDir = path.join(frontendDir, "src", "app");
const stashDir = path.join(frontendDir, ".cf-api-stash");
const foldersToStash = ["api", "health"];

if (!fs.existsSync(stashDir)) {
  fs.mkdirSync(stashDir, { recursive: true });
}

const moved = [];
try {
  for (const folder of foldersToStash) {
    const src = path.join(appDir, folder);
    const dst = path.join(stashDir, folder);
    if (fs.existsSync(src)) {
      if (fs.existsSync(dst)) {
        fs.rmSync(dst, { recursive: true, force: true });
      }
      fs.renameSync(src, dst);
      moved.push([src, dst]);
    }
  }

  for (const staleDir of [".next/dev", ".next/types"]) {
    const target = path.join(frontendDir, staleDir);
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
    }
  }

  execSync("npx next build", {
    cwd: frontendDir,
    stdio: "inherit",
    env: { ...process.env, CF_PAGES_STATIC: "1" },
  });
} finally {
  for (const [src, dst] of moved) {
    if (fs.existsSync(dst) && !fs.existsSync(src)) {
      fs.renameSync(dst, src);
    }
  }
  fs.rmSync(stashDir, { recursive: true, force: true });
}

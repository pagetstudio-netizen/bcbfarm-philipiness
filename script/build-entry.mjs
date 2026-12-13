import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

const buildTool = "node_modules/.bin/tsx";

if (existsSync(buildTool)) {
  const result = spawnSync(buildTool, ["script/build.ts"], { stdio: "inherit" });

  if (result.error) {
    console.error(`Could not start the build tool: ${result.error.message}`);
    process.exit(1);
  }
  if (result.signal) {
    console.error(`The build process stopped after signal ${result.signal}.`);
    process.exit(1);
  }

  process.exit(result.status ?? 1);
}

const hasPrebuiltBundle =
  existsSync("dist/index.cjs") &&
  existsSync("dist/public/index.html") &&
  existsSync("dist/public/assets");

if (hasPrebuiltBundle) {
  console.log("Build tools are not installed; using the committed production bundle in dist.");
  process.exit(0);
}

console.error(
  "Cannot build: tsx is missing and no complete dist bundle is present. " +
    "Install development dependencies or build the project before deploying.",
);
process.exit(1);

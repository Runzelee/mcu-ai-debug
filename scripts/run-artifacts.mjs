import fs from "node:fs";
import path from "node:path";
import spawn from "cross-spawn";

const version = JSON.parse(fs.readFileSync("packages/mcu-debug/package.json", "utf8")).version;
const basename = `mcu-ai-debug-${version}`;
const host = `${process.platform}-${process.arch}`;
const artifacts = [`${basename}-${host}.vsix`, `${basename}.vsix`]
    .map((name) => path.join("dist", name))
    .map((file) => ({ file, stat: fs.statSync(file, { throwIfNoEntry: false }) }))
    .filter(({ stat }) => stat?.isFile())
    .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs);

if (!artifacts.length) {
    console.error(`No MCU AI Debug ${version} VSIX found in dist. Build it with npm run package:local.`);
    process.exit(1);
}

function runCode(args) {
    const result = spawn.sync("code", args, { stdio: "inherit" });
    if (result.error) {
        console.error(result.error.message);
    }
    return result.status ?? 1;
}

const { file } = artifacts[0];
console.log(`Installing ${file}`);
const status = runCode(["--force", "--install-extension", file]);
if (status !== 0) {
    console.error(`VS Code could not install ${file}.`);
    process.exit(status);
}

process.exit(runCode(process.argv.slice(2)));

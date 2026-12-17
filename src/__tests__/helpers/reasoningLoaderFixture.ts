import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const script = "scripts/qa/sync-reasoning-loaders.ts";

export function reasoningLoaderFixture() {
  const repo = path.resolve(__dirname, "../../..");
  const cwd = mkdtempSync(path.join(tmpdir(), "reasoning-loader-test-"));
  const bank = path.join(cwd, "src/lib/examStudy/families/reasoning");
  const bins = path.join(bank, "bins.generated");
  const source = (name: string) => path.join(bank, name);
  const dispose = () => rmSync(cwd, { recursive: true, force: true });
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ["--import", "tsx", script, ...args], {
      cwd,
      encoding: "utf8",
    });
  function binSnapshot() {
    return readdirSync(bins)
      .sort()
      .map((name) => [name, readFileSync(path.join(bins, name), "utf8")]);
  }
  try {
    mkdirSync(path.join(cwd, "scripts/qa"), { recursive: true });
    mkdirSync(bank, { recursive: true });
    symlinkSync(
      path.join(repo, "node_modules"),
      path.join(cwd, "node_modules"),
      "junction",
    );
    for (const name of [script, "scripts/qa/reasoning-loader-path.ts"])
      copyFileSync(path.join(repo, name), path.join(cwd, name));
    for (const name of [
      "elementary56",
      "middle1",
      "middle12",
      "middleAdvanced",
      "middle3",
    ])
      writeFileSync(source(`${name}.ts`), "");
    writeFileSync(
      source("elementary34.ts"),
      'export { g3AlphaFamilies } from "./alpha";\nexport { g3BetaFamilies } from "./beta";\n',
    );
    writeFileSync(
      source("collections.ts"),
      "function compile(source) { const reasoningAuthors = [...source.g3AlphaFamilies, ...source.g3BetaFamilies]; return reasoningAuthors; }",
    );
    for (const [file, group] of [
      ["alpha", "Alpha"],
      ["beta", "Beta"],
    ]) {
      writeFileSync(
        source(`${file}.ts`),
        `import { payload } from "./concepts";\nexport const g3${group}Families = [{ grade: "초3", payload }];\n/*${"x".repeat(320_000)}*/\n`,
      );
    }
    writeFileSync(
      source("concepts.ts"),
      'export { payload } from "./common";\n',
    );
    writeFileSync(
      source("common.ts"),
      `export const payload = "shared";\n/*${"x".repeat(200_000)}*/\n`,
    );
    const result = run("--write");
    if (result.status !== 0) throw result.error ?? new Error(result.stderr);
    return { cwd, source, run, binSnapshot, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

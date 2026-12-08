import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { parseStrictJson } from "../../src/lib/textbook/strictJson";

export const repository = fileURLToPath(new URL("../../", import.meta.url));
export const releaseDirectory = join(
  repository,
  "data/textbook/concept-formats/2026-12",
);

export async function runCli(
  url: string,
  main: (args: string[]) => void | Promise<void>,
) {
  if (!process.argv[1] || resolve(process.argv[1]) !== fileURLToPath(url))
    return;
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

export function readJson(file: string): unknown {
  return parseStrictJson(readFileSync(file));
}

export function readJsonIfPresent(file: string): unknown | undefined {
  try {
    return readJson(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export function writeText(file: string, content: string) {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, content, { flag: "wx" });
    renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
}

export function writeJson(file: string, value: unknown) {
  writeText(file, `${JSON.stringify(value, null, 2)}\n`);
}

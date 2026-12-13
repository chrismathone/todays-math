import { lstat, mkdir, realpath, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  readFigure,
  readVerifiedFigure,
  readVerifiedFigureManifest,
  sha256,
} from "../../storage/shared-figures.mjs";
import { LoadError, requireValid } from "./projection";
import type { LectureBatch } from "./source";

export type FigureReader = (url: string) => Promise<Uint8Array>;

export function verifiedFigureReader(repo: string): FigureReader {
  let config: ReturnType<typeof readVerifiedFigureManifest> | undefined;
  return async (url) => {
    try {
      const { manifest } = await (config ??= readVerifiedFigureManifest(repo));
      const entry = manifest.entries[url];
      requireValid(entry, "보기 그림이 운영 목록에 없습니다.");
      return await readVerifiedFigure(repo, url, entry);
    } catch (cause) {
      throw new LoadError(
        "운영 그림 목록·영수증 또는 로컬 그림을 확인하세요.",
        { cause },
      );
    }
  };
}

export function requirePermission() {
  requireValid(
    process.env.ALLOW_SHARED_IMPORT === "1",
    "적용하려면 ALLOW_SHARED_IMPORT=1 이 필요합니다.",
  );
}

export function requireApproval(batch: LectureBatch) {
  requireValid(
    batch.lectures.every((l) => l.approved),
    "독립 검수자와 같은 판에 대한 승인이 필요합니다.",
  );
}

/** 리드가 명시적으로 요청했을 때만 공개할 보기 파일을 준비한다.
 * 업로드와 영수증 발급은 기존 shared-figures-cli에서 별도로 한다. */
export async function preparePublicFigures(repo: string, batch: LectureBatch) {
  requirePermission();
  requireApproval(batch);
  let directory = await realpath(repo);
  for (const segment of ["public", "figures-svg", "lecture-checks"]) {
    directory = join(directory, segment);
    try {
      await mkdir(directory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    requireValid(
      (await lstat(directory)).isDirectory(),
      "그림 경로에 다른 파일 또는 연결이 있습니다.",
    );
  }
  const missing: [string, string][] = [];
  for (const [url, svg] of batch.publicFigures) {
    const filename = sha256(svg) + ".svg";
    requireValid(
      url === "/figures-svg/lecture-checks/" + filename,
      "보기 그림 경로가 잘못됐습니다.",
    );
    try {
      requireValid(
        (await readFigure(repo, url)).equals(Buffer.from(svg)),
        "기존 보기 그림 불일치",
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      missing.push([join(directory, filename), svg]);
    }
  }
  for (const [path, svg] of missing) await writeFile(path, svg, { flag: "wx" });
  return missing.length;
}

export async function verifyFigures(
  expected: ReadonlyMap<string, string>,
  read: FigureReader,
) {
  for (const [url, svg] of expected) {
    try {
      requireValid(
        sha256(await read(url)) === sha256(svg),
        "보기 그림 지문 불일치",
      );
    } catch (cause) {
      throw new LoadError("보기 그림의 목록·영수증·지문 불일치", { cause });
    }
  }
}

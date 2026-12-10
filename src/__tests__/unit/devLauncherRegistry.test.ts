/**
 * «개발 화면 바로가기»의 목록(`src/lib/devLauncher/registry.ts`)은 `src/app/dev` 와 어긋나지 않는다.
 *
 * 원장님 2026-12-11 «아직 메뉴에 없는 /dev/ 에 있는 기능들을 들어갈 수 있게 … 주소를 다 외우지 못해».
 * 이름은 사람이 지어야 해서 목록을 손으로 적는다 — 손 목록은 샌다(`devPageGuardCoverage.test.ts` 머리말).
 * 그래서 이 시험이 폴더를 훑어 양쪽을 맞댄다.
 *
 * 🔴 새 `/dev` 화면을 만들면 이 시험이 운다 — `registry.ts` 에 이름 한 줄을 더한다.
 * 🔴 `page.dev.tsx` ↔ `page.tsx` 를 바꾸면(운영 빌드에 넣거나 빼면) `prod` 도 같이 바꾼다 —
 *    어긋나면 운영에서 404 로 가는 줄이 목록에 서거나, 열리는 화면이 목록에서 빠진다.
 */
import { readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  DEV_PAGES,
  DEV_PAGE_GROUPS,
  devPagesInBuild,
} from "@/lib/devLauncher/registry";

const APP_ROOT = path.join(process.cwd(), "src", "app");
const DEV_ROOT = path.join(APP_ROOT, "dev");

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return pageFiles(full);
    return /^page(\.dev)?\.tsx$/.test(entry.name) ? [full] : [];
  });
}

/** 폴더 → 주소. 묶음 폴더 `(이름)` 은 주소에 없다. */
function routeOf(file: string): string {
  const segments = path
    .relative(APP_ROOT, path.dirname(file))
    .split(path.sep)
    .filter((segment) => !/^\(.*\)$/.test(segment));
  return `/${segments.join("/")}`;
}

const ON_DISK = pageFiles(DEV_ROOT)
  .map((file) => ({
    path: routeOf(file),
    prod: path.basename(file) === "page.tsx",
  }))
  // 값을 받아야 열리는 주소(`[id]`)는 목록에서 바로 갈 수 없다 — 지금은 없다.
  .filter((page) => !page.path.includes("["));

const byPath = (a: string, b: string) => a.localeCompare(b);

describe("[개발 화면 바로가기] 목록이 /dev 폴더와 같다", () => {
  it("분모 — 폴더에서 화면을 찾았다(0개면 아래가 헛돈다)", () => {
    expect(ON_DISK.length).toBeGreaterThan(50);
  });

  it("같은 주소를 두 번 적지 않았다", () => {
    const seen = new Set<string>();
    const twice = DEV_PAGES.filter((page) => {
      if (seen.has(page.path)) return true;
      seen.add(page.path);
      return false;
    }).map((page) => page.path);
    expect(twice).toEqual([]);
  });

  it("🔴 폴더에 있는 화면이 목록에 다 있다 — 새 화면에는 이름 한 줄을 더한다", () => {
    const listed = new Set(DEV_PAGES.map((page) => page.path));
    const missing = ON_DISK.filter((page) => !listed.has(page.path))
      .map((page) => page.path)
      .sort(byPath);
    expect(missing).toEqual([]);
  });

  it("🔴 목록에만 있고 폴더에 없는 주소가 없다 — 지운 화면은 목록에서도 지운다", () => {
    const real = new Set(ON_DISK.map((page) => page.path));
    const stale = DEV_PAGES.filter((page) => !real.has(page.path))
      .map((page) => page.path)
      .sort(byPath);
    expect(stale).toEqual([]);
  });

  it("🔴 `prod` 는 파일 이름을 따른다 — page.tsx 만 운영 빌드에 든다", () => {
    const prodOnDisk = new Map(ON_DISK.map((page) => [page.path, page.prod]));
    const wrong = DEV_PAGES.filter(
      (page) =>
        prodOnDisk.has(page.path) && prodOnDisk.get(page.path) !== page.prod,
    )
      .map((page) => `${page.path} (목록 ${page.prod ? "운영" : "개발"})`)
      .sort(byPath);
    expect(wrong).toEqual([]);
  });
});

describe("[개발 화면 바로가기] 이름과 묶음", () => {
  it("묶음은 정해 둔 것만 쓰고, 빈 묶음이 없다", () => {
    const known = new Set(DEV_PAGE_GROUPS.map((group) => group.id));
    expect(DEV_PAGES.filter((page) => !known.has(page.group))).toEqual([]);
    for (const group of DEV_PAGE_GROUPS)
      expect(
        DEV_PAGES.some((page) => page.group === group.id),
        group.label,
      ).toBe(true);
  });

  it("이름은 한 줄 — 비지 않고, 앞뒤 공백 · 느낌표가 없고, 길지 않다(D-08)", () => {
    const bad = DEV_PAGES.filter(
      (page) =>
        page.title.trim() !== page.title ||
        page.title.length < 2 ||
        page.title.length > 28 ||
        /[!！\n]/.test(page.title),
    ).map((page) => `${page.path} «${page.title}»`);
    expect(bad).toEqual([]);
  });

  it("같은 이름이 둘이면 목록에서 가를 수 없다", () => {
    const seen = new Map<string, string>();
    const same: string[] = [];
    for (const page of DEV_PAGES) {
      const first = seen.get(page.title);
      if (first) same.push(`${first} = ${page.path} «${page.title}»`);
      else seen.set(page.title, page.path);
    }
    expect(same).toEqual([]);
  });
});

describe("[개발 화면 바로가기] 이 빌드에서 열리는 것만 보인다", () => {
  it("개발 서버 — 전부", () => {
    expect(devPagesInBuild(false)).toEqual(DEV_PAGES);
  });

  it("🔴 운영 — 운영 빌드에 든 화면만(나머지는 404 라 목록에 세우지 않는다)", () => {
    const pages = devPagesInBuild(true);
    expect(pages.length).toBeGreaterThan(0);
    expect(pages.every((page) => page.prod)).toBe(true);
    expect(pages.length).toBe(ON_DISK.filter((page) => page.prod).length);
  });

  it("단계별 풀이 고르기는 운영에서도 열린다 — 원장님이 SRS 에서 찾으신 화면(2026-12-11)", () => {
    expect(devPagesInBuild(true).map((page) => page.path)).toContain(
      "/dev/stepwise",
    );
  });
});

// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  buildTargetRows,
  type Plan,
} from "../../../scripts/import/load-engine-problems";
import { readWanted, SOURCES } from "../../../scripts/qa/engine-approval/rows";
import type { Manifest } from "../../../scripts/qa/high-gap-audit/adoption/manifest";
import {
  common1Faults,
  loadedCommon1,
} from "../../../scripts/qa/high-gap-audit/common1/manifest";
import {
  openFaults,
  type OpenManifest,
} from "../../../scripts/qa/high-gap-audit/open/manifest";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";
import { LIVE_HIGH_ENGINE_ENTRIES } from "@/lib/problem/engineProvenance";

const manifest = JSON.parse(
  gunzipSync(readFileSync(SOURCES.gap1)).toString("utf8"),
) as OpenManifest;
const wanted = readWanted("gap1");

it("공통수학1 보강 260행만 새 지문으로 공개한다", () => {
  expect(common1Faults(manifest)).toEqual([]);
  expect(wanted).toHaveLength(260);
  expect(wanted.filter((r) => r.questionType === "객관식")).toHaveLength(130);
  expect(wanted.map((r) => r.externalId).sort()).toEqual(
    [...loadedCommon1().keys()].sort(),
  );
  const exact = new Set(LIVE_HIGH_ENGINE_ENTRIES.map((r) => r.externalId));
  expect(wanted.filter((r) => exact.has(r.externalId))).toEqual([]);
  expect(OPEN_MANIFESTS.map((m) => m.sha256)).toContain(wanted[0]!.manifestSha);
  expect(openFaults(manifest)).toHaveLength(260);
  expect(
    common1Faults({ ...manifest, rows: manifest.rows.slice(1) }),
  ).toContain("적재 원장 260행, 명부 259행");
});

it("공통수학1 고등 보강 적재 계획의 모든 행은 공개 승인 명부 또는 회복 명부의 교체 기록에 있다", () => {
  const dir = "docs/planning/tracks/reports";
  const plans = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter(
    (f) => /(?:^|\/)(?:high-load-plan|load-plan).*\.json$/.test(f),
  );
  const recovery = JSON.parse(
    gunzipSync(readFileSync(SOURCES.recovery)).toString("utf8"),
  ) as Manifest;
  const published = new Set(OPEN_MANIFESTS.map((m) => m.sha256));
  expect(published).toContain(readWanted("recovery")[0]!.manifestSha);
  const covered = new Set([
    ...recovery.rows.flatMap((r) => [r.externalId, ...r.replaces]),
    ...wanted
      .filter((w) => published.has(w.manifestSha))
      .map((r) => r.externalId),
  ]);
  const planned = new Set<string>();
  const missing: string[] = [];
  for (const file of plans) {
    const plan = JSON.parse(readFileSync(`${dir}/${file}`, "utf8")) as Plan;
    for (const target of plan.targets ?? []) {
      if (target.engine !== "high-gap") continue;
      for (const r of buildTargetRows(target, plan.seedBase ?? 20260825)) {
        if (r.grade !== "공통수학1") continue;
        planned.add(r.externalId);
        if (!covered.has(r.externalId))
          missing.push(`${file} — ${r.externalId}`);
      }
    }
  }
  expect(planned.size).toBeGreaterThanOrEqual(recovery.stored.length + 260);
  expect([...loadedCommon1().keys()].filter((id) => !planned.has(id))).toEqual(
    [],
  );
  expect(
    missing,
    `공통수학1 적재 계획 중 승인 명부에 없는 행 ${missing.length}개. 적재 뒤 명부를 만들고 공개 지문을 등록한다.\n${missing.slice(0, 10).join("\n")}`,
  ).toEqual([]);
});

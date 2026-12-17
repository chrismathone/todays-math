import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import {
  auditComponents,
  auditUnits,
  censusCases,
  type AuditCase,
} from "./auditCases";
import {
  minimumQuickCreateProblemCount,
  quickCreateInputSchema,
  type QuickCreateCatalog,
  type QuickCreateScope,
} from "@/contracts/textbookQuickCreate.contract";
import { defaultComponentOrder } from "@/contracts/textbookQuickCreateLayout.contract";

import { DEFAULT_QUICK_CREATE_CAST } from "@/lib/textbook/server/quickCreate/context";

export const productionOrigin = "https://today.aywa.co.kr";
export const productionTeacher = "39faa8fe-a3cc-4295-9d07-473da674c04e";
export const artifactDirectory =
  "/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/";
const sampleNames = ["g3-lecture", "g4-book"] as const;
export type SampleName = (typeof sampleNames)[number];

export class TimingError extends Error {}

export function parseTimingArgs(args: string[]) {
  let values;
  try {
    values = parseArgs({
      args,
      options: {
        origin: { type: "string", default: productionOrigin },
        sample: { type: "string", default: "both" },
        runs: { type: "string", default: "1" },
        "abort-test": { type: "boolean", default: false },
        "abort-after-seconds": { type: "string", default: "5" },
        "cold-gap-min": { type: "string", default: "0" },
        "credentials-file": { type: "string" },
      },
    }).values;
  } catch {
    throw new TimingError("실측 도구의 인자를 확인해 주세요.");
  }
  let url: URL;
  try {
    url = new URL(values.origin);
  } catch {
    throw new TimingError("접속 주소가 올바르지 않습니다.");
  }
  const local = ["127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    (!(local && ["http:", "https:"].includes(url.protocol)) &&
      url.origin !== productionOrigin)
  )
    throw new TimingError(
      "운영 주소 또는 루프백 개발 서버만 사용할 수 있습니다.",
    );
  if (!local && values["credentials-file"])
    throw new TimingError(
      "별도 계정 파일은 로컬 서버에서만 사용할 수 있습니다.",
    );
  // A loopback server must never receive the production review account's password.
  if (local && !values["credentials-file"])
    throw new TimingError("로컬 서버에는 별도 계정 파일을 지정해 주세요.");
  const samples = sampleNames.filter(
    (name) => values.sample === "both" || values.sample === name,
  );
  if (!samples.length)
    throw new TimingError("표본은 g3-lecture, g4-book, both 중 하나입니다.");
  const runs = Number(values.runs);
  if (!/^\d+$/.test(values.runs) || !Number.isSafeInteger(runs) || runs < 1)
    throw new TimingError("실행 횟수는 양의 정수로 지정해 주세요.");
  // Each run publishes real books in the review account; keep a typo from creating dozens.
  if (runs > 3) throw new TimingError("실행 횟수는 3회까지입니다.");
  const gap = Number(values["cold-gap-min"]);
  const abort = Number(values["abort-after-seconds"]);
  if (!/^\d+(\.\d+)?$/.test(values["cold-gap-min"]) || gap > 720)
    throw new TimingError("콜드 대기 간격은 0~720분으로 지정해 주세요.");
  if (
    !/^\d+(\.\d+)?$/.test(values["abort-after-seconds"]) ||
    abort <= 0 ||
    abort >= 180
  )
    throw new TimingError(
      "연결을 끊을 시점은 0초 초과 180초 미만이어야 합니다.",
    );
  return {
    origin: url.origin,
    local,
    samples,
    runs,
    gapMs: gap * 60_000,
    abortTest: values["abort-test"],
    abortMs: abort * 1_000,
    credentialsFile: values["credentials-file"],
  };
}
export type TimingOptions = ReturnType<typeof parseTimingArgs>;

export function timingSample(sample: SampleName): AuditCase {
  const spec = censusCases.find(({ id }) => id === sample);
  if (!spec) throw new TimingError("측정 표본을 찾을 수 없습니다.");
  return spec;
}

export function timingScope(spec: AuditCase): QuickCreateScope {
  return { schoolLevel: "middle", grade: Number(spec.grade[1]), semester: 1 };
}

const unitKey = (unit: { chapter: string; section: string }) =>
  `${unit.chapter}\0${unit.section}`;

export function selectTimingUnits(
  spec: AuditCase,
  catalog: QuickCreateCatalog,
) {
  const expected = auditUnits(spec.grade, spec.size);
  const expectedKeys = expected.map(unitKey);
  const length = Math.min(spec.size, catalog.units.length);
  const components = auditComponents(spec.profile);
  if (!length)
    throw new TimingError("이 학기에서 만들 수 있는 소단원이 없습니다.");
  const minimum = minimumQuickCreateProblemCount(components);
  const windows = catalog.units
    .slice(0, catalog.units.length - length + 1)
    .map((_, index) => {
      const units = catalog.units.slice(index, index + length);
      const matches = units.filter((unit) =>
        expectedKeys.includes(unitKey(unit)),
      ).length;
      const full = units.filter((unit) => {
        const availability = unit.availability?.[spec.difficulty];
        return (
          (availability?.total ?? unit.problemCount) >= spec.quota &&
          (!availability || !components.written || availability.written > 0)
        );
      }).length;
      const feasible = units.filter(
        (unit) =>
          (unit.availability?.[spec.difficulty].total ?? unit.problemCount) >=
          minimum,
      ).length;
      return { units, index, matches, full, feasible };
    });
  const chosen = windows.sort(
    (a, b) =>
      Number(b.full === length) - Number(a.full === length) ||
      b.feasible - a.feasible ||
      b.matches - a.matches ||
      b.full - a.full ||
      a.index - b.index,
  )[0];
  const units = chosen.units.map(
    ({ id, chapter, section, conceptCount, availability }) => ({
      id,
      chapter,
      section,
      conceptCount,
      availability: availability?.[spec.difficulty] ?? null,
    }),
  );
  const differences = [];
  if (length !== spec.size)
    differences.push(`소단원 ${spec.size}개 요청, ${length}개 선택`);
  if (chosen.matches !== spec.size)
    differences.push("운영 목록의 연속 소단원으로 대체");
  if (chosen.full !== length)
    differences.push("카탈로그 기준 문항 공급 부족 가능");
  return {
    expected: expected.map(({ chapter, section }) => ({ chapter, section })),
    units,
    differences,
    request: quickCreateInputSchema.parse({
      ...timingScope(spec),
      requestId: randomUUID(),
      startUnitId: units[0].id,
      endUnitId: units.at(-1)!.id,
      difficulty: spec.difficulty,
      conceptFormat: spec.format,
      cast: DEFAULT_QUICK_CREATE_CAST,
      includeConcepts: true,
      components,
      componentOrder: defaultComponentOrder(),
      problemCountPerUnit: spec.quota,
      title: `인쇄 검수 ${spec.id} ${new Date().toISOString()}`,
    }),
  };
}

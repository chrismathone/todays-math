import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";

// 행 만들기만 쓴다. 클라이언트의 어떤 속성에 닿아도 실패하므로 DB 접속은 불가능하다.
vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    constructor() {
      return new Proxy(
        {},
        {
          get() {
            throw new Error("이 시험은 DB에 닿으면 안 된다");
          },
        },
      );
    }
  },
}));

import { buildMiddleRows } from "../../../scripts/import/load-engine-problems";
import { registeredTypes } from "../../lib/middle/generate";
import { parseProblemContent } from "../../lib/problem/parseProblemContent";
import {
  digest,
  fixturePath,
  readEvidence,
  TRIG_KEY,
} from "../helpers/bankDecideEngineEvidence";
import figureFrameFixture from "./__fixtures__/bankDecideMiddleLoader.figure-frame-20261218.json";
import josaChangesFixture from "./__fixtures__/bankDecideMiddleLoader.josa-20261223.json";

/**
 * Captured from the pre-edit code (4ad8451e7) with `stable` below. The first baseline hashed
 * raw figure coordinates: trigonometric points differ in the last bit between Windows and macOS
 * (위치 관계 20 · 원주각의 활용 07 · 12), so it could only pass on the machine that captured it.
 */
const BASELINE = "bankDecideMiddleLoader.before.v2.json.gz";
const SEEDS = [0, 15, 299];
type Evidence = {
  templates: string[];
  rows: {
    id: string;
    family: string;
    format: string;
    hash: string;
    beforeBoundaryHash?: string;
    beforeDigitsHash?: string;
    beforeBandTildeHash?: string;
  }[];
};
// Earlier 2026-10-18 audited fixes added ONLY a command boundary space in these
// two solutions (bankTexCommandBoundary.test.tsx independently locks the change).
// cfbb07daf corrected the noun for cards containing 0; no numeric field changed.
const ZERO_DIGITS_FAMILY = "mid:2-2|경우의 수|11";
const TEX_BOUNDARY_FAMILIES = new Set([
  "mid:2-1|연립일차방정식|90",
  "mid:3-1|다항식의 곱셈|02",
]);

const JOSA_CHANGES: Record<
  string,
  { family: string; before: string; after: string }
> = josaChangesFixture;
const FIGURE_FRAME_CHANGES: typeof JOSA_CHANGES = figureFrameFixture;

/** Ten significant digits: far finer than a drawn figure, coarser than a platform's last bit. */
const stable = (value: unknown): unknown =>
  typeof value === "number" && !Number.isInteger(value)
    ? Number(value.toPrecision(10))
    : Array.isArray(value)
      ? value.map(stable)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value).map(([key, item]) => [key, stable(item)]),
          )
        : value;

function capture(templates?: readonly string[]): Evidence {
  const included = templates ? new Set(templates) : null;
  const entries = registeredTypes().filter(
    (e) => !included || included.has(e.key),
  );
  const sections = [
    ...new Map(
      entries.map((entry) => [
        `${entry.grade}|${entry.unitSection}`,
        {
          engine: "middle" as const,
          grade: entry.grade,
          unitSection: entry.unitSection,
          variants: 1,
          typeKeys: entries
            .filter(
              (e) =>
                e.grade === entry.grade && e.unitSection === entry.unitSection,
            )
            .map((e) => e.key),
        },
      ]),
    ).values(),
  ];
  const rows = SEEDS.flatMap((seed) =>
    sections.flatMap((section) =>
      buildMiddleRows(section, seed).map((row) => ({
        id: row.externalId,
        family: row.familyKey,
        format: row.questionType,
        hash: digest(stable(row)),
        ...(JSON.stringify(row.figureSpec ?? null).includes("∼")
          ? {
              beforeBandTildeHash: digest(
                stable({
                  ...row,
                  figureSpec: JSON.parse(
                    JSON.stringify(row.figureSpec).replaceAll("∼", "~"),
                  ),
                }),
              ),
            }
          : {}),
        ...(row.familyKey === ZERO_DIGITS_FAMILY
          ? {
              beforeDigitsHash: digest(
                stable({
                  ...row,
                  content: row.content.replace(
                    "까지의 숫자가",
                    "까지의 자연수가",
                  ),
                }),
              ),
            }
          : {}),
        ...(TEX_BOUNDARY_FAMILIES.has(row.familyKey)
          ? {
              beforeBoundaryHash: digest(
                stable({
                  ...row,
                  solution: row.solution.replace(/\\times +/g, "\\times"),
                }),
              ),
            }
          : {}),
      })),
    ),
  );
  expect(new Set(rows.map((row) => row.family)).size).toBe(entries.length);
  expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
  return { templates: entries.map((entry) => entry.key), rows };
}

describe("B5: 중등 적재 행의 실제 오답 배선", () => {
  it("등록 유형 전부 × 씨앗 세 개: 승인된 보기·명령 경계·숫자 표현 외의 산출은 바뀌지 않는다", () => {
    const before = readEvidence<Evidence>(BASELINE);
    const after = capture(before.templates);
    if (process.env.BANK_DECIDE_CAPTURE_LOADER === "1") {
      writeFileSync(fixturePath(BASELINE), gzipSync(JSON.stringify(after)), {
        flag: "wx",
      });
      console.log(
        JSON.stringify({
          templates: after.templates.length,
          seeds: SEEDS.length,
          rows: after.rows.length,
          digest: digest(after),
        }),
      );
      return;
    }
    const added = registeredTypes()
      .filter((e) => !before.templates.includes(e.key))
      .map((e) => e.key)
      .sort();
    const plans = JSON.parse(
      readFileSync(
        "docs/planning/tracks/reports/math-bank-reinforcement-20261018/wave1-inputs.json",
        "utf8",
      ),
    );
    // 교과서 엔진 T1·T2 — 두 승인 목록의 키만 추가하며 T1은 그대로 보존한다.
    const textbookKeys = ["textbook-engine-t1", "textbook-engine-t2"].flatMap(
      (track) => {
        const approval = JSON.parse(
          readFileSync(
            `docs/planning/tracks/reports/${track}/approved-types.json`,
            "utf8",
          ),
        ) as { types: { key: string }[] };
        return approval.types.map((type) => type.key);
      },
    );
    // 기출 보강 1차(«고르는 형식») · 2차 — 등록 명단의 키만 더해진다.
    const chooseKeys = [
      "middle-choose-20261222/registered-types.json",
      "gap2-20261222/middle-registered-types.json",
    ].flatMap((file) =>
      (
        JSON.parse(
          readFileSync(`docs/planning/tracks/reports/${file}`, "utf8"),
        ) as { types: { key: string }[] }
      ).types.map((type) => type.key),
    );
    expect(added).toEqual(
      [
        ...plans[1].targets.flatMap((t: { typeKeys: string[] }) => t.typeKeys),
        ...textbookKeys,
        ...chooseKeys,
      ].sort(),
    );
    expect(before.templates.length).toBeGreaterThan(1000);
    expect(after.templates).toEqual(before.templates);
    expect(after.rows.map((row) => row.id)).toEqual(
      before.rows.map((row) => row.id),
    );
    const changed = after.rows.filter(
      (row, i) => row.hash !== before.rows[i].hash,
    );
    // 2026-10-17 — 보기 섞기 씨앗에 갈래를 넣고(정답 자리 쏠림) 양수 정답의 0 보기를 막았다.
    // 2026-10-18 검수된 두 해설의 명령 경계 공백만 추가 허용한다. 그 공백을
    // 되돌린 객체 전체 SHA가 기존 fixture와 같아야 하므로 다른 필드 변경은 못 숨긴다.
    expect(changed.length).toBeGreaterThan(0);
    const beforeById = new Map(before.rows.map((row) => [row.id, row.hash]));
    const boundaryChanges = changed.filter(
      (row) =>
        row.format !== "객관식" &&
        TEX_BOUNDARY_FAMILIES.has(row.family) &&
        row.beforeBoundaryHash === beforeById.get(row.id),
    );
    expect(boundaryChanges).toHaveLength(6); // exactly two families x the frozen three seeds.
    // Allow exactly the reviewed noun correction, with the entire original row hash intact.
    // A reverted noun would no longer be a changed row; any other changed field fails its hash.
    const digitsChanges = changed.filter(
      (row) =>
        row.format === "단답형" &&
        row.family === ZERO_DIGITS_FAMILY &&
        row.beforeDigitsHash === beforeById.get(row.id),
    );
    expect(digitsChanges).toHaveLength(SEEDS.length);
    // 2026-12-23 — 출구에서 틀린 조사를 바로잡았다(«$6x+2$ 를» → «을»). 행마다 앞뒤 값을 적어 두어
    // 그 값에서 그 값으로 바뀐 것만 지나간다. 조사 말고 다른 칸이 바뀌면 뒤 값이 달라져 걸린다.
    const josaChanges = changed.filter(
      (row) =>
        JOSA_CHANGES[row.id]?.before === beforeById.get(row.id) &&
        JOSA_CHANGES[row.id]?.after === row.hash,
    );
    expect(josaChanges).toHaveLength(Object.keys(JOSA_CHANGES).length);
    // 2026-12-18(bd754ce47) — 교재 81mm 칸에 맞추려고 실물 장면 넷의 그림 여백과 글자 크기만 바꿨다.
    // 앞뒤 행을 칸마다 견줘 figureSpec 밖은 같음을 확인했다. 이 값에서 이 값으로 바뀐 것만 지나간다.
    const figureFrameChanges = changed.filter(
      (row) =>
        FIGURE_FRAME_CHANGES[row.id]?.before === beforeById.get(row.id) &&
        FIGURE_FRAME_CHANGES[row.id]?.after === row.hash,
    );
    expect(figureFrameChanges).toHaveLength(
      Object.keys(FIGURE_FRAME_CHANGES).length,
    );
    // 2026-12-26 — 도수분포표 계급의 `~` 가 수식에서 띄어쓰기로 찍히던 것을 `∼` 로 바꿨다.
    // 그림의 물결표만 되돌린 행 전체의 지문이 기준과 같아야 하므로 다른 칸의 변경은 못 숨긴다.
    const bandTildeChanges = changed.filter(
      (row) => row.beforeBandTildeHash === beforeById.get(row.id),
    );
    expect(bandTildeChanges.length).toBeGreaterThan(0);
    expect(
      changed
        .filter((row) => row.format !== "객관식")
        .filter(
          (row) =>
            !boundaryChanges.includes(row) &&
            !digitsChanges.includes(row) &&
            !josaChanges.includes(row) &&
            !figureFrameChanges.includes(row) &&
            !bandTildeChanges.includes(row),
        )
        .map(({ id, family, format }) => ({ id, family, format })),
    ).toEqual([]);
  }, 60000);

  it("buildMiddleRows가 삼각비 18의 발문에 나온 다른 값과 1.0000을 실제 보기로 전달한다", () => {
    const rows = buildMiddleRows(
      {
        engine: "middle",
        grade: "중3",
        unitSection: "삼각비의 값",
        variants: 1,
      },
      15,
    ).filter((row) => row.familyKey === `mid:${TRIG_KEY}`);
    expect(rows).toHaveLength(2);
    const short = rows.find((row) => row.questionType === "단답형")!;
    const mc = rows.find((row) => row.questionType === "객관식")!;
    const correct = Number(short.answer.replace(/\$/g, ""));
    const given = [...short.content.matchAll(/=(0\.\d{4})/g)].map((match) =>
      Number(match[1]),
    );
    expect(given).toHaveLength(2);
    expect(given).toContain(correct);
    const values = parseProblemContent(mc.content).choices.map((choice) =>
      Number(choice.replace(/\$/g, "")),
    );
    expect(values).toHaveLength(5);
    expect(new Set(values).size).toBe(5);
    expect(values).toEqual(expect.arrayContaining([...given, 1]));
  });
});

// @vitest-environment node
/**
 * 다시 그린 그림을 싣는 도구(`scripts/qa/scan-redraw/apply.ts`) — 계획과 한 거래 싣기.
 *
 * 무는 것:
 *  · 두 판정(그린 쪽 · 검수 쪽 — 다른 손)이 같은 바이트에 «통과»이고 · 기계 문이 그 바이트에 걸림 없고 · 저장소 · 공용 그림
 *    목록 · origin/main(배포)에 그 바이트가 있고 · 정답을 보기 전에 적힌 첫 답이 그 그림으로 일치하고 · DB 가 묶음 그대로이고 ·
 *    🔴 리드의 잠금 목록 안 · 기출 아님 · 실린 뒤 보기 그림 짝 · 그림 자리 · 적재기의 잠금 까닭이 없을 때만 싣는다.
 *    아니면 까닭 하나로 건너뛴다(재작도 4 독립 검수 [막음] 2 · 고칠 것 3 ~ 6).
 *  · 싣는 꼴은 선례(`adopt-figure-svg.ts`)와 같다 — 같은 순서 · 같은 길이 · 치수는 viewBox · 보기 번호 그대로.
 *    그림 자리(`[그림]` · `[그림:n]`)의 검사 결과가 싣기 전과 같다.
 *  · 글로 옮김은 본문의 그 자리를 <보기> 글로 바꾸고 남은 자리 번호를 당긴다.
 *  · DB CHECK 가 걸린 표에서 «그림 먼저 · 같은 거래에서 연다»가 통과하고, 한 줄이라도 어긋나면 반쪽 없이 되돌린다.
 *    CAS 는 본문 · 정답 · 해설 · 그림 칸 넷을 본다. 메타데이터 수는 실을 문항의 것만.
 *    그림만 바뀐 문항의 메타데이터는 같은 거래에서 같은 값으로 다시 넣는다(처음 싣기 · 갱신 둘 다 — `keep.ts` · 2026-12-21).
 *  · 🔴 인쇄 크기 — 실린 문항은 학습지 · 시험지 경로(`parseFigureDimensions` → `figurePrintWidthMm`)에서 새 mm 로 찍히고
 *    대문자 라벨이 2.46 mm 다. 옛 스캔 칸(스캔 mm · 픽셀 치수)은 하나도 남지 않는다(20번 문서 2026-09-20 «실어 나르는 칸이 자를 정했다»).
 */
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { checkFigureSlots } from "@/lib/problem/figureSlots";
import { missingProblemMetadata } from "@/lib/problem/metadata/keep";

import { manifestSha256 } from "../../../scripts/storage/shared-figures.mjs";
import {
  type ApplyInput,
  type BackupChange,
  type DbRow,
  type FigureFile,
  type MainSnapshot,
  REASONS,
  applyPlan,
  countMetadataRows,
  deployedFromMain,
  describePlan,
  gitBlobId,
  planApply,
  planRefreshOpen,
  planStage,
  printWidthsMm,
  readBackslashFixBackups,
  readRefreshMetadataIds,
  revertChanges,
  summarizeRefresh,
} from "../../../scripts/qa/scan-redraw/apply";
import {
  type Batch,
  type BatchItem,
  type SolveLine,
  type VerdictLine,
  keyOf,
  readJsonl,
  sha256Of,
  stagedUrl,
} from "../../../scripts/qa/scan-redraw/batchFormat";
import type { GateResult } from "../../../scripts/qa/scan-redraw/gate";
import { composeTextConversion } from "../../../scripts/qa/scan-redraw/textConversion";
import { pglitePrisma } from "../helpers/pglitePrisma";

const id = (i: number) =>
  "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
const sha = (seed: string) => sha256Of(seed);

/** 묶음 한 문항 + 그 문항이 «다 갖춘» 입력. over 로 하나씩 망가뜨린다. */
function world(
  items: Array<{
    i: number;
    code: string;
    content: string;
    figures: number;
    cfi?: number[];
    text?: number[];
  }>,
) {
  const batchItems: BatchItem[] = [];
  const db = new Map<string, DbRow>();
  const files = new Map<string, FigureFile>();
  const draw = new Map<string, VerdictLine>();
  const review = new Map<string, VerdictLine>();
  const solve: SolveLine[] = [];
  const gates = new Map<string, GateResult>();
  const staged = new Map<string, string>();
  const manifest = new Map<string, string>();
  const deployed = new Map<string, string>();
  const locked = new Set<string>();
  for (const it of items) {
    const figureUrls = Array.from(
      { length: it.figures },
      (_, n) => `/figures/tb/${it.code}/q${n + 1}.png`,
    );
    const figureDims = figureUrls.flatMap(() => [400, 200]);
    const figureSourceMm = figureUrls.map(() => 40);
    const choiceFigureIndex = it.cfi ?? [];
    const item: BatchItem = {
      problemId: id(it.i),
      problemCode: it.code,
      layer: "중2",
      source: "school_textbook",
      figureUrls,
      figureDims,
      figureSourceMm,
      choiceFigureIndex,
      content: it.content,
      answer: "③",
      contentSha256: sha256Of(it.content),
    };
    batchItems.push(item);
    locked.add(item.problemId);
    db.set(item.problemId, {
      id: item.problemId,
      problemCode: it.code,
      source: "school_textbook",
      directUseAllowed: false,
      figureUrls,
      figureDims,
      figureSourceMm,
      choiceFigureIndex,
      content: it.content,
      answer: "③",
      solution:
        "그래프가 점 $(0, 4)$ 를 지나고 오른쪽 아래로 내려가므로 ③ 이다.",
    });
    const figureSha: Record<string, string> = {};
    const texts = new Map<number, string>();
    for (let n = 0; n < it.figures; n += 1) {
      const isText = it.text?.includes(n) ?? false;
      const text = isText
        ? "<보기>\nㄱ. 두 밑면은 서로 평행하다.\nㄴ. 옆면은 모두 사다리꼴이다."
        : null;
      const s = isText ? sha256Of(text!) : sha(`${it.code}#${n}`);
      if (isText) texts.set(n, text!);
      figureSha[String(n)] = s;
      files.set(keyOf(it.code, n), {
        svgSha: isText ? null : s,
        textSha: isText ? s : null,
        text,
        meta: isText
          ? null
          : {
              sha256: s,
              viewBox: [274.4, 184.6],
              newMm: 50.44,
              labelUnits: 16.8,
            },
        printed: isText
          ? null
          : {
              sha256: s,
              viewBox: [274.4, 184.6],
              newMm: 50.44,
              labelUnits: 16.8,
            },
      });
      const line = (by: string): VerdictLine => ({
        code: it.code,
        n,
        verdict: isText ? "글로 옮김" : "통과",
        sha256: s,
        why: "",
        by,
        at: "2026-12-17T00:00:00Z",
      });
      draw.set(keyOf(it.code, n), line("codex"));
      review.set(keyOf(it.code, n), line("opus"));
      gates.set(keyOf(it.code, n), {
        code: it.code,
        n,
        sha256: s,
        flags: [],
        touching: [],
        near: [],
        bold: [],
        untypeset: [],
        missing: [],
      });
      if (!isText) {
        const url = stagedUrl(it.code, n, s);
        staged.set(url, s);
        manifest.set(url, s);
        deployed.set(url, s);
      }
    }
    const converted = composeTextConversion(
      it.content,
      it.figures,
      choiceFigureIndex,
      texts,
    );
    if (!converted.ok) throw new Error(converted.why);
    solve.push({
      kind: "answer",
      code: it.code,
      figureSha,
      contentSha256: sha256Of(converted.content),
      solvedAnswer: "③",
      publisherAnswer: "③",
      match: true,
      why: "",
      by: "opus",
      at: "2026-12-17T00:00:00Z",
    });
  }
  const batch: Batch = {
    batchId: "b-test",
    createdAt: "2026-12-17",
    from: "test",
    items: batchItems,
  };
  const input: ApplyInput = {
    batch,
    draw,
    review,
    solve,
    gates,
    files,
    staged,
    manifest,
    deployed,
    locked,
    db,
  };
  return input;
}

const CHOICES =
  "다음 중 일차함수 $y=-x+4$ 의 그래프는?\n① [그림]\n② [그림]\n③ [그림]";
const SLOTS =
  "그림을 보고 물음에 답하시오.\n[그림:1]\n⑴ 넓이를 구하시오.\n[그림:2]\n⑵ 둘레를 구하시오.";
const BOX =
  "다음 보기 중에서 각뿔대에 대한 설명으로 옳은 것을 모두 고르시오\n[그림]";
const SYMBOLS_OLD = `$l$\\parallel $m$ 일 때, 그림을 보고 각도를 구하시오.\n[그림:1]\n[그림:2]`;
const SYMBOLS_FIXED = SYMBOLS_OLD.replace(
  "$l$\\parallel $m$",
  "$l \\parallel m$",
);

function openWithOldSvg(input: ApplyInput): BackupChange[] {
  return planApply(input).changes.map((change) => {
    const after = {
      ...change.after,
      figureUrls: change.after.figureUrls.map((url) =>
        url.replace(/-[a-f0-9]{12}\.svg$/, "-000000000000.svg"),
      ),
      figureSourceMm: change.after.figureSourceMm.map(() => 46),
    };
    Object.assign(input.db.get(change.id)!, after, { directUseAllowed: true });
    return { ...change, after };
  });
}

function symbolWorld(i: number, code: string, text?: number[]) {
  const item = { i, code, text, figures: 2, cfi: [0, 0] };
  const input = world([{ ...item, content: SYMBOLS_OLD }]);
  const fixed = world([{ ...item, content: SYMBOLS_FIXED }]);
  const previous = openWithOldSvg(fixed).map((change) => ({
    ...change,
    before: { ...change.before, content: SYMBOLS_OLD },
    after: {
      ...change.after,
      content: change.after.content.replace(
        "$l \\parallel m$",
        "$l$\\parallel $m$",
      ),
    },
  }));
  input.db = fixed.db;
  return { input, previous };
}

describe("열린 문항의 SVG 갱신", () => {
  const code = "HM10310-A25-001";
  const make = (text?: number[]) =>
    world([{ i: 1, code, content: SLOTS, figures: 2, cfi: [0, 0], text }]);
  const skipped = (
    input: ApplyInput,
    previous: BackupChange[],
    reason: string,
  ) => {
    const plan = planRefreshOpen(input, previous);
    expect(plan.changes).toEqual([]);
    expect([...plan.skipped]).toEqual([[reason, [code]]]);
  };

  it("표지가 없으면 열린 문항은 기존 까닭으로 건너뛴다", () => {
    const input = make();
    const previous = openWithOldSvg(input);
    expect([...planApply(input).skipped]).toEqual([[REASONS.open, [code]]]);
    expect(planRefreshOpen(input, previous).changes).toHaveLength(1);
  });

  it.each([
    [REASONS.refreshLocked, { directUseAllowed: false }],
    [REASONS.refreshRaster, { figureUrls: ["/figures/tb/scan.png"] }],
    [REASONS.refreshEngine, { figureSvg: "<svg/>" }],
    [REASONS.refreshEngine, { figureSource: "engine" }],
    [
      REASONS.refreshEngine,
      { figureUrls: ["data:image/svg+xml;base64,PHN2Zy8+"] },
    ],
    [
      REASONS.refreshOther,
      { figureUrls: ["/figures-svg/scan-redraw/OTHER/f0-000000000000.svg"] },
    ],
    [REASONS.refreshOther, { figureUrls: [] }],
    [
      REASONS.refreshOther,
      { figureUrls: [`/figures-svg/scan-redraw/${code}/../x.svg`] },
    ],
    [REASONS.pastExam, { source: "past_exam" }],
    [REASONS.drifted, { content: `${SLOTS}\n손으로 고친 문장` }],
    [REASONS.drifted, { answer: "④" }],
    [REASONS.drifted, { figureDims: [900, 800, 700, 600] }],
    [REASONS.drifted, { choiceFigureIndex: [1, 2] }],
    [REASONS.drifted, { figureSourceMm: [40, 40] }],
  ])("%s", (reason, patch) => {
    const input = make();
    const previous = openWithOldSvg(input);
    Object.assign(input.db.get(id(1))!, patch);
    skipped(input, previous, reason);
  });

  it("잠금 목록과 원본에 맞는 적용 기록이 모두 있어야 한다", () => {
    const input = make();
    const previous = openWithOldSvg(input);
    skipped(input, [], REASONS.refreshHistory);
    const [old] = previous;
    skipped(
      input,
      [{ ...old!, before: { ...old!.before, content: "다른 원본" } }],
      REASONS.refreshHistory,
    );
    (input.locked as Set<string>).clear();
    skipped(input, previous, REASONS.refreshNotListed);
  });

  it("적용 기록이 이어진 새 판은 이미 새 판으로 센다", () => {
    const input = make();
    const previous = openWithOldSvg(input);
    const [change] = planRefreshOpen(input, previous).changes;
    Object.assign(input.db.get(id(1))!, change!.after);
    const latest = { ...change!, kind: "refresh-open" as const };
    skipped(input, [latest], REASONS.refreshHistory);
    skipped(input, [...previous, latest], REASONS.alreadyNew);
  });

  it("먼저 글로 옮긴 본문과 줄어든 그림 칸을 적용 기록에서 확인한다", () => {
    const input = make([0]);
    const previous = openWithOldSvg(input);
    const [change] = planRefreshOpen(input, previous).changes;
    expect(change!.before.figureUrls).toEqual([
      stagedUrl(code, 1, "0".repeat(64)),
    ]);
    expect(change!.before.choiceFigureIndex).toEqual([0]);
    expect(change!.before.content).toContain("> <보기>");
    expect(change!.after.content).toBe(change!.before.content);
    expect(change!.contentChanged).toBe(false);
  });

  it("새 글 변환으로 그림 자리가 당겨져도 같은 주소는 교체 장수에 넣지 않는다", () => {
    const input = make([0]);
    const before = make();
    const [old] = planApply(before).changes;
    const previous = {
      ...old!,
      after: { ...old!.after, figureSourceMm: [46, 46] },
    };
    Object.assign(input.db.get(id(1))!, previous.after, {
      directUseAllowed: true,
    });
    const plan = planRefreshOpen(input, [previous]);
    expect(summarizeRefresh(plan, new Set([id(1)]))).toEqual({
      changedFigures: 0,
      contentChanged: [code],
      metadataRestored: 0,
      metadataDropped: [code],
      printWidthChanged: [{ code, before: [46, 46], after: [50.4] }],
    });
    const lines = describePlan(plan, summarizeRefresh(plan, new Set([id(1)])));
    expect(lines).toContain("  바꿀 그림 0장");
    expect(lines.join("\n")).toContain(`${code}  [46,46] → [50.4] mm`);
  });

  it.each([
    [
      REASONS.sameHands,
      (i: ApplyInput) => (i.review.get(keyOf(code, 1))!.by = "codex"),
    ],
    [
      REASONS.hash,
      (i: ApplyInput) => (i.draw.get(keyOf(code, 1))!.sha256 = sha("옛 그림")),
    ],
    [REASONS.gate, (i: ApplyInput) => i.gates.delete(keyOf(code, 1))],
    [
      REASONS.noMeta,
      (i: ApplyInput) => (i.files.get(keyOf(code, 1))!.meta = null),
    ],
    [REASONS.notStaged, (i: ApplyInput) => i.staged.clear()],
    [REASONS.notInManifest, (i: ApplyInput) => (i.manifest = null)],
    [REASONS.notDeployed, (i: ApplyInput) => (i.deployed = null)],
    [REASONS.noSolve, (i: ApplyInput) => (i.solve.length = 0)],
    [
      `${REASONS.held}: 해설이 없다`,
      (i: ApplyInput) => (i.db.get(id(1))!.solution = null),
    ],
  ])("한 그림이라도 문에 걸리면 통째로 건너뛴다 — %s", (reason, fail) => {
    const input = make();
    const previous = openWithOldSvg(input);
    fail(input);
    skipped(input, previous, reason);
  });

  it("같은 문항의 옛 본문이 백업되었을 때만 수식 경계 변경을 인정하고 그 본문으로 다음 갱신도 잇는다", () => {
    const { input, previous } = symbolWorld(1, code);
    const row = input.db.get(id(1))!;
    row.content = SYMBOLS_FIXED;
    const proof = { id: id(1), c: code, content: SYMBOLS_OLD };
    skipped(input, previous, REASONS.drifted);
    for (const wrong of [
      { ...proof, id: id(2) },
      { ...proof, c: "옛 코드" },
      { ...proof, content: SYMBOLS_FIXED },
    ]) {
      expect([...planRefreshOpen(input, previous, [wrong]).skipped]).toEqual([
        [REASONS.drifted, [code]],
      ]);
    }
    const plan = planRefreshOpen(input, previous, [proof]);
    expect(plan.changes).toHaveLength(1);
    const [change] = plan.changes;
    expect(change).toMatchObject({
      before: { content: SYMBOLS_FIXED },
      after: { content: SYMBOLS_FIXED },
      contentChanged: false,
    });
    Object.assign(row, change!.after);
    const latest = { ...change!, kind: "refresh-open" as const };
    expect([
      ...planRefreshOpen(input, [...previous, latest], [proof]).skipped,
    ]).toEqual([[REASONS.alreadyNew, [code]]]);
    row.content = SYMBOLS_FIXED.replace("parallel", "perp");
    expect([...planRefreshOpen(input, previous, [proof]).skipped]).toEqual([
      [REASONS.drifted, [code]],
    ]);
  });

  it("기호만 고치는 예외로 새 그림을 글로 옮기거나 이미 글로 옮긴 본문의 차이를 들이지 않는다", () => {
    const { input: svg, previous } = symbolWorld(1, code);
    const { input: text, previous: converted } = symbolWorld(1, code, [0]);
    const proof = [{ id: id(1), c: code, content: SYMBOLS_OLD }];
    expect([
      ...planRefreshOpen({ ...text, db: svg.db }, previous, proof).skipped,
    ]).toEqual([[REASONS.drifted, [code]]]);
    expect([
      ...planRefreshOpen(text, converted, [
        ...proof,
        { ...proof[0]!, content: converted[0]!.after.content },
      ]).skipped,
    ]).toEqual([[REASONS.drifted, [code]]]);
  });
});

it("재풀이도 그린 손과 달라야 그림을 싣는다", () => {
  const code = "J10505-B59-001";
  const input = world([
    { i: 1, code, content: SLOTS, figures: 2, cfi: [0, 0] },
  ]);
  const [first] = input.solve;
  input.solve = [
    { ...first!, solvedAnswer: "②", match: false },
    { ...first!, kind: "retry", by: "다른 손 하나", at: "t1" },
    { ...first!, kind: "retry", by: "codex", at: "t2" },
  ];
  expect([...planApply(input).skipped]).toEqual([[REASONS.sameHands, [code]]]);
  expect(planStage(input)).toEqual([]);
  input.solve[2]!.by = "다른 손 둘";
  expect(planApply(input).changes).toHaveLength(1);
});

describe("계획 — 다 갖춘 문항은 싣는다", () => {
  it("보기 그림 셋 — 같은 순서 · viewBox 치수 · 인쇄 mm · 보기 번호 그대로", () => {
    const input = world([
      {
        i: 1,
        code: "J20402-A89-001",
        content: CHOICES,
        figures: 3,
        cfi: [1, 2, 3],
      },
    ]);
    const plan = planApply(input);
    expect(plan.skipped.size).toBe(0);
    const [change] = plan.changes;
    expect(change!.after.figureUrls).toEqual(
      [0, 1, 2].map((n) =>
        stagedUrl("J20402-A89-001", n, sha(`J20402-A89-001#${n}`)),
      ),
    );
    expect(change!.after.figureDims).toEqual([274, 185, 274, 185, 274, 185]);
    expect(change!.after.figureSourceMm).toEqual([50.4, 50.4, 50.4]);
    expect(change!.after.choiceFigureIndex).toEqual([1, 2, 3]);
    expect(change!.contentChanged).toBe(false);
    expect(checkFigureSlots(change!.after.content, 3, [1, 2, 3])).toEqual(
      checkFigureSlots(CHOICES, 3, [1, 2, 3]),
    );
  });

  it("[그림:n] 자리 본문 — 본문 그대로 · 자리 검사 결과가 같다(문제 0)", () => {
    const input = world([
      {
        i: 2,
        code: "HC10102-A13-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
      },
    ]);
    const [change] = planApply(input).changes;
    expect(change!.after.content).toBe(SLOTS);
    expect(checkFigureSlots(SLOTS, 2, [0, 0])).toEqual([]);
    expect(
      checkFigureSlots(
        change!.after.content,
        change!.after.figureUrls.length,
        change!.after.choiceFigureIndex,
      ),
    ).toEqual([]);
  });

  it("글로 옮김 — [그림] 표지가 <보기> 인용 상자가 되고 그림이 빠진다", () => {
    const input = world([
      {
        i: 3,
        code: "J10701-A61-001",
        content: BOX,
        figures: 1,
        cfi: [0],
        text: [0],
      },
    ]);
    const [change] = planApply(input).changes;
    expect(change!.after.figureUrls).toEqual([]);
    expect(change!.after.choiceFigureIndex).toEqual([]);
    expect(change!.contentChanged).toBe(true);
    expect(change!.after.content).toBe(
      "다음 보기 중에서 각뿔대에 대한 설명으로 옳은 것을 모두 고르시오\n> <보기>\n> ㄱ. 두 밑면은 서로 평행하다.\n> ㄴ. 옆면은 모두 사다리꼴이다.",
    );
  });

  it("글로 옮김 — [그림:n] 자리 줄이 글이 되고 남은 자리 번호를 당긴다", () => {
    const input = world([
      {
        i: 4,
        code: "HM10310-A25-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
        text: [0],
      },
    ]);
    const [change] = planApply(input).changes;
    expect(change!.after.figureUrls).toHaveLength(1);
    expect(change!.after.content).toContain("> <보기>\n> ㄱ.");
    // 상자 뒤 글은 빈 줄로 끊는다 — 붙으면 마크다운이 뒤 줄 · 그림 자리를 상자 안으로 읽는다
    expect(change!.after.content).toContain(
      "> ㄴ. 옆면은 모두 사다리꼴이다.\n\n⑴ 넓이를 구하시오.\n[그림:1]\n⑵ 둘레를 구하시오.",
    );
    expect(change!.after.content).not.toContain("[그림:2]");
    expect(checkFigureSlots(change!.after.content, 1, [0])).toEqual([]);
  });

  it("보기 그림을 글로 옮기는 것은 받지 않는다", () => {
    const r = composeTextConversion(
      CHOICES,
      3,
      [1, 2, 3],
      new Map([[0, "<보기>\nㄱ. …"]]),
    );
    expect(r.ok).toBe(false);
  });
});

describe("저장소에 세울 그림(--stage)", () => {
  it("판정 · 해시 · 풀이가 갖춰진 문항의 SVG 만 — 글로 옮긴 것 · 모자란 문항은 빠진다", () => {
    const input = world([
      {
        i: 1,
        code: "J20402-A89-001",
        content: CHOICES,
        figures: 3,
        cfi: [1, 2, 3],
      },
      {
        i: 2,
        code: "HM10310-A25-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
        text: [0],
      },
      {
        i: 3,
        code: "J20505-A19-001",
        content: "그림에서 $x$ 는?\n[그림]",
        figures: 1,
        cfi: [0],
      },
    ]);
    input.review.delete(keyOf("J20505-A19-001", 0));
    input.staged.clear();
    input.manifest!.clear();
    const list = planStage(input);
    expect(list.map((e) => `${e.code}#${e.n}`)).toEqual([
      "J20402-A89-001#0",
      "J20402-A89-001#1",
      "J20402-A89-001#2",
      "HM10310-A25-001#1",
    ]);
    expect(list[3]!.url).toBe(
      stagedUrl("HM10310-A25-001", 1, sha("HM10310-A25-001#1")),
    );
  });
});

describe("계획 — 까닭 하나로 건너뛴다", () => {
  const code = "J20505-A19-001";
  const base = () =>
    world([
      { i: 9, code, content: "그림에서 $x$ 는?\n[그림]", figures: 1, cfi: [0] },
    ]);
  const k = keyOf(code, 0);
  const cases: Array<[string, (input: ApplyInput) => void]> = [
    [REASONS.noRow, (i) => i.db.clear()],
    [REASONS.open, (i) => (i.db.get(id(9))!.directUseAllowed = true)],
    // 🔴 리드의 잠금 목록 밖 — 다른 까닭(해설 없음 · 지면 검토 …)으로 잠긴 문항은 다시 그려도 열지 않는다
    [REASONS.notLocked, (i) => (i.locked as Set<string>).clear()],
    [REASONS.pastExam, (i) => (i.db.get(id(9))!.source = "past_exam")],
    [
      REASONS.drifted,
      (i) => (i.db.get(id(9))!.figureUrls = ["/figures/tb/other.png"]),
    ],
    [REASONS.drifted, (i) => (i.db.get(id(9))!.content = "고친 본문\n[그림]")],
    [REASONS.drifted, (i) => (i.db.get(id(9))!.answer = "④")],
    [REASONS.noVerdict, (i) => i.review.delete(k)],
    [REASONS.notPass, (i) => (i.review.get(k)!.verdict = "고침 필요")],
    [
      REASONS.notPass,
      (i) => {
        i.draw.get(k)!.verdict = "고침 필요";
        i.review.get(k)!.verdict = "고침 필요";
      },
    ],
    [REASONS.disagree, (i) => (i.review.get(k)!.verdict = "글로 옮김")],
    // 두 판정 · 풀이는 다른 손이 적는다
    [REASONS.sameHands, (i) => (i.review.get(k)!.by = "codex")],
    [
      REASONS.sameHands,
      (i) => {
        i.draw.get(k)!.by = "?";
        i.review.get(k)!.by = "?";
      },
    ],
    [REASONS.sameHands, (i) => (i.solve[0]!.by = "codex")],
    // 그린 쪽 해시 · 검수 쪽 해시 · 지금 파일 — 셋이 같아야 한다
    [REASONS.hash, (i) => (i.draw.get(k)!.sha256 = sha("예전 그림"))],
    [REASONS.hash, (i) => (i.review.get(k)!.sha256 = sha("예전 그림"))],
    [REASONS.hash, (i) => (i.files.get(k)!.svgSha = sha("다시 그림"))],
    // 기계 문 — 줄이 없다 · 걸렸다 · 다른 바이트의 줄이다
    [REASONS.gate, (i) => i.gates.clear()],
    [REASONS.gate, (i) => (i.gates.get(k)!.flags = ["굵은 글씨"])],
    [REASONS.gate, (i) => (i.gates.get(k)!.sha256 = sha("예전 그림"))],
    [REASONS.noMeta, (i) => (i.files.get(k)!.meta = null)],
    // 그림 기록이 다른 바이트의 것 — 치수 · 인쇄 mm 를 그 그림에서 읽지 않는다
    [REASONS.noMeta, (i) => (i.files.get(k)!.meta!.sha256 = sha("다시 그림"))],
    // 그림 기록의 인쇄 폭이 지면 함수로 다시 셈한 값과 다르다(예전 셈으로 적은 meta) — 다시 만들기 전엔 싣지 않는다
    [REASONS.staleMeta, (i) => (i.files.get(k)!.printed!.newMm = 42.45)],
    [REASONS.staleMeta, (i) => (i.files.get(k)!.printed = null)],
    [REASONS.notStaged, (i) => i.staged.clear()],
    [REASONS.notInManifest, (i) => i.manifest!.clear()],
    [REASONS.notDeployed, (i) => i.deployed!.clear()],
    [REASONS.noSolve, (i) => (i.solve.length = 0)],
    [REASONS.solveMismatch, (i) => (i.solve[0]!.match = false)],
    // 풀이가 본 그림 · 본문이 지금 것과 다르다
    [
      REASONS.solveStale,
      (i) => (i.solve[0]!.figureSha = { "0": sha("예전 그림") }),
    ],
    [REASONS.solveStale, (i) => (i.solve[0]!.contentSha256 = sha("예전 본문"))],
    [
      REASONS.solvePending,
      (i) => {
        i.solve[0]!.match = null;
        i.solve[0]!.solvedAnswer = "3번";
      },
    ],
    [
      REASONS.solveRedone,
      (i) =>
        i.solve.push({
          ...i.solve[0]!,
          solvedAnswer: "④",
          at: "2026-12-17T01:00:00Z",
        }),
    ],
    // 예전 꼴 줄이 꼴이 다른 답을 «일치»로 적었다 — 정답을 보고 정했을 수 있다
    [
      REASONS.solveUnproven,
      (i) => {
        i.solve[0]!.kind = undefined;
        i.solve[0]!.solvedAnswer = "3번";
      },
    ],
    // 적재기라면 잠갔을 까닭 — 적재기와 같은 함수(holdReasons.ts)
    [`${REASONS.held}: 해설이 없다`, (i) => (i.db.get(id(9))!.solution = null)],
    // 해설이 있어도 지면에 못 낼 꼴(KaTeX 가 포기한다)이면 적재기는 «해설 없음»으로 잠갔다
    [
      `${REASONS.held}: 해설이 없다`,
      (i) => (i.db.get(id(9))!.solution = "$\\frac{1}{2$ 이다"),
    ],
  ];
  it.each(cases)("%s", (reason, breakIt) => {
    const input = base();
    breakIt(input);
    const plan = planApply(input);
    expect(plan.changes).toEqual([]);
    expect([...plan.skipped.entries()]).toEqual([[reason, [code]]]);
  });

  it("다 갖춘 기준 문항은 싣는다(위 까닭들의 대조)", () => {
    expect(planApply(base()).changes).toHaveLength(1);
  });

  it("적재기 까닭 — 출판사 이름 · 실린 뒤 보기 그림 짝을 모름 · 그림 자리 검사(나빠지지 않아도) 는 열지 않는다", () => {
    const named = base();
    named.db.get(id(9))!.solution =
      "천재교육 교과서 87쪽의 풀이를 보면 $x=3$ 이다.";
    expect([...planApply(named).skipped.keys()][0]).toMatch(
      `${REASONS.held}: 출판사 이름`,
    );

    // 보기가 그림뿐인데 짝 배열이 비었다 — 싣기 전에도 «모른다»였지만 «나빠지지 않으면 통과»가 아니다
    const unlinkedCode = "J20402-A89-002";
    const unlinked = world([
      { i: 11, code: unlinkedCode, content: CHOICES, figures: 3, cfi: [] },
    ]);
    expect([...planApply(unlinked).skipped.entries()]).toEqual([
      [REASONS.unlinked, [unlinkedCode]],
    ]);

    // [그림:n] 자리가 그림 수와 안 맞는다 — 싣기 전과 같아도 연다면 학생이 못 푼다
    const slotCode = "HC10102-A13-002";
    const slots = world([
      {
        i: 12,
        code: slotCode,
        content: "그림을 보고 답하시오.\n[그림:1]\n[그림:3]",
        figures: 2,
        cfi: [0, 0],
      },
    ]);
    expect([...planApply(slots).skipped.entries()]).toEqual([
      [REASONS.slots, [slotCode]],
    ]);
  });

  it("공용 그림 목록을 안 보는 드라이런(--no-manifest)은 목록 없이도 계획을 낸다", () => {
    const input = base();
    input.manifest = null;
    expect(planApply(input).changes).toHaveLength(1);
  });

  it("드라이런 표 — 분모 · 풀 문항 · 건너뛸 문항(까닭별) · 바꿀 칸", () => {
    const input = world([
      {
        i: 1,
        code: "J20402-A89-001",
        content: CHOICES,
        figures: 3,
        cfi: [1, 2, 3],
      },
      { i: 9, code, content: "그림에서 $x$ 는?\n[그림]", figures: 1, cfi: [0] },
    ]);
    input.staged.clear();
    input.staged.set(
      stagedUrl("J20402-A89-001", 0, sha("J20402-A89-001#0")),
      sha("J20402-A89-001#0"),
    );
    input.staged.set(
      stagedUrl("J20402-A89-001", 1, sha("J20402-A89-001#1")),
      sha("J20402-A89-001#1"),
    );
    input.staged.set(
      stagedUrl("J20402-A89-001", 2, sha("J20402-A89-001#2")),
      sha("J20402-A89-001#2"),
    );
    const lines = describePlan(planApply(input), 2);
    expect(lines[0]).toBe("묶음 b-test — 문항 2 (분모)");
    expect(lines[1]).toBe("  풀 문항 1");
    expect(lines[2]).toBe("  건너뛸 문항 1");
    expect(lines[3]).toContain(`${REASONS.notStaged}: ${code}`);
    expect(lines.join("\n")).toContain(
      "J20402-A89-001  figure_urls 래스터 3 → SVG 3",
    );
    expect(lines.at(-1)).toBe(
      "문항 메타데이터가 지워질 행(트리거 — 실을 문항 1의 것): 2",
    );
    // 처음 싣기도 갱신과 같은 규칙 — 그림만 바뀐 문항의 메타데이터는 같은 값으로 다시 넣는다(2026-12-21)
    const plan = planApply(input);
    const summary = describePlan(
      plan,
      summarizeRefresh(plan, new Set([id(1)])),
    );
    expect(summary).toContain("지워졌다 다시 넣을 메타데이터 1행");
    expect(summary).toContain("본문이 바뀌어 지울 메타데이터 0행");
  });
});

describe("인쇄 크기 — 실린 문항이 학습지 · 시험지에서 몇 mm 로 찍히나", () => {
  /** 라벨 있는 그림의 지면 함수(`figureSvgLabelWidthMm`) 셈 — 인쇄 폭 = viewBox 폭 × (대문자 2.46 mm ÷ 0.683) ÷ 라벨 글꼴 단위 */
  const CAP_MM = 2.46;
  const metaFor = (
    sha256: string,
    vbW: number,
    vbH: number,
    units: number,
  ) => ({
    sha256,
    viewBox: [vbW, vbH] as [number, number],
    newMm: Math.round(((vbW * (CAP_MM / 0.683)) / units) * 100) / 100,
    labelUnits: units,
  });
  /** 지면에서 대문자 라벨 높이(mm) — 라벨 글꼴 단위 × 0.683 × 인쇄 폭 ÷ viewBox 폭(저장된 반올림 치수) */
  const capMm = (units: number, printed: number, vbW: number) =>
    (units * 0.683 * printed) / vbW;

  it("새 mm 로 찍혀 대문자가 2.46 mm — 옛 스캔 칸(스캔 mm · 픽셀 치수)과 무관하다", () => {
    const code = "J10502-A30-001";
    const input = world([
      {
        i: 1,
        code,
        content: "그림에서 $\\angle x$ 의 크기는?\n[그림]",
        figures: 1,
        cfi: [0],
      },
    ]);
    const s = sha(`${code}#0`);
    input.files.get(keyOf(code, 0))!.meta = metaFor(s, 200, 150, 16.8);
    input.files.get(keyOf(code, 0))!.printed = metaFor(s, 200, 150, 16.8);
    for (const scan of [
      { figureSourceMm: [35.54], figureDims: [494, 248] },
      { figureSourceMm: [28], figureDims: [1200, 800] },
    ]) {
      const row = input.db.get(id(1))!;
      Object.assign(row, scan);
      const item = input.batch.items[0]!;
      Object.assign(item, scan);
      const [change] = planApply(input).changes;
      // 옛 스캔 칸이 남았다면 스캔 mm 로 찍혔다 — 바뀐 뒤에는 그 값이 하나도 없다
      expect(printWidthsMm(change!.before)).toEqual([
        Math.round(Math.min(70, scan.figureSourceMm[0]!) * 10) / 10,
      ]);
      expect(change!.after.figureDims).toEqual([200, 150]);
      expect(change!.after.figureSourceMm).toEqual([42.9]);
      const [printed] = printWidthsMm(change!.after);
      expect(printed).toBe(42.9);
      expect(capMm(16.8, printed!, 200)).toBeCloseTo(CAP_MM, 2);
    }
  });

  it("넓은 그림은 학습지 70 mm 상한에서 줄어든다(대문자도 그만큼 작아진다)", () => {
    const code = "J20706-A62-001";
    const input = world([
      {
        i: 1,
        code,
        content: "다음 그림에서 두 원기둥의 부피의 비는?\n[그림]",
        figures: 1,
        cfi: [0],
      },
    ]);
    input.files.get(keyOf(code, 0))!.meta = metaFor(
      sha(`${code}#0`),
      338,
      160,
      14,
    );
    input.files.get(keyOf(code, 0))!.printed = {
      ...input.files.get(keyOf(code, 0))!.meta!,
    };
    const [change] = planApply(input).changes;
    expect(change!.after.figureSourceMm).toEqual([87]);
    const [printed] = printWidthsMm(change!.after);
    expect(printed).toBe(70);
    expect(capMm(14, printed!, 338)).toBeCloseTo(1.98, 2);
  });
});

describe("DB — CHECK 가 걸린 표에서 한 거래로 싣는다(Prisma 경로)", () => {
  const pg = new PGlite();
  const { client } = pglitePrisma(pg, "scan-redraw-apply");
  const backupDir = mkdtempSync(path.join(tmpdir(), "scan-redraw-apply-"));
  const backupPath = (rowId: string) => path.join(backupDir, `${rowId}.jsonl`);
  const migration = readdirSync(
    path.join(process.cwd(), "prisma", "migrations"),
  ).find((d) => d.endsWith("_problem_raster_figure_locked"))!;

  beforeAll(async () => {
    await pg.exec(`
      CREATE TYPE problem_source AS ENUM ('manual', 'past_exam', 'transformed', 'ai_generated', 'school_textbook');
      CREATE TABLE problem (
        id uuid PRIMARY KEY,
        problem_code text,
        content text NOT NULL,
        answer text NOT NULL DEFAULT '',
        solution text,
        figure_urls text[] NOT NULL DEFAULT '{}',
        figure_dims integer[] NOT NULL DEFAULT '{}',
        figure_source_mm double precision[] NOT NULL DEFAULT '{}',
        choice_figure_index integer[] NOT NULL DEFAULT '{}',
        direct_use_allowed boolean NOT NULL DEFAULT true,
        updated_at timestamp(3) NOT NULL DEFAULT now(),
        unit_id uuid,
        difficulty integer,
        family_key text, question_group_key text, actual_format text, actual_format_version text, actual_format_digest text,
        question_type text,
        problem_type text,
        figure_svg text,
        figure_source text,
        origin_problem_id uuid,
        source_material_id uuid,
        source problem_source
      );
      CREATE ROLE anon;
      CREATE ROLE authenticated;`);
    await pg.exec(
      readFileSync(
        "prisma/migrations/20261216170000_problem_metadata/migration.sql",
        "utf8",
      ),
    );
    const sql = readFileSync(
      path.join(
        process.cwd(),
        "prisma",
        "migrations",
        migration,
        "migration.sql",
      ),
      "utf8",
    );
    for (const part of sql.split(/^-- statement$/m)) {
      const statement = part
        .split("\n")
        .filter((l) => !l.trimStart().startsWith("--"))
        .join("\n")
        .trim();
      if (statement) await pg.exec(statement);
    }
  });
  afterAll(async () => {
    await client.$disconnect();
    await pg.close();
    for (const file of readdirSync(backupDir))
      unlinkSync(path.join(backupDir, file));
    rmdirSync(backupDir);
  });

  async function seed(input: ApplyInput) {
    for (const row of input.db.values())
      await pg.query(
        `INSERT INTO problem (id, problem_code, content, answer, solution, figure_urls, figure_dims, figure_source_mm, choice_figure_index, direct_use_allowed, source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          row.id,
          row.problemCode,
          row.content,
          row.answer,
          row.solution,
          row.figureUrls,
          row.figureDims,
          row.figureSourceMm,
          row.choiceFigureIndex,
          row.directUseAllowed,
          row.source,
        ],
      );
  }
  const read = async (rowId: string) =>
    (
      await pg.query<{
        open: boolean;
        urls: string[];
        dims: number[];
        mm: number[];
        cfi: number[];
        content: string;
      }>(
        `SELECT direct_use_allowed AS open, figure_urls AS urls, figure_dims AS dims, figure_source_mm AS mm,
                choice_figure_index AS cfi, content FROM problem WHERE id = $1`,
        [rowId],
      )
    ).rows[0]!;
  const seedMetadata = (rowId: string) =>
    pg.query(
      `INSERT INTO problem_metadata
         (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details, updated_at)
       VALUES ($1, 2, 'shape_measure', 'reasoning', 'scan', 'reviewed',
         '{"근거":{"값":9007199254740993}}', '2026-12-17T04:00:00.123456Z')`,
      [rowId],
    );
  const readMetadata = async (rowId: string) =>
    (
      await pg.query<{ snapshot: string }>(
        "SELECT to_jsonb(m)::text AS snapshot FROM problem_metadata m WHERE problem_id = $1",
        [rowId],
      )
    ).rows[0]?.snapshot;

  it("지정한 폴더에서 기호 보정 백업만 읽고, 폴더가 없으면 빈 증거로 본다", () => {
    expect(readBackslashFixBackups(path.join(backupDir, "없는 폴더"))).toEqual(
      [],
    );
    const proof = {
      id: id(1100008),
      c: "J10505-B60-001",
      content: SYMBOLS_OLD,
    };
    const unrelated = { ...proof, id: id(1100009) };
    writeFileSync(
      path.join(backupDir, "backslash-fix-2026-12-18.jsonl"),
      JSON.stringify(proof) + "\n",
    );
    writeFileSync(
      path.join(backupDir, "다른-백업.jsonl"),
      JSON.stringify(unrelated) + "\n",
    );
    expect(readBackslashFixBackups(backupDir)).toEqual([proof]);
  });

  it("기호가 고쳐진 현재 본문을 CAS 로 지키고 갱신과 되돌리기 뒤에도 메타데이터를 유지한다", async () => {
    const code = "J10505-B60-001";
    const rowId = id(1100008);
    const { input, previous } = symbolWorld(1100008, code);
    await seed(input);
    await seedMetadata(rowId);
    const before = await read(rowId);
    const metadata = await readMetadata(rowId);
    const plan = planRefreshOpen(input, previous, [
      { id: rowId, c: code, content: SYMBOLS_OLD },
    ]);
    expect(plan.changes).toHaveLength(1);

    const setContent = (content: string) =>
      pg.query("UPDATE problem SET content = $2 WHERE id = $1", [
        rowId,
        content,
      ]);
    await setContent(`${SYMBOLS_FIXED} `);
    await expect(
      applyPlan(client, plan, backupPath(id(1100009))),
    ).rejects.toThrow(code);
    expect((await read(rowId)).urls).toEqual(before.urls);
    await setContent(SYMBOLS_FIXED);
    await seedMetadata(rowId);

    const backup = backupPath(rowId);
    expect(await applyPlan(client, plan, backup)).toBe(1);
    expect(await read(rowId)).toMatchObject({
      open: true,
      content: SYMBOLS_FIXED,
      urls: plan.changes[0]!.after.figureUrls,
    });
    expect(await readMetadata(rowId)).toBe(metadata);
    expect(
      await revertChanges(client, readJsonl<BackupChange>(backup)),
    ).toEqual({ reverted: 1, skipped: [] });
    expect(await read(rowId)).toEqual(before);
    expect(await readMetadata(rowId)).toBe(metadata);
  });

  it("열린 채로 그림을 갱신하고, 본문이 그대로인 문항만 트리거가 지운 행을 즉시 복구한다", async () => {
    const [a, b] = [id(1100001), id(1100002)];
    const items = [
      {
        i: 1100001,
        code: "J20503-A16-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
      },
      {
        i: 1100002,
        code: "J20503-A71-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
      },
    ];
    const original = world(items);
    const previous = openWithOldSvg(original);
    const current = world([items[0]!, { ...items[1]!, text: [0] }]);
    current.db = original.db;
    await seed(current);
    await pg.exec(
      `ALTER TABLE problem ADD CHECK (id NOT IN ('${a}', '${b}') OR direct_use_allowed)`,
    );
    await seedMetadata(a);
    await seedMetadata(b);
    const oldA = await read(a);
    const oldB = await read(b);
    const metaA = await readMetadata(a);
    const metaB = await readMetadata(b);
    const plan = planRefreshOpen(current, previous);
    expect(plan.changes).toHaveLength(2);
    const metadata = await readRefreshMetadataIds(client, plan);
    expect(summarizeRefresh(plan, metadata)).toMatchObject({
      changedFigures: 3,
      contentChanged: [items[1]!.code],
      metadataRestored: 1,
      metadataDropped: [items[1]!.code],
    });

    const backup = backupPath(a);
    expect(await applyPlan(client, plan, backup)).toBe(2);
    const saved = readJsonl<BackupChange>(backup);
    expect(saved.map((c) => [c.kind, c.metadataBefore])).toEqual([
      ["refresh-open", metaA],
      ["refresh-open", metaB],
    ]);
    expect(await read(a)).toMatchObject({
      open: true,
      urls: plan.changes[0]!.after.figureUrls,
    });
    expect(await read(b)).toMatchObject({
      open: true,
      content: plan.changes[1]!.after.content,
    });
    expect(await readMetadata(a)).toBe(metaA);
    expect(await readMetadata(b)).toBeUndefined();
    await expect(applyPlan(client, plan, backup)).rejects.toThrow("EEXIST");
    expect(readJsonl<BackupChange>(backup)).toEqual(saved);

    expect(await revertChanges(client, saved)).toEqual({
      reverted: 2,
      skipped: [],
    });
    expect(await read(a)).toEqual(oldA);
    expect(await read(b)).toEqual(oldB);
    expect(await readMetadata(a)).toBe(metaA);
    expect(await readMetadata(b)).toBe(metaB);
  });

  it("열린 문항 갱신 중 뒤 문항의 CAS 가 실패하면 먼저 바꾼 그림과 메타데이터도 되돌린다", async () => {
    const input = world([
      {
        i: 1100003,
        code: "J20503-A16-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
      },
      {
        i: 1100004,
        code: "J20503-A71-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
      },
    ]);
    const [a, b] = [id(1100003), id(1100004)];
    const previous = openWithOldSvg(input);
    await seed(input);
    await seedMetadata(a);
    const oldA = await read(a);
    const oldB = await read(b);
    const metadataA = await readMetadata(a);
    const plan = planRefreshOpen(input, previous);
    expect(plan.changes).toHaveLength(2);
    await pg.query(
      "UPDATE problem SET solution = '남이 바꾼 풀이' WHERE id = $1",
      [b],
    );
    await expect(applyPlan(client, plan, backupPath(a))).rejects.toThrow(
      "J20503-A71-001",
    );
    expect(await read(a)).toEqual(oldA);
    expect(await read(b)).toEqual(oldB);
    expect(await readMetadata(a)).toBe(metadataA);
  });

  it("주소가 같고 인쇄 폭만 바뀌면 트리거가 행을 지우지 않는다", async () => {
    const rowId = id(1100005);
    const input = world([
      {
        i: 1100005,
        code: "J20503-A16-001",
        content: SLOTS,
        figures: 2,
        cfi: [0, 0],
      },
    ]);
    const [current] = planApply(input).changes;
    const previous = openWithOldSvg(input);
    previous[0]!.after.figureUrls = current!.after.figureUrls;
    input.db.get(rowId)!.figureUrls = current!.after.figureUrls;
    await seed(input);
    await seedMetadata(rowId);
    const meta = await readMetadata(rowId);
    const before = await read(rowId);
    const plan = planRefreshOpen(input, previous);
    const metadata = await readRefreshMetadataIds(client, plan);
    expect(summarizeRefresh(plan, metadata)).toMatchObject({
      changedFigures: 0,
      metadataRestored: 0,
      metadataDropped: [],
    });
    const backup = backupPath(rowId);
    expect(await applyPlan(client, plan, backup)).toBe(1);
    expect(await read(rowId)).toMatchObject({ open: true, mm: [50.4, 50.4] });
    expect(await readMetadata(rowId)).toBe(meta);
    expect(
      await revertChanges(client, readJsonl<BackupChange>(backup)),
    ).toEqual({
      reverted: 1,
      skipped: [],
    });
    expect(await read(rowId)).toEqual(before);
    expect(await readMetadata(rowId)).toBe(meta);
  });

  it("메타데이터를 백업하고, 그림만 바뀐 문항은 같은 값으로 다시 넣고 글로 옮긴 문항은 비운다 · 되돌릴 문항에만 원래 행을 복구한다", async () => {
    const input = world([
      {
        i: 21,
        code: "J20402-A89-001",
        content: CHOICES,
        figures: 3,
        cfi: [1, 2, 3],
      },
      {
        i: 22,
        code: "J10701-A61-001",
        content: BOX,
        figures: 1,
        cfi: [0],
        text: [0],
      },
    ]);
    await seed(input);
    await seedMetadata(id(21));
    await seedMetadata(id(22));
    const originalMetadata = await readMetadata(id(21));
    const otherMetadata = await readMetadata(id(22));
    expect(originalMetadata).toContain("9007199254740993");
    const plan = planApply(input);
    expect(plan.changes).toHaveLength(2);
    const backup = backupPath(id(21));
    expect(await applyPlan(client, plan, backup)).toBe(2);
    const saved = readJsonl<BackupChange>(backup);
    expect(saved.every((change) => change.kind === undefined)).toBe(true);
    expect(saved.map((change) => change.metadataBefore)).toEqual([
      originalMetadata,
      otherMetadata,
    ]);
    // 2026-12-18 그림 갱신이 그림만 바꾸고 부가 정보를 지운 사고 — 그림만 바뀐 문항은 분류가 그대로다(2026-12-21)
    expect(await readMetadata(id(21))).toBe(originalMetadata);
    // 글로 옮겨 본문이 바뀐 문항은 트리거의 뜻대로 비운다 — 커밋 뒤 되읽기가 센다
    expect(await readMetadata(id(22))).toBeUndefined();
    expect(await missingProblemMetadata(client, [id(21), id(22)])).toEqual([
      id(22),
    ]);
    const a = await read(id(21));
    expect(a.open).toBe(true);
    expect(a.urls).toEqual(plan.changes[0]!.after.figureUrls);
    expect(a.dims).toEqual([274, 185, 274, 185, 274, 185]);
    expect(a.mm).toEqual([50.4, 50.4, 50.4]);
    expect(a.cfi).toEqual([1, 2, 3]);
    const b = await read(id(22));
    expect(b).toMatchObject({ open: true, urls: [], cfi: [] });
    expect(b.content).toContain("<보기>");

    // 되돌리기 — 하나는 그 뒤 남이 본문을 고쳤다: 그것은 덮지 않는다
    await pg.query(
      "UPDATE problem SET content = content || ' ' WHERE id = $1",
      [id(22)],
    );
    const result = await revertChanges(client, saved);
    expect(result).toEqual({ reverted: 1, skipped: ["J10701-A61-001"] });
    expect(await read(id(21))).toMatchObject({
      open: false,
      urls: input.batch.items[0]!.figureUrls,
      cfi: [1, 2, 3],
    });
    expect(await readMetadata(id(21))).toBe(originalMetadata);
    expect(await readMetadata(id(22))).toBeUndefined();
  });

  it("한 줄이라도 그 사이 바뀌었으면 던지고 반쪽 없이 되돌린다", async () => {
    const input = world([
      {
        i: 31,
        code: "J20503-A16-001",
        content: "외심 O\n[그림]",
        figures: 1,
        cfi: [0],
      },
      {
        i: 32,
        code: "J20503-A71-001",
        content: "넓이는?\n[그림]",
        figures: 1,
        cfi: [0],
      },
    ]);
    await seed(input);
    const plan = planApply(input);
    expect(plan.changes).toHaveLength(2);
    await pg.query(
      "UPDATE problem SET figure_urls = '{/figures/tb/moved.png}' WHERE id = $1",
      [id(32)],
    );
    await expect(applyPlan(client, plan, backupPath(id(31)))).rejects.toThrow(
      "J20503-A71-001",
    );
    expect(await read(id(31))).toMatchObject({
      open: false,
      urls: input.batch.items[0]!.figureUrls,
    });
  });

  it.each([
    [
      "figure_dims",
      "UPDATE problem SET figure_dims = '{401,200}' WHERE id = $1",
    ],
    [
      "figure_source_mm",
      "UPDATE problem SET figure_source_mm = '{41}' WHERE id = $1",
    ],
    [
      "choice_figure_index",
      "UPDATE problem SET choice_figure_index = '{1}' WHERE id = $1",
    ],
    ["answer", "UPDATE problem SET answer = '④' WHERE id = $1"],
    ["solution", "UPDATE problem SET solution = NULL WHERE id = $1"],
  ])(
    "CAS — 계획 뒤 %s 가 바뀌었으면 싣지 않고 거래 전체를 되돌린다",
    async (_column, sql) => {
      const n = 40 + Math.floor(Math.random() * 1e6);
      const input = world([
        {
          i: n,
          code: "J20503-A16-002",
          content: "외심 O\n[그림]",
          figures: 1,
          cfi: [0],
        },
      ]);
      await seed(input);
      const plan = planApply(input);
      expect(plan.changes).toHaveLength(1);
      await pg.query(sql, [id(n)]);
      await expect(applyPlan(client, plan, backupPath(id(n)))).rejects.toThrow(
        "J20503-A16-002",
      );
      expect(await read(id(n))).toMatchObject({
        open: false,
        urls: input.batch.items[0]!.figureUrls,
      });
    },
  );

  it("메타데이터가 지워질 행은 실을 문항의 것만 센다", async () => {
    const [a, b] = [id(51), id(52)];
    await pg.query(
      "INSERT INTO problem (id, content) VALUES ($1, ''), ($2, '')",
      [a, b],
    );
    await seedMetadata(a);
    await seedMetadata(b);
    expect(await countMetadataRows(client, [a])).toBe(1);
    expect(await countMetadataRows(client, [a, b])).toBe(2);
    expect(await countMetadataRows(client, [id(53)])).toBe(0);
    expect(await countMetadataRows(client, [])).toBe(0);
  });
});

describe("배포 확인 — origin/main 의 영수증 · 파일", () => {
  const url = stagedUrl("J20402-A89-001", 0, sha("J20402-A89-001#0"));
  const bytes = Buffer.from("<svg>새 그림</svg>");
  const manifest = {
    schemaVersion: 1,
    sourceCommit: "a".repeat(40),
    entries: {
      [url]: {
        objectPath: `v1/${sha256Of(bytes)}${url}`,
        mimeType: "image/svg+xml",
        size: bytes.length,
        sha256: sha256Of(bytes),
      },
    },
  };
  const receipt = (over: Record<string, unknown> = {}) => ({
    schemaVersion: 1,
    status: "verified",
    manifestSha256: manifestSha256(manifest),
    sourceCommit: manifest.sourceCommit,
    count: 1,
    totalBytes: bytes.length,
    ...over,
  });
  const main = (
    over: Partial<MainSnapshot> = {},
    r = receipt(),
  ): MainSnapshot => ({
    commit: "b".repeat(40),
    manifestText: JSON.stringify(manifest),
    receiptText: JSON.stringify(r),
    blobs: new Map([[`public${url}`, gitBlobId(bytes)]]),
    ...over,
  });
  const local = new Map([[url, gitBlobId(bytes)]]);

  it("영수증이 맞고 파일이 같은 바이트로 있으면 배포됨", () => {
    expect(deployedFromMain(main(), local)).toEqual({
      deployed: new Map([[url, sha256Of(bytes)]]),
      why: null,
    });
  });

  it.each([
    [
      "영수증이 verified 가 아니다",
      main({}, receipt({ status: "manifest-created" })),
    ],
    [
      "영수증의 manifestSha256 이 목록과 다르다",
      main({}, receipt({ manifestSha256: "0".repeat(64) })),
    ],
    ["origin/main 에 영수증이 없다", main({ receiptText: null })],
    ["origin/main 에 그 SVG 파일이 없다", main({ blobs: new Map() })],
    [
      "origin/main 의 파일이 다른 바이트다",
      main({ blobs: new Map([[`public${url}`, gitBlobId("<svg>옛</svg>")]]) }),
    ],
  ])("%s → 배포 전", (_name, snapshot) => {
    expect(deployedFromMain(snapshot, local).deployed.size).toBe(0);
  });

  it("git 블롭 id 는 git 과 같은 셈이다", () => {
    // `printf 'hello\n' | git hash-object --stdin`
    expect(gitBlobId("hello\n")).toBe(
      "ce013625030ba8dba906f756967f9e9ca394464a",
    );
  });
});

// @vitest-environment node
/**
 * 다시 굽기(`scripts/qa/scan-redraw/rebake.ts`) — 엔진 «모서리 이음»(2026-12-18) 뒤 판정을 새 바이트로 이어 붙인다.
 *
 * 무는 것:
 *  · «끝에 붙은 이음 `<path>` 를 떼면 옛 바이트와 같다»일 때만 joinOnly — 그 밖의 차이 · 끝이 아닌 자리의 이음은 조건 밖.
 *  · 이어 붙인 줄은 싣는 도구(`apply.ts`)의 문을 **그대로** 지난다 — 열려 있던 그림은 새 바이트로 열리고,
 *    막혀 있던 그림(같은 손 · 다시 푼 풀이 · 미정)은 새 바이트에서도 막힌다. 이어 붙임이 막음을 열거나 닫지 않는다.
 *  · 옛 줄은 그대로 두고 덧붙이기만 · `by` 는 원래 손(이어 붙인 손은 `relink.by`) · 풀이 줄의 `at` · `matchOf` 그대로.
 */
import { describe, expect, it } from "vitest";

import {
  type FigureFile,
  planStage,
} from "../../../scripts/qa/scan-redraw/apply";
import {
  type Batch,
  type SolveLine,
  type VerdictLine,
  keyOf,
  lastVerdicts,
  resolveSolve,
  sha256Of,
} from "../../../scripts/qa/scan-redraw/batchFormat";
import type { GateResult } from "../../../scripts/qa/scan-redraw/gate";
import {
  type FigureOutcome,
  REBAKE_HAND,
  classifyRebake,
  planRelinks,
  relinkVerdict,
  stripCornerJoins,
} from "../../../scripts/qa/scan-redraw/rebake";

const JOIN =
  '  <path d="M 1 1 2 1 2 2 Z M 5 5 C 5 6 6 6 6 5 Z" fill="#111111" stroke="none" data-figure-role="corner-join" />\n';
const OLD =
  '<svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg">\n  <g>\n    <line x1="0" y1="0" x2="9" y2="0" stroke="#111111" stroke-width="1.9" />\n  </g>\n</svg>';
const withJoins = (svg: string, joins: string) =>
  svg.replace("</svg>", joins + "</svg>");

describe("이음 조각 떼기 — 조건", () => {
  it("끝의 이음 하나 · 둘(색이 둘)을 떼면 옛 바이트 — joinOnly", () => {
    expect(stripCornerJoins(withJoins(OLD, JOIN))).toEqual({
      svg: OLD,
      joins: 1,
    });
    expect(classifyRebake(OLD, withJoins(OLD, JOIN))).toBe("joinOnly");
    const two = JOIN + JOIN.replace("#111111", "#9b2c2c");
    expect(classifyRebake(OLD, withJoins(OLD, two))).toBe("joinOnly");
  });

  it("옛 SVG 가 이미 앞 판의 이음을 달고 있으면 양쪽에서 떼고 견준다 — 이음이 사라진 판도", () => {
    const older = JOIN.replace("M 1 1 2 1 2 2 Z", "M 1 1 3 1 3 3 Z");
    expect(classifyRebake(withJoins(OLD, older), withJoins(OLD, JOIN))).toBe(
      "joinOnly",
    );
    expect(classifyRebake(withJoins(OLD, older), OLD)).toBe("joinOnly");
    expect(
      classifyRebake(
        withJoins(OLD, older),
        withJoins(OLD.replace('x2="9"', 'x2="8"'), JOIN),
      ),
    ).toBe("other");
  });

  it("같으면 same · 이음 말고도 다르면 · 이음이 끝이 아니면 · 표지가 다르면 other", () => {
    expect(classifyRebake(OLD, OLD)).toBe("same");
    expect(
      classifyRebake(OLD, withJoins(OLD.replace('x2="9"', 'x2="8"'), JOIN)),
    ).toBe("other");
    // 이음이 묶음 안(끝이 아닌 자리)에 들어가 있다
    expect(classifyRebake(OLD, OLD.replace("  </g>", JOIN + "  </g>"))).toBe(
      "other",
    );
    expect(
      classifyRebake(
        OLD,
        withJoins(OLD, JOIN.replace("corner-join", "marker")),
      ),
    ).toBe("other");
    // 이음 없이 다른 바이트
    expect(classifyRebake(OLD, OLD.replace("#111111", "#000000"))).toBe(
      "other",
    );
  });
});

// ── 싣는 도구의 문을 그대로 지나는가 ─────────────────────────────────────────

const CODE = "J20402-A89-001";
const CONTENT =
  "그림을 보고 물음에 답하시오.\n[그림:1]\n⑴ 넓이를 구하시오.\n[그림:2]\n⑵ 둘레를 구하시오.";
const OLD0 = sha256Of("old f0");
const NEW0 = sha256Of("new f0");
const SHA1 = sha256Of("f1 — 바뀌지 않음");

const batch: Batch = {
  batchId: "b-test",
  createdAt: "2026-12-18",
  from: "test",
  items: [
    {
      problemId: "00000000-0000-4000-8000-000000000001",
      problemCode: CODE,
      layer: "중2",
      source: "school_textbook",
      figureUrls: ["/figures/tb/a/q1.png", "/figures/tb/a/q2.png"],
      figureDims: [400, 200, 400, 200],
      figureSourceMm: [40, 40],
      choiceFigureIndex: [],
      content: CONTENT,
      answer: "③",
      contentSha256: sha256Of(CONTENT),
    },
  ],
};

const meta = (sha: string) => ({
  sha256: sha,
  viewBox: [274.4, 184.6] as [number, number],
  newMm: 50.44,
  labelUnits: 16.8,
});
const fileOf = (sha: string): FigureFile => ({
  svgSha: sha,
  textSha: null,
  text: null,
  meta: meta(sha),
  printed: meta(sha),
});
const gateOf = (n: number, sha: string): GateResult => ({
  code: CODE,
  n,
  sha256: sha,
  flags: [],
  touching: [],
  near: [],
  bold: [],
  untypeset: [],
  missing: [],
});
const verdict = (n: number, sha: string, by: string): VerdictLine => ({
  code: CODE,
  n,
  verdict: "통과",
  sha256: sha,
  why: "원본과 같다",
  by,
  at: "2026-12-17T00:00:00Z",
});
const answer = (
  shas: [string, string],
  over: Partial<SolveLine> = {},
): SolveLine => ({
  kind: "answer",
  code: CODE,
  figureSha: { "0": shas[0], "1": shas[1] },
  contentSha256: sha256Of(CONTENT),
  solvedAnswer: "③",
  publisherAnswer: "③",
  match: true,
  why: "",
  by: "opus",
  at: "2026-12-17T01:00:00Z",
  ...over,
});

interface Files {
  draw: VerdictLine[];
  review: VerdictLine[];
  solve: SolveLine[];
}

function stage(files: Files, f0: string) {
  return planStage({
    batch,
    draw: lastVerdicts(files.draw),
    review: lastVerdicts(files.review),
    solve: files.solve,
    gates: new Map([
      [keyOf(CODE, 0), gateOf(0, f0)],
      [keyOf(CODE, 1), gateOf(1, SHA1)],
    ]),
    files: new Map([
      [keyOf(CODE, 0), fileOf(f0)],
      [keyOf(CODE, 1), fileOf(SHA1)],
    ]),
  });
}

const outcome: FigureOutcome = {
  code: CODE,
  n: 0,
  kind: "joinOnly",
  oldSha: OLD0,
  newSha: NEW0,
};

/** 다시 굽기 전 · 뒤(이어 붙임 없이) · 뒤(이어 붙임) 세 장면의 세울 그림과 풀이 상태 */
function scenes(before: Files) {
  const plan = planRelinks([outcome], before, "2026-12-18T09:00:00Z");
  const after: Files = {
    draw: [...before.draw, ...plan.draw],
    review: [...before.review, ...plan.review],
    solve: [...before.solve, ...plan.solve],
  };
  const view = (f0: string) => ({
    contentSha256: sha256Of(CONTENT),
    figureSha: { "0": f0, "1": SHA1 },
  });
  return {
    plan,
    after,
    staged: {
      before: stage(before, OLD0),
      unlinked: stage(before, NEW0),
      after: stage(after, NEW0),
    },
    solve: {
      before: resolveSolve(before.solve, CODE, view(OLD0)).status,
      after: resolveSolve(after.solve, CODE, view(NEW0)).status,
    },
  };
}

const keys = (list: Array<{ code: string; n: number }>) =>
  list.map((e) => keyOf(e.code, e.n)).sort();

describe("이어 붙인 줄 — 싣는 도구의 문을 그대로 지난다", () => {
  it("열려 있던 문항은 새 바이트로 열린다 — 이어 붙이지 않으면 «해시 불일치»로 닫힌다", () => {
    const before: Files = {
      draw: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "codex")],
      review: [verdict(0, OLD0, "opus"), verdict(1, SHA1, "opus")],
      solve: [answer([OLD0, SHA1])],
    };
    const s = scenes(before);
    expect(keys(s.staged.before)).toEqual([keyOf(CODE, 0), keyOf(CODE, 1)]);
    expect(s.staged.unlinked).toEqual([]);
    expect(keys(s.staged.after)).toEqual(keys(s.staged.before));
    expect(s.staged.after.find((e) => e.n === 0)!.sha256).toBe(NEW0);
    expect(s.solve).toEqual({ before: "match", after: "match" });
    // 바뀐 그림의 줄만 이어 붙는다 — f1 은 그대로
    expect(s.plan.draw.map((l) => l.n)).toEqual([0]);
    expect(s.plan.review.map((l) => l.n)).toEqual([0]);
  });

  it("이어 붙인 줄 — 원래 손 · 판정 · 까닭 그대로, 출처는 relink 에(옛 줄은 지우지 않는다)", () => {
    const before: Files = {
      draw: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "codex")],
      review: [verdict(0, OLD0, "opus"), verdict(1, SHA1, "opus")],
      solve: [answer([OLD0, SHA1])],
    };
    const s = scenes(before);
    const [d] = s.plan.draw as Array<VerdictLine & { relink: { by: string } }>;
    expect(d).toMatchObject({
      by: "codex",
      verdict: "통과",
      why: "원본과 같다",
      sha256: NEW0,
      relink: { by: REBAKE_HAND, from: OLD0 },
    });
    const [line] = s.plan.solve;
    expect(line).toMatchObject({
      at: "2026-12-17T01:00:00Z",
      by: "opus",
      figureSha: { "0": NEW0, "1": SHA1 },
      relink: { by: REBAKE_HAND, from: { "0": OLD0 } },
    });
    expect(s.after.draw.slice(0, before.draw.length)).toEqual(before.draw);
    expect(s.after.solve.slice(0, before.solve.length)).toEqual(before.solve);
  });

  it("같은 손(그린 쪽 = 검수 쪽)은 이어 붙인 뒤에도 막힌다 — rebake 가 손을 바꾸지 않는다", () => {
    const before: Files = {
      draw: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "codex")],
      review: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "opus")],
      solve: [answer([OLD0, SHA1])],
    };
    const s = scenes(before);
    expect(s.staged.before).toEqual([]);
    expect(s.staged.after).toEqual([]);
  });

  it("푸는 쪽이 그린 쪽과 같은 손이면 이어 붙인 뒤에도 막힌다", () => {
    const before: Files = {
      draw: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "codex")],
      review: [verdict(0, OLD0, "opus"), verdict(1, SHA1, "opus")],
      solve: [answer([OLD0, SHA1], { by: "codex" })],
    };
    const s = scenes(before);
    expect(s.staged.before).toEqual([]);
    expect(s.staged.after).toEqual([]);
  });

  it("다시 푼 풀이(같은 그림을 다른 답으로)는 이어 붙인 뒤에도 redone — 막힘 그대로", () => {
    const before: Files = {
      draw: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "codex")],
      review: [verdict(0, OLD0, "opus"), verdict(1, SHA1, "opus")],
      solve: [
        answer([OLD0, SHA1], { solvedAnswer: "②", match: null }),
        answer([OLD0, SHA1], { at: "2026-12-17T02:00:00Z" }),
      ],
    };
    const s = scenes(before);
    expect(s.solve).toEqual({ before: "redone", after: "redone" });
    expect(s.staged.before).toEqual([]);
    expect(s.staged.after).toEqual([]);
  });

  it("미정 첫 답 + 판정 줄(matchOf)은 이어 붙인 뒤에도 같은 짝으로 읽힌다 — 미정만 있으면 미정 그대로", () => {
    const first = answer([OLD0, SHA1], {
      solvedAnswer: "3",
      match: null,
    });
    const decided: SolveLine = {
      ...first,
      kind: "match",
      matchOf: first.at,
      match: true,
      at: "2026-12-17T03:00:00Z",
    };
    const verdicts = {
      draw: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "codex")],
      review: [verdict(0, OLD0, "opus"), verdict(1, SHA1, "opus")],
    };
    const done = scenes({ ...verdicts, solve: [first, decided] });
    expect(done.solve).toEqual({ before: "match", after: "match" });
    expect(keys(done.staged.after)).toEqual(keys(done.staged.before));
    const pending = scenes({ ...verdicts, solve: [first] });
    expect(pending.solve).toEqual({ before: "pending", after: "pending" });
    expect(pending.staged.after).toEqual([]);
  });

  it("마지막 줄이 이미 다른 바이트에 묶였으면(낡은 판정) 이어 붙이지 않는다", () => {
    const lines = [
      verdict(0, OLD0, "codex"),
      verdict(0, sha256Of("x"), "codex"),
    ];
    expect(relinkVerdict(lines, CODE, 0, OLD0, NEW0, "t")).toBeNull();
    expect(relinkVerdict([], CODE, 0, OLD0, NEW0, "t")).toBeNull();
  });

  it("재풀이 두 손과 그 판정을 새 바이트에도 같은 짝으로 이어 붙인다", () => {
    const first = answer([OLD0, SHA1], { solvedAnswer: "②", match: false });
    const a = answer([OLD0, SHA1], {
      kind: "retry",
      by: "다른 손 하나",
      solvedAnswer: "3",
      match: null,
      at: "2026-12-17T03:00:00Z",
    });
    const b = answer([OLD0, SHA1], {
      kind: "retry",
      by: "다른 손 둘",
      at: "2026-12-17T04:00:00Z",
    });
    const yes: SolveLine = {
      ...a,
      kind: "match",
      matchOf: a.at,
      match: true,
      why: "③과 3은 같은 보기",
      at: "2026-12-17T05:00:00Z",
    };
    const s = scenes({
      draw: [verdict(0, OLD0, "codex"), verdict(1, SHA1, "codex")],
      review: [verdict(0, OLD0, "opus"), verdict(1, SHA1, "opus")],
      solve: [first, a, b, yes],
    });
    expect(s.plan.solve.slice(1)).toMatchObject(
      [a, b, yes].map((line) => ({
        ...line,
        figureSha: { "0": NEW0, "1": SHA1 },
      })),
    );
    expect(s.solve).toEqual({ before: "match", after: "match" });
    expect(keys(s.staged.after)).toEqual([keyOf(CODE, 0), keyOf(CODE, 1)]);
  });

  it("joinOnly 가 아닌 그림은 줄을 짓지 않는다", () => {
    const before: Files = {
      draw: [verdict(0, OLD0, "codex")],
      review: [verdict(0, OLD0, "opus")],
      solve: [answer([OLD0, SHA1])],
    };
    const plan = planRelinks(
      [{ ...outcome, kind: "other" }],
      before,
      "2026-12-18T09:00:00Z",
    );
    expect(plan).toEqual({ draw: [], review: [], solve: [] });
  });
});

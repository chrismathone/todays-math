import { describe, expect, it } from "vitest";
import type { StepKind } from "@/lib/stepwise/generate";
import {
  ROUND_ROLES,
  buildRoundItem,
  conceptStatus,
  masteredKinds,
  recordTags,
  weakKinds,
  type QuestionRecord,
} from "@/lib/stepwise/round";

const rec = (p: Partial<QuestionRecord>): QuestionRecord => ({
  round: 0,
  itemIndex: 0,
  role: "full",
  kind: "moveConst",
  picks: [],
  answerIndex: 0,
  revealed: false,
  autoFilled: false,
  ...p,
});

describe("round flow", () => {
  it("has eight roles in the agreed order", () => {
    expect(ROUND_ROLES).toEqual([
      "conceptSolution",
      "full",
      "conceptEquality",
      "focused",
      "findError",
      "conceptDistribute",
      "answer",
      "recheck",
    ]);
  });

  it("builds the matching item type for each role", () => {
    const types = ROUND_ROLES.map((_, i) => buildRoundItem(0, i, 99, []).type);
    expect(types).toEqual([
      "concept",
      "guided",
      "concept",
      "guided",
      "findError",
      "concept",
      "answer",
      "why",
    ]);
  });

  it("first full item asks every step", () => {
    const item = buildRoundItem(0, 1, 5, []);
    if (item.type !== "guided") throw new Error("type");
    expect(item.steps.every((s) => !s.autoFilled)).toBe(true);
  });

  it("counts only first-try correct, non-auto-filled, non-revealed steps as mastered — three in a row", () => {
    const records = [
      rec({ kind: "moveConst", picks: [0], answerIndex: 0 }),
      rec({ kind: "moveConst", picks: [1], answerIndex: 1, itemIndex: 1 }),
      rec({ kind: "moveConst", picks: [3], answerIndex: 3, itemIndex: 2 }),
      rec({ kind: "divide", picks: [0], answerIndex: 0 }),
      rec({ kind: "divide", picks: [2], answerIndex: 2, itemIndex: 1 }),
      rec({ kind: "divide", picks: [1, 0], answerIndex: 0 }),
      rec({ kind: "distribute", picks: [], revealed: true }),
      rec({ kind: "combine", picks: [2], answerIndex: 2, autoFilled: true }),
    ];
    expect([...masteredKinds(records)]).toEqual(["moveConst"]);
    expect([...weakKinds(records)].sort()).toEqual(["distribute", "divide"]);
  });

  it("a later first-try success clears an earlier weakness", () => {
    const records = [
      rec({ kind: "divide", picks: [1, 0], answerIndex: 0 }),
      rec({ kind: "divide", picks: [3], answerIndex: 3, itemIndex: 1 }),
    ];
    expect(weakKinds(records).has("divide")).toBe(false);
  });

  it("the focused item auto-fills mastered kinds from earlier records", () => {
    const twice = [
      rec({ kind: "divide", picks: [0], answerIndex: 0 }),
      rec({ kind: "divide", picks: [2], answerIndex: 2, itemIndex: 1 }),
    ];
    expect(masteredKinds(twice).has("divide")).toBe(false);
    const records = [
      ...twice,
      rec({ kind: "divide", picks: [1], answerIndex: 1, itemIndex: 2 }),
    ];
    const item = buildRoundItem(0, 3, 7, records);
    if (item.type !== "guided") throw new Error("type");
    for (const s of item.steps)
      if (s.kind === "divide") expect(s.autoFilled).toBe(true);
  });

  it("asks a mastered kind again after a few auto-fills, and drops it when missed", () => {
    const streak = [0, 1, 2].map((i) =>
      rec({ kind: "divide", picks: [1], answerIndex: 1, itemIndex: i }),
    );
    const auto = (i: number) =>
      rec({ kind: "divide", autoFilled: true, itemIndex: 10 + i });
    expect(masteredKinds([...streak, auto(0), auto(1)]).has("divide")).toBe(
      true,
    );
    // 세 번 자동으로 채웠으면 한 번 다시 묻는다
    expect(
      masteredKinds([...streak, auto(0), auto(1), auto(2)]).has("divide"),
    ).toBe(false);
    const missed = rec({
      kind: "divide",
      picks: [0, 1],
      answerIndex: 1,
      itemIndex: 20,
    });
    expect(
      masteredKinds([...streak, auto(0), auto(1), auto(2), missed]).has(
        "divide",
      ),
    ).toBe(false);
    const again = rec({
      kind: "divide",
      picks: [1],
      answerIndex: 1,
      itemIndex: 20,
    });
    expect(
      masteredKinds([...streak, auto(0), auto(1), auto(2), again]).has(
        "divide",
      ),
    ).toBe(true);
  });

  it("fills with nothing to choose do not count toward re-asking a mastered kind", () => {
    const streak = [0, 1, 2].map((i) =>
      rec({ kind: "distribute", picks: [1], answerIndex: 1, itemIndex: i }),
    );
    const forced = (i: number) =>
      rec({
        kind: "distribute",
        autoFilled: true,
        forced: true,
        itemIndex: 10 + i,
      });
    expect(
      masteredKinds([
        ...streak,
        forced(0),
        forced(1),
        forced(2),
        forced(3),
      ]).has("distribute"),
    ).toBe(true);
  });

  it("a right bracket reason does not clear a missed bracket line", () => {
    const missedLine = rec({
      kind: "distribute",
      form: "step",
      picks: [0, 1],
      answerIndex: 1,
    });
    const rightReason = rec({
      kind: "distribute",
      form: "reason",
      picks: [2],
      answerIndex: 2,
      itemIndex: 1,
    });
    expect(weakKinds([missedLine, rightReason]).has("distribute")).toBe(true);
    const rightLine = rec({
      kind: "distribute",
      form: "step",
      picks: [3],
      answerIndex: 3,
      itemIndex: 2,
    });
    expect(
      weakKinds([missedLine, rightReason, rightLine]).has("distribute"),
    ).toBe(false);
  });

  it("recheck asks the weak kind when there is one, otherwise a why item", () => {
    const weak = [
      rec({ kind: "moveX", picks: [1, 2], answerIndex: 2, role: "focused" }),
    ];
    const item = buildRoundItem(0, 7, 11, weak);
    if (item.type !== "guided") throw new Error("expected guided");
    expect(item.steps.filter((s) => !s.autoFilled).map((s) => s.kind)).toEqual([
      "moveX",
    ]);
    expect(buildRoundItem(0, 7, 11, []).type).toBe("why");
  });

  it("a concept is confirmed only by first-try success on a ground form and an applying form", () => {
    const ground = rec({
      role: "conceptSolution",
      kind: undefined,
      form: "substitute",
      concept: "solution",
      picks: [2],
      answerIndex: 2,
    });
    const apply = rec({
      role: "answer",
      kind: undefined,
      form: "answer",
      concept: "solution",
      picks: [1],
      answerIndex: 1,
    });
    const applyLate = { ...apply, picks: [0, 1] };
    const groundMissed = { ...ground, picks: [0, 2] };
    // 한 꼴은 최근 두 번을 연달아 처음에 맞혀야 «확인»
    expect(conceptStatus([ground]).solution).toEqual({
      ground: false,
      apply: false,
    });
    expect(conceptStatus([ground, ground, apply, applyLate]).solution).toEqual({
      ground: true,
      apply: false,
    });
    expect(conceptStatus([ground, ground, apply, apply]).solution).toEqual({
      ground: true,
      apply: true,
    });
    // 확인 뒤에 틀리면 내려간다
    expect(
      conceptStatus([ground, ground, apply, apply, groundMissed]).solution,
    ).toEqual({ ground: false, apply: true });
    // 한쪽만 확인했으면 다시 확인은 다른 꼴로
    expect(buildRoundItem(0, 7, 11, [ground, ground]).type).toBe("answer");
  });

  it("tags the bracket reason step apart — it is neither ground nor apply evidence", () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const g = buildRoundItem(0, 1, seed, []);
      if (g.type !== "guided") throw new Error("type");
      g.steps.forEach((st, i) =>
        expect(recordTags(g, st.kind, i).form).toBe(
          st.ask === "why" ? "reason" : "step",
        ),
      );
    }
  });

  it("tags records with form and concept", () => {
    const g = buildRoundItem(0, 1, 5, []);
    expect(recordTags(g, "moveConst")).toEqual({
      form: "step",
      concept: "equality",
    });
    expect(recordTags(g, "combine")).toEqual({
      form: "step",
      concept: undefined,
    });
    expect(recordTags(buildRoundItem(0, 0, 5, []))).toEqual({
      form: "substitute",
      concept: "solution",
    });
  });

  /** 한 학생을 여러 바퀴 돌린다 — pick 이 첫 선택을 정한다(맞으면 그것으로 끝, 틀리면 정답을 다시 고른다). */
  function simulate(
    seed: number,
    rounds: number,
    pick: (n: number, answer: number) => number,
  ) {
    const records: QuestionRecord[] = [];
    const confirmedAfter: number[] = [];
    for (let round = 0; round < rounds; round++) {
      for (let index = 0; index < ROUND_ROLES.length; index++) {
        const item = buildRoundItem(round, index, seed, records);
        const role = ROUND_ROLES[index]!;
        const qs =
          item.type === "guided"
            ? item.steps.map((st) => ({
                n: st.choices.length,
                a: st.answerIndex,
                kind: st.kind,
                auto: st.autoFilled,
              }))
            : [
                {
                  n:
                    item.type === "findError"
                      ? item.lines.length
                      : (item as { choices: unknown[] }).choices.length,
                  a: (item as { answerIndex: number }).answerIndex,
                  kind: (item as { kind?: StepKind }).kind,
                  auto: false,
                },
              ];
        qs.forEach((q, i) => {
          const tags = recordTags(
            item,
            q.kind,
            item.type === "guided" ? i : undefined,
          );
          const first = q.auto ? undefined : pick(q.n, q.a);
          records.push(
            rec({
              round,
              itemIndex: index,
              role,
              kind: q.kind,
              ...tags,
              stepIndex: i,
              picks:
                first === undefined
                  ? []
                  : first === q.a
                    ? [first]
                    : [first, q.a],
              answerIndex: q.a,
              autoFilled: q.auto,
            }),
          );
        });
      }
      const st = conceptStatus(records);
      confirmedAfter.push(
        Object.values(st).filter((x) => x.ground && x.apply).length,
      );
    }
    return { records, confirmedAfter, mastered: masteredKinds(records) };
  }

  it("a guessing student rarely gets concepts confirmed or steps skipped (검토 2026-11-26)", () => {
    let x = 12345;
    const rnd = () => (x = (x * 1103515245 + 12345) >>> 0) / 4294967296;
    const T = 200;
    let all3 = 0;
    let mastered = 0;
    for (let seed = 1; seed <= T; seed++) {
      const r = simulate(seed, 6, (n) => Math.floor(rnd() * n));
      if (r.confirmedAfter[5] === 3) all3++;
      mastered += r.mastered.size;
    }
    // 고치기 전: 여섯 바퀴 뒤 셋 다 확인 43% · 익힌 종류 평균 1.17
    expect(all3 / T).toBeLessThan(0.05);
    expect(mastered / T).toBeLessThan(0.3);
  });

  it("a student who picks by the most-shared words (no math) rarely gets steps skipped (검토 2026-11-27)", () => {
    // 단서를 쓰는 학생 — 보기 글을 볼 수 없는 이 시뮬레이션에서는 «정답과 겹침이 큰 쪽»을 흉내 낸다:
    // 보기 수와 상관없이 3분의 1 확률로 정답을, 아니면 나머지에서 고른다(누출 시험의 문턱 0.375 근처).
    let x = 777;
    const rnd = () => (x = (x * 1103515245 + 12345) >>> 0) / 4294967296;
    const T = 200;
    let mastered = 0;
    for (let seed = 1; seed <= T; seed++) {
      const r = simulate(seed, 6, (n, a) =>
        rnd() < 0.375 ? a : (a + 1 + Math.floor(rnd() * (n - 1))) % n,
      );
      mastered += r.mastered.size;
    }
    expect(mastered / T).toBeLessThan(0.6);
  });

  it("a student who answers every first pick right gets all three concepts confirmed within four rounds", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = simulate(seed, 4, (_, a) => a);
      expect(r.confirmedAfter[3]).toBe(3);
    }
  });

  it("is deterministic and new rounds give new problems", () => {
    const a = JSON.stringify(buildRoundItem(1, 1, 3, []));
    expect(JSON.stringify(buildRoundItem(1, 1, 3, []))).toBe(a);
    expect(JSON.stringify(buildRoundItem(2, 1, 3, []))).not.toBe(a);
  });
});

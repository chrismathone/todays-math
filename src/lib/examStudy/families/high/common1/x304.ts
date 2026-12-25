/**
 * HC10304 조 나누기 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `counting/k04a · k04b · k04c.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고,
 * 새 구조는 `x304extra.ts`에 둔다. HC10303과 같은 기준을 따른다.
 * - 차시 전체 «같은 수» 열쇠(`More.same`): 묶음의 크기를 열쇠로 쓴다. 이름 없는 묶음으로 나누기만 하는 셈은
 *   `split:`, 이름 있는 곳(방 · 사람)에 배정하는 셈은 `named:`으로 묶어 다른 유형이라도 같은 나누기면 고르지 않는다.
 * - 유형 안의 열쇠(`twin`): 답에 쓰이는 값만. 두 무리의 이름만 바꾼 것(남자와 여자)과 대진표의 두 쪽을 바꾼 것을
 *   같게 본다.
 * - 판단이 같은 묶음(유형)은 늘린 것 다섯까지. 조건이 좁은 유형은 남은 조건만큼만 늘리고, 남은 조건이 너무 쉬운
 *   유형(cars-with-one-driver-each — 남은 것이 학생 넷뿐)은 늘리지 않는다.
 * - 객관식의 정답 자리(`at`)는 다섯 자리를 모두 후보로 내고, 고르는 단계가 덜 쓰인 자리를 고른다.
 */
import { remark, reline, seat } from "../more";
import { more, type HighExpansion, type Wrong } from "../spec";
import { need } from "./counting/check";
import { k04a } from "./counting/k04a";
import { k04b } from "./counting/k04b";
import { k04c } from "./counting/k04c";
import { C, cT, fact, pT } from "./counting/kit";
import {
  cWays,
  many,
  prodC,
  prodCT,
  repeatDiv,
  sizePatterns,
  sizeT,
  type Part,
} from "./counting/k04kit";
import { grid, span, spread } from "./grid";
import { firm, firmSpecs } from "./steady";
import { x304Extra } from "./x304extra";
import { x304Fill } from "./x304fill";
import { x304Fill2 } from "./x304fill2";
import { reviewed304 } from "./x304reviewed";

/**
 * 학생 k명에게 받을 개수 p(큰 것부터)를 정하는 경우의 수. 같은 개수를 받는 학생이 적은 개수부터 그 개수를 받을
 * 학생을 고른다(마지막 개수는 남은 학생으로 정해진다). 같은 것이 있는 순열의 식은 쓰지 않는다(검토 76).
 */
const assignCounts = (p: readonly number[], k: number) => {
  const vals = [...new Set(p)]
    .map((x) => ({ x, r: p.filter((y) => y === x).length }))
    .sort((u, v) => u.r - v.r || v.x - u.x);
  let left = k;
  const says = vals.slice(0, -1).map(({ x, r }) => {
    const c = C(left, r);
    const t =
      r === 1
        ? `$${x}$개를 받을 학생을 고르는 $${left}$가지`
        : `$${x}$개를 받을 학생 $${r}$명을 고르는 $${cT(left, r)}=${c}$가지`;
    left -= r;
    return { t, c };
  });
  const w = says.reduce((a, s) => a * s.c, 1);
  need(
    w === fact(k) / repeatDiv(p),
    "개수를 학생에게 정하는 경우의 수가 다릅니다.",
  );
  const text = !says.length
    ? "받는 개수가 모두 같아 개수를 정하는 $1$가지"
    : says.length === 1
      ? says[0].t
      : `${says.map((s) => s.t).join(", ")}를 곱한 $${says.map((s) => s.c).join("\\times ")}=${w}$가지`;
  return { text, w };
};

/** 객관식: 조건마다 정답 자리 다섯을 모두 후보로 낸다. 처음 자리는 조건의 해시로 돌린다. */
const withAt = <T extends readonly unknown[]>(
  list: readonly T[],
  salt: string,
) =>
  spread(list, salt).flatMap((args) => {
    const s = seat(args);
    return [0, 1, 2, 3, 4].map(
      (i) => [...args, ((s + i) % 5) + 1] as [...T, number],
    );
  });
/** 묶음의 크기(큰 것부터) */
const sizes = (...xs: number[]) => [...xs].sort((a, b) => b - a).join(",");
/** 대진표의 쪽: 팀이 적은 쪽부터 */
const PARTS: readonly Part[] = ["1", "2", "3", "4", "4u"];
const SIZE: Record<Part, number> = { "1": 1, "2": 2, "3": 3, "4": 4, "4u": 4 };
/** 두 쪽(왼쪽이 크거나 같다)의 짝. 팀 수 lo~hi */
const sides = (lo: number, hi: number) =>
  grid(PARTS, PARTS).filter(
    ([l, r]) =>
      PARTS.indexOf(l) >= PARTS.indexOf(r) &&
      SIZE[l] + SIZE[r] >= lo &&
      SIZE[l] + SIZE[r] <= hi,
  ) as [Part, Part][];

export const x304: HighExpansion = reviewed304({
  lesson: "HC10304",
  // 발문의 수 하나를 1 늘려도 답이 같은 조건은 고르지 않는다(`steady.ts`).
  more: firm([...k04a, ...k04b, ...k04c], {
    /* ── 기본 ── */
    "books-into-unequal-bundles": more<
      [number, number, number, boolean, number]
    >({
      domain:
        "세 묶음 2~4권 · 3~6권 · 4~8권(모두 다름, 합 12 이하), 나누기만 / 세 사람에게 줌",
      when: "세 묶음의 크기가 모두 다르다. 나누기만 한 것과 나누어 준 것은 묶음의 크기가 같으면 같은 문항으로 본다(검토 2 ~ 4 — 나누어 준 값은 나눈 값에 3!을 곱했을 뿐이다). 그러면 공개한 판의 검산 한도(12권) 안에 남는 크기는 (2, 3, 7)과 (2, 4, 6)뿐이고, 공개한 판이 «나누기만»을 셋 써서 갈래 절반을 지키면 하나만 늘린다.",
      branch: "나누기만 함 / 나누어 줌",
      load: "책 12권 이하",
      each: () =>
        withAt(
          grid(span(2, 4), span(3, 6), span(4, 8), [false, true]).filter(
            ([a, b, c]) => a < b && b < c && a + b + c <= 12,
          ),
          "books-into-unequal-bundles",
        ) as [number, number, number, boolean, number][],
      twin: (a, b, c) => `${a},${b},${c}`,
      same: (a, b, c, give) => [
        `bundle:${sizes(a, b, c)}`,
        `${give ? "named" : "split"}:${sizes(a, b, c)}`,
      ],
      count: 1,
    }),
    "students-into-teams-some-equal": more<[number, number, number]>({
      domain: "인원이 같은 두 조 2~4명, 다른 한 조 2~6명(합 10 이하)",
      when: "세 조 가운데 꼭 두 조의 인원이 같다.",
      branch: "인원이 같은 두 조가 더 작음 / 더 큼",
      load: "학생 10명 이하",
      each: () =>
        withAt(
          grid(span(2, 4), span(2, 6)).filter(
            ([s, t]) => s !== t && 2 * s + t <= 10,
          ),
          "students-into-teams-some-equal",
        ) as [number, number, number][],
      twin: (s, t) => `${s},${t}`,
      same: (s, t) => [`split:${sizes(s, s, t)}`],
      count: 0,
    }),
    "rooms-for-equal-groups": more<[number, number, number]>({
      domain: "방 2~6개, 방마다 2~6명(학생 12명 이하)",
      when: "방과 방마다의 인원이 둘 이상이다.",
      branch: "방 두 개 / 세 개 이상",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 6))
            .filter(([m, k]) => m * k <= 12)
            .map(([m, k]) => [m * k, m, k] as [number, number, number]),
          "rooms-for-equal-groups",
        ),
      twin: (n, m, k) => `${m},${k}`,
      same: (n, m, k) => [
        `named:${sizes(...Array.from({ length: k }, () => m))}`,
      ],
      count: 3,
    }),
    "bracket-count-basic": more<[Part, Part]>({
      domain:
        "결승에서 맞붙는 두 쪽이 1 · 2 · 3 · 4팀(부전승 자리가 둘인 넷 포함), 팀 4~8개",
      when: "공개한 판에 없는 대진표의 모양. 결승의 두 쪽(1 · 2 · 3 · 4팀, 부전승 자리가 둘인 넷)으로 짓는 모양을 공개한 판이 이미 다 써서 늘리지 않는다(모양을 더하려면 공용 `k04kit.ts`의 그림이 필요하다).",
      branch: "두 쪽의 모양이 같음 / 다름",
      load: "팀 8개 이하",
      each: () => spread(sides(4, 8), "bracket-count-basic"),
      twin: (l, r) => `${l},${r}`,
      same: (l, r) => [`bracket:${l},${r}`],
      count: 0,
    }),
    "equal-teams-why-divide": more<[number, number, number]>({
      domain: "조 2~6개, 조마다 2~6명(학생 12명 이하)",
      when: "조와 조마다의 인원이 둘 이상이다.",
      branch: "조 두 개 / 세 개 이상",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 6))
            .filter(([m, k]) => m * k <= 12)
            .map(([m, k]) => [m * k, m, k] as [number, number, number]),
          "equal-teams-why-divide",
        ),
      twin: (n, m, k) => `${m},${k}`,
      same: (n, m, k) => [
        `split:${sizes(...Array.from({ length: k }, () => m))}`,
      ],
      count: 5,
    }),
    "rooms-of-different-sizes": more<[number, number]>({
      domain: "혼자 다른 방 2~8인실, 같은 두 방 2~5인실(학생 12명 이하)",
      when: "혼자 다른 방의 인원이 두 방과 다르다.",
      branch: "혼자 다른 방이 더 큼 / 더 작음",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(2, 8), span(2, 5)).filter(
            ([a, b]) => a !== b && a + 2 * b <= 12,
          ),
          "rooms-of-different-sizes",
        ),
      twin: (a, b) => `${a},${b}`,
      same: (a, b) => [`roomab:${a},${b}`],
      count: 3,
    }),
    /* ── 응용 ── */
    "two-friends-same-or-apart": more<
      [number, number, number, boolean, number]
    >({
      domain: "조 2~6개, 조마다 2~6명(학생 12명 이하), 같은 조 / 다른 조",
      when: "조와 조마다의 인원이 둘 이상이다.",
      branch: "같은 조 / 서로 다른 조",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(2, 6), span(2, 6), [false, true])
            .filter(([m, k]) => m * k <= 12)
            .map(
              ([m, k, apart]) =>
                [m * k, m, k, apart] as [number, number, number, boolean],
            ),
          "two-friends-same-or-apart",
        ) as [number, number, number, boolean, number][],
      twin: (n, m, k, apart) => `${m},${k},${apart}`,
      // 조가 둘일 때 두 학생이 서로 다른 조에 드는 것은 반장 둘이 서로 다른 조에 드는 것과 같은 셈이다(검토 45 — 공개 [8,4,2]).
      same: (n, m, k, apart) => [
        `friends:${m},${k},${apart}`,
        ...(apart && k === 2 ? [`lead:${m},2`] : []),
      ],
      count: 5,
    }),
    "hand-out-with-two-equal-shares": more<[number, number, number]>({
      domain: "혼자 다른 사람 1~6개, 같은 두 사람 2~4개(공 10개 이하)",
      when: "혼자 다른 사람의 개수가 두 사람과 다르다.",
      branch: "혼자 다른 사람이 적게 / 많이 받음",
      load: "공 10개 이하",
      each: () =>
        withAt(
          grid(span(1, 6), span(2, 4)).filter(
            ([a, b]) => a !== b && a + 2 * b <= 10,
          ),
          "hand-out-with-two-equal-shares",
        ) as [number, number, number][],
      twin: (a, b) => `${a},${b}`,
      same: (a, b) => [`named3:${sizes(a, b, b)}`],
      count: 3,
      // 검토 41: 오답 설명의 큰 수(두 묶음을 고르는 곱 · 두 단계의 합)가 어디서 왔는지 식으로 적는다.
      patch: (item, a, b) => {
        const n = a + 2 * b;
        const first = C(n, a);
        const two = C(2 * b, b);
        const ft = `$${first * two}\\`;
        return {
          ...item,
          wrong: (item.wrong ?? []).map((w): Wrong => [
            w[0],
            w[1]
              .split(`${ft}div`)
              .join(`$${first}\\times ${two}\\div`)
              .split(`${ft}times`)
              .join(`$${first}\\times ${two}\\times`)
              .replace(
                `더한 $${first + two / 2}$에`,
                `더한 $${first}+${two / 2}=${first + two / 2}$에`,
              ),
          ]),
        };
      },
    }),
    "leaders-in-separate-groups": more<[number, number, number]>({
      domain: "조 2~6개, 조마다 2~6명(학생 12명 이하) · 반장은 조의 수만큼",
      when: "조마다 반장 말고 한 명 이상이 든다.",
      branch: "반장 한 명에 한 명씩 / 여러 명씩",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 6))
            .filter(([m, k]) => m * k <= 12)
            .map(([m, k]) => [m * k, m, k] as [number, number, number]),
          "leaders-in-separate-groups",
        ),
      twin: (n, m, k) => `${m},${k}`,
      // `lead:` — 반장 대신 이름 붙인 학생이 서로 다른 조에 드는 유형(two-friends-same-or-apart · three-friends-equal-groups)과 같은 셈.
      same: (n, m, k) => [
        `named:${sizes(...Array.from({ length: k }, () => m - 1))}`,
        `lead:${m},${k}`,
      ],
      count: 0,
    }),
    "choose-then-split-two-teams": more<[number, number]>({
      domain: "선수 5~12명, 한 팀 2~5명",
      when: "뽑지 않는 선수가 있다.",
      branch: "두 명씩 / 세 명 이상씩",
      load: "선수 12명 이하",
      each: () =>
        spread(
          grid(span(5, 12), span(2, 5)).filter(([n, k]) => n > 2 * k),
          "choose-then-split-two-teams",
        ),
      twin: (n, k) => `${n},${k}`,
      same: (n, k) => [`chsplit:${n},${k}`],
      count: 5,
    }),
    "cars-with-one-driver-each": more<[number, number, number]>({
      domain: "차 2~3대(학생 10명 이하)",
      when: "공개한 판이 차 두 대 · 세 대를 거의 다 썼다. 남은 것은 학생 넷뿐(답 4)이라 늘리지 않는다.",
      branch: "차 두 대 / 세 대",
      load: "학생 10명 이하",
      each: () =>
        spread(
          grid([2, 3], span(2, 5))
            .filter(([k, m]) => k * m <= 10)
            .map(([k, m]) => [k * m, k, m] as [number, number, number]),
          "cars-with-one-driver-each",
        ),
      twin: (n, k, m) => `${k},${m}`,
      same: (n, k, m) => [`cars:${k},${m}`],
      count: 0,
    }),
    "two-unequal-groups-apart": more<[number, number]>({
      domain: "두 조 3~5명 · 4~9명(학생 12명 이하)",
      when: "두 조의 인원이 다르다.",
      branch: "두 조의 인원 차가 1 / 2 이상",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(3, 5), span(4, 9)).filter(([a, b]) => a < b && a + b <= 12),
          "two-unequal-groups-apart",
        ),
      twin: (a, b) => `${a},${b}`,
      same: (a, b) => [`apart2:${a},${b}`],
      count: 1,
    }),
    /* ── 심화하 ── */
    "groups-and-captains": more<[number, number, number, number]>({
      domain: "조 3~6개, 조마다 2~4명(학생 12명 이하)",
      when: "조장이 없는 조가 하나 이상이다.",
      branch: "조장이 없는 조가 하나 / 둘 이상",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(2, 4), span(3, 6))
            .filter(([m, k]) => m * k <= 12)
            .map(([m, k]) => [m * k, m, k] as [number, number, number]),
          "groups-and-captains",
        ) as [number, number, number, number][],
      twin: (n, m, k) => `${m},${k}`,
      same: (n, m, k) => [`captain:${m},${k}`],
      count: 1,
    }),
    "events-for-players-apart": more<[number, number, number, number]>({
      domain: "종목 3~6개, 종목마다 2~4명(선수 12명 이하)",
      when: "종목이 셋 이상이다.",
      branch: "종목마다 두 명 / 셋 이상",
      load: "선수 12명 이하",
      each: () =>
        withAt(
          grid(span(2, 4), span(3, 6))
            .filter(([m, k]) => m * k <= 12)
            .map(([m, k]) => [m * k, m, k] as [number, number, number]),
          "events-for-players-apart",
        ) as [number, number, number, number][],
      twin: (n, m, k) => `${m},${k}`,
      same: (n, m, k) => [`events:${m},${k}`],
      // 마지막 공개 묶음(2026-12-25)에서 뺐다: 공개한 유형(k04b)이 main 에서 재검토로 다른 문제(«A와 B는 따로, D와 E는
      // 함께»)로 바뀌어(640494195 등), 검토를 지난 늘린 문항(«A와 B, B와 C가 따로» [12,3,4,5])을 더는 만들 수 없다.
      // 글은 고치지 않았다 — high-common1-x1-final-20261225.md.
      count: 0,
    }),
    "mixed-doubles-from-two-groups": more<[number, number]>({
      domain: "남자 3~7명, 여자 3~7명(합 10 이하, 서로 다름)",
      when: "남녀의 인원이 다르다. 두 명뿐인 쪽은 뽑는 조건이 쓰이지 않아 뺀다. 남는 짝이 (3, 7) 하나뿐이고 공개한 판이 «남자 선수가 더 많음»을 넷 써서, 합쳐 한 갈래가 절반을 넘는다. 늘리지 않는다.",
      branch: "남자 선수가 더 많음 / 여자 선수가 더 많음",
      load: "선수 10명 이하",
      each: () =>
        spread(
          grid(span(3, 7), span(3, 7)).filter(
            ([a, b]) => a !== b && a + b <= 10,
          ),
          "mixed-doubles-from-two-groups",
        ),
      twin: (a, b) => [a, b].sort().join(","),
      same: (a, b) => [`mixdbl:${[a, b].sort().join(",")}`],
      count: 0,
    }),
    "identical-boxes-three-nonempty": more<[number, number]>({
      domain: "공 5~9개, 상자마다 한 개 이상 / 두 개 이상",
      when: "나누는 모양이 둘 이상이다. 늘리지 않는다(검토 75): 공개한 판의 검산 한도(9개) 안에서 «두 개 이상씩»은 공 7개 하나가 남는데 나누는 모양이 (3, 2, 2) 하나뿐이고 공개한 «학생 7명을 2명, 2명, 3명의 세 조로»와 같은 셈이다. «빈 상자 없이»는 공개한 판이 셋을 써서 더하면 갈래 절반을 넘는다.",
      branch: "빈 상자 없이 / 두 개 이상씩",
      load: "공 9개 이하(검산이 늘어놓는 한도)",
      each: () =>
        spread(
          grid(span(5, 9), [1, 2]).filter(([n, min]) => min === 1 || n >= 7),
          "identical-boxes-three-nonempty",
        ),
      twin: (n, min) => `${n},${min}`,
      same: (n, min) => [
        `ibox3:${n},${min}`,
        ...(sizePatterns(n, 3, min).length === 1
          ? [`split:${sizes(...sizePatterns(n, 3, min)[0])}`]
          : []),
      ],
      count: 0,
    }),
    "hand-out-so-everyone-gets": more<[number, number]>({
      domain: "사탕 3~7개, 학생 2~4명",
      when: "사탕이 학생보다 많다.",
      branch: "학생 두 명 / 세 명 이상",
      load: "사탕 7개 이하(검산이 늘어놓는 한도)",
      each: () =>
        spread(
          grid(span(3, 7), span(2, 4)).filter(([n, k]) => n > k),
          "hand-out-so-everyone-gets",
        ),
      twin: (n, k) => `${n},${k}`,
      same: (n, k) => [`onto:${n},${k}`],
      count: 3,
      // 검토 76: 첫 채점 줄의 다른 풀이가 개수를 학생에게 정하는 수를 같은 것이 있는 순열의 식($3!\div 2!$)으로 적었다.
      // 그 개수를 받을 학생을 고르는 것으로 쓴다(학생 두 명이면 다른 풀이가 사탕마다 학생을 고르는 것이라 그대로).
      patch: (item, n, k) => {
        if (k === 2) return item;
        const pats = sizePatterns(n, k, 1);
        const parts = pats.map((p) => {
          const { text } = assignCounts(p, k);
          return `받는 개수가 ${sizeT(p)}일 때 ${text}마다 학생 차례로 사탕을 고르는 $${prodCT(p)}=${prodC(p)}$가지`;
        });
        return remark(
          item,
          1,
          2,
          `학생마다 받을 사탕의 개수를 먼저 정하는 방법이면, ${parts.join(", ")}이다.`,
        );
      },
    }),
    "pair-together-with-two-equal-groups": more<[number, number]>({
      domain: "혼자 다른 조 3~7명, 같은 두 조 3~5명(학생 13명 이하)",
      when: "혼자 다른 조의 인원이 두 조와 다르고 조마다 세 명 이상이다.",
      branch: "A, B가 혼자 다른 조에 드는 경우가 더 많음 / 적음",
      load: "학생 13명 이하",
      each: () =>
        spread(
          grid(span(3, 7), span(3, 5)).filter(
            ([a, b]) => a !== b && a + 2 * b <= 13,
          ),
          "pair-together-with-two-equal-groups",
        ),
      twin: (a, b) => `${a},${b}`,
      same: (a, b) => [`pairtog:${a},${b}`],
      count: 2,
    }),
    /* ── 심화중 ── */
    "two-groups-at-least-t": more<[number, number, boolean, number]>({
      domain:
        "학생 6~12명, 조마다 2명 이상 ~ 절반 이하, 조로 나누기 / 방에 배정",
      when: "조의 최소 인원이 둘 이상이고 절반보다 작다.",
      branch: "조로 나누기 / 방에 배정",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(6, 12), span(2, 5), [false, true]).filter(
            ([n, t]) => 2 * t < n,
          ),
          "two-groups-at-least-t",
        ) as [number, number, boolean, number][],
      twin: (n, t, rooms) => `${n},${t},${rooms}`,
      same: (n, t, rooms) => [`atleast2:${n},${t},${rooms}`],
      count: 5,
    }),
    "card-pairs-sum-parity": more<[number, boolean, number]>({
      domain: "카드 6~12장(짝수), 합이 짝수 / 홀수인 묶음이 두 개",
      when: "검산의 조건을 지난다.",
      branch: "합이 짝수인 묶음이 두 개 / 합이 홀수인 묶음이 두 개",
      load: "카드 12장 이하",
      each: () =>
        withAt(
          grid([6, 8, 10, 12], [false, true]),
          "card-pairs-sum-parity",
        ) as [number, boolean, number][],
      twin: (n, even) => `${n},${even}`,
      same: (n, even) => [`cardpar:${n},${even}`],
      count: 0,
    }),
    "pair-together-third-apart": more<[number, number, number, boolean]>({
      domain: "조 3~5개, 조마다 3~5명(학생 15명 이하), 한 쌍과 한 명 / 두 쌍",
      when: "조와 조마다의 인원이 셋 이상이다.",
      branch: "한 쌍과 한 명 / 두 쌍",
      load: "학생 15명 이하",
      each: () =>
        spread(
          grid(span(3, 5), span(3, 5), [false, true])
            .filter(([m, k]) => m * k <= 15)
            .map(
              ([m, k, pair]) =>
                [m * k, m, k, pair] as [number, number, number, boolean],
            ),
          "pair-together-third-apart",
        ),
      twin: (n, m, k, pair) => `${m},${k},${pair}`,
      same: (n, m, k, pair) => [`pairthird:${m},${k},${pair}`],
      count: 3,
    }),
    "groups-of-at-least-t": more<[number, number]>({
      domain: "학생 5~11명, 조마다 2~4명 이상",
      when: "인원을 나누는 방법이 둘 이상 일곱 이하이다(검토 95 — 하나뿐이면 경우를 나누지 않는다 · 검토 94 · 96 — 열을 넘으면 늘어놓기만 길다). 나누는 방법이 모두 두 조이면(학생이 최소 인원의 세 배보다 적으면) «두 조로 나누기»(two-groups-at-least-t)와 같은 셈이다(검토 98).",
      branch: "학생이 짝수 / 홀수",
      load: "학생 11명 이하",
      each: () =>
        spread(
          grid(span(5, 11), span(2, 4)).filter(([n, t]) => n >= 2 * t),
          "groups-of-at-least-t",
        ),
      test: (n, t) => {
        const k = sizePatterns(n, 0, t).length;
        return (k < 2 || k > 7) && `인원을 나누는 방법이 ${k}가지`;
      },
      twin: (n, t) => `${n},${t}`,
      same: (n, t) => [
        `atleastk:${n},${t}`,
        ...(n < 3 * t ? [`atleast2:${n},${t},false`] : []),
      ],
      count: 3,
    }),
    "bracket-meet-only-in-final": more<[Part, Part]>({
      domain: "결승에서 맞붙는 두 쪽이 1 · 2 · 3 · 4팀, 팀 4~8개",
      when: "공개한 판에 없는 대진표의 모양. 결승의 두 쪽(1 · 2 · 3 · 4팀, 부전승 자리가 둘인 넷)으로 짓는 모양을 공개한 판이 이미 다 써서 늘리지 않는다(모양을 더하려면 공용 `k04kit.ts`의 그림이 필요하다).",
      branch: "두 쪽의 모양이 같음 / 다름",
      load: "팀 8개 이하",
      each: () => spread(sides(4, 8), "bracket-meet-only-in-final"),
      twin: (l, r) => `${l},${r}`,
      same: (l, r) => [`bmeet:${l},${r}`],
      count: 0,
    }),
    "two-groups-same-makeup": more<[number, number]>({
      domain: "남학생 2a명, 여학생 2b명(a, b는 1~5, 합 14명 이하)",
      when: "남학생과 여학생이 모두 짝수 명이다.",
      branch: "남학생이 더 많음 / 더 적거나 같음",
      load: "학생 14명 이하",
      each: () =>
        spread(
          grid(span(1, 5), span(1, 5)).filter(([a, b]) => a + b <= 7),
          "two-groups-same-makeup",
        ),
      // 남녀를 맞바꾼 것은 같은 문항으로 본다(둘째 검토 96 — 공개 [3,2]와 늘린 [2,3]).
      twin: (a, b) => [a, b].sort((x, y) => x - y).join(","),
      same: (a, b) => [`makeup:${[a, b].sort((x, y) => x - y).join(",")}`],
      count: 3,
      // 검토 112 ~ 116: 두 조의 남학생 수와 여학생 수가 같으면 인원은 저절로 같다. 쓰이지 않는 «인원이 같은»을 뺀다.
      prompt: `남학생 $@$명과 여학생 $@$명을 두 조로 나눌 때, 두 조의 남학생 수가 같고 여학생 수도 같은 경우의 수를 구하고, 그 과정을 서술하시오.`,
      // 검토 112 · 115: 남학생 4명이면 «차례까지 구별해 $4P2\div 2=6$»이 구별해 센 방법의 중간값 $4C2=6$과 같아진다.
      // 그 흔한 오류를 나누기 전의 순열의 수로 적는다.
      patch: (item, a) =>
        a === 2
          ? remark(
              item,
              1,
              3,
              `남학생 한 조를 고를 때 차례까지 구별해 $${pT(4, 2)}=12$가지로 셌다.`,
            )
          : item,
    }),
    /* ── 심화상 ── */
    "three-friends-in-groups": more<[number, number, 0 | 1 | 2, number]>({
      domain:
        "혼자 다른 조 2~6명, 같은 두 조 2~5명(학생 12명 이하), 묻는 것 셋",
      when: "혼자 다른 조의 인원이 두 조와 다르다.",
      branch:
        "모두 다른 조 / 적어도 두 명이 같은 조 / 두 명만 같은 조 — 묻는 것마다 판단이 다르다",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(2, 6), span(2, 5), [0, 1, 2] as (0 | 1 | 2)[]).filter(
            ([a, b]) => a !== b && a + 2 * b <= 12,
          ),
          "three-friends-in-groups",
        ) as [number, number, 0 | 1 | 2, number][],
      twin: (a, b, form) => `${a},${b},${form}`,
      // «모두 다른 조»와 «적어도 두 명이 같은 조»는 같은 인원에서 한쪽이 전체에서 다른 쪽을 뺀 것이라 같은 수로 본다
      // (검토 125 · 127, 130 · 공개 [4,3,0]).
      same: (a, b, form) => [
        `friends3:${a},${b},${form === 2 ? "two" : "some"}`,
      ],
      count: 8,
      // 검토 123: 두 명이 $2$명인 조에 들면 그 조는 두 명으로 채워진다. «${}_{5}\mathrm{C}_{0}=1$»과 «$3\times 1\times …$»를 쓰지 않는다.
      patch: (item, a, b, form) => {
        if (form !== 2 || b !== 2) return item;
        const n = a + 4;
        const c2a = C(n - 3, a - 1);
        const c2b = n - 3;
        return reline(
          item,
          2,
          `두 명이 $2$명인 조에 들면 그 조는 두 명으로 채워지고, 그 두 명으로 다른 $2$명인 조와 구별된다. 나머지 한 명이 $${a}$명인 조에 들면 그 조의 나머지 ${many(a - 1)}명을 남은 $${n - 3}$명 가운데에서 고르는 $${cWays(n - 3, a - 1)}$가지, 다른 $2$명인 조에 들면 그 조의 나머지 한 명을 고르는 $${c2b}$가지이다. 이 경우는 $3\\times (${c2a}+${c2b})=${3 * (c2a + c2b)}$가지이다.`,
        );
      },
    }),
    "bracket-strong-teams-not-paired": more<[Part, Part, boolean, number]>({
      domain: "결승에서 맞붙는 두 쪽이 1 · 2 · 3 · 4팀, 팀 5~8개, 강팀 셋 / 넷",
      when: "공개한 판에 없는 대진표의 모양. 결승의 두 쪽(1 · 2 · 3 · 4팀, 부전승 자리가 둘인 넷)으로 짓는 모양을 공개한 판이 이미 다 써서 늘리지 않는다(모양을 더하려면 공용 `k04kit.ts`의 그림이 필요하다).",
      branch: "두 쪽의 모양이 같음 / 다름 / 네 팀",
      load: "팀 8개 이하",
      each: () =>
        withAt(
          sides(5, 8).flatMap(
            ([l, r]) =>
              [
                [l, r, false],
                [l, r, true],
              ] as [Part, Part, boolean][],
          ),
          "bracket-strong-teams-not-paired",
        ) as [Part, Part, boolean, number][],
      twin: (l, r, four) => `${l},${r},${four}`,
      same: (l, r, four) => [`bstrong:${l},${r},${four}`],
      count: 0,
    }),
    "identical-boxes-two-balls-apart": more<[number, number]>({
      domain: "공 4~7개, 똑같은 상자 3~4개",
      when: "공이 상자보다 두 개 이상 많다(하나 많으면 나누는 모양이 하나뿐이다). 남는 조건이 공개한 판과 같은 수이거나 검산 한도를 넘어 늘리지 않는다.",
      branch: "상자 세 개 / 네 개",
      load: "공 7개 이하(검산이 늘어놓는 한도)",
      each: () =>
        spread(
          grid(span(4, 7), [3, 4]).filter(([n, k]) => n >= k + 2),
          "identical-boxes-two-balls-apart",
        ),
      twin: (n, k) => `${n},${k}`,
      same: (n, k) => [`iboxab:${n},${k}`],
      count: 0,
    }),
    "couples-into-pairs": more<[number, boolean]>({
      domain: "부부 3~5쌍, 어느 부부도 짝이 아님 / 한 쌍만 짝",
      when: "부부가 셋 이상이다.",
      branch: "어느 부부도 짝이 아님 / 한 쌍만 짝",
      load: "부부 5쌍 이하(검산이 늘어놓는 한도)",
      each: () => spread(grid(span(3, 5), [false, true]), "couples-into-pairs"),
      twin: (n, one) => `${n},${one}`,
      same: (n, one) => [`couplepair:${n},${one}`],
      count: 1,
    }),
    "girl-in-every-group": more<[number, number, number, number]>({
      domain:
        "조 2~3개, 조마다 3~6명(학생 12명 이하), 남학생은 한 조 인원 이상 두 조 인원 미만",
      when: "여학생 없는 조가 생길 수 있다.",
      branch: "조 두 개 / 세 개",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(3, 6), [2, 3], span(3, 11)).flatMap(([m, k, b]) => {
            const g = m * k - b;
            return m * k <= 12 && b >= m && b < 2 * m && g >= k
              ? [[b, g, m, k] as [number, number, number, number]]
              : [];
          }),
          "girl-in-every-group",
        ),
      twin: (b, g, m, k) => `${b},${g},${m},${k}`,
      same: (b, g, m, k) => [`girlall:${b},${g},${m},${k}`],
      count: 5,
      // 검토 139 ~ 143: 난이도 근거에 공통수학1이 쓰지 않는 «여사건»을 쓰지 않는다(풀이는 «전체에서 뺀다»고 적는다).
      why: "전체에서 남학생만으로 된 조가 있는 경우를 빼는 판단과, 남학생만으로 된 조가 둘 이상일 수 없음을 확인해 겹치는 경우가 없음을 밝혀야 한다.",
    }),
    "exactly-one-boy-pair": more<[number, number]>({
      domain: "남학생 3~5명, 여학생은 남학생보다 많고 합이 짝수(12명 이하)",
      when: "공개한 판이 조건을 거의 다 썼다.",
      branch: "남학생 세 명 / 네 명 이상",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(3, 5), span(4, 9)).filter(
            ([b, g]) => g > b && (b + g) % 2 === 0 && b + g <= 12,
          ),
          "exactly-one-boy-pair",
        ),
      twin: (b, g) => `${b},${g}`,
      same: (b, g) => [`oneboy:${b},${g}`],
      count: 1,
    }),
  }),
  // 마지막 채우기(`x304fill2.ts`)는 앞 유형을 다 고른 뒤에 고른다 — 앞 문항의 조건과 정답 자리는 그대로다.
  extra: firmSpecs([...x304Extra, ...x304Fill, ...x304Fill2]),
  same: {},
});

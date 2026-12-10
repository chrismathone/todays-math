/**
 * 수학 오락실 Hi-fi — 화면 여덟(목록 · 다섯 게임의 놀이 중 · 틀린 순간 · 한 판 끝)을 폰 · PC 로.
 * 내용(문장 · 수치 · 보기)은 Wire 와 같다 — 옷(K)만 바뀐다.
 */
import {
  el,
  m,
  ex,
  root,
  topBar,
  content,
  bottomNav,
  subHeader,
  keyboard,
  pcRoot,
  pcTabs,
  pcContent,
  pcSubHeader,
  FLOW,
} from "./kit.mjs";

const WHO5 = "김하늘 · 초5 A반";
const WHO7 = "김하늘 · 중1 A반";
const CRUMB5 = "초5 · 약수와 배수";
const CRUMB7 = "중1 · 일차방정식";

/* ── 위 줄에 서는 값 ────────────────────────────────────────────────────── */
export const HUD = {
  A: {
    letter: "A",
    game: "참·거짓 가리기",
    combo: "3문제 연속 정답",
    streak: 3,
    now: "4",
    rest: "/ 10 문장",
    unit: "문장",
    pct: 30,
    total: 10,
    at: 4,
    time: { pct: 62 },
  },
  B: {
    letter: "B",
    game: "초성 빈칸",
    combo: "3문제 연속 정답",
    streak: 3,
    now: "4",
    rest: "/ 10 낱말",
    unit: "낱말",
    pct: 30,
    total: 10,
    at: 4,
    time: { pct: 48 },
  },
  C: {
    letter: "C",
    game: "복습판 뒤집기",
    combo: "",
    streak: 0,
    now: "5",
    rest: "/ 12칸",
    unit: "칸",
    pct: 42,
    total: 12,
    at: 6,
    ghost: { pct: 50, label: "어제의 나 6칸" },
  },
  D: {
    letter: "D",
    game: "연산 산성비",
    combo: "5문제 연속 정답",
    streak: 5,
    lead: "남은 시간 ",
    now: "0:42",
    rest: "",
    clock: true,
    misses: 2,
  },
  E: {
    letter: "E",
    game: "다음 줄 고르기",
    combo: "4줄 연속 정답",
    streak: 4,
    now: "2",
    rest: "/ 3 문제",
    unit: "문제",
    pct: 55,
    total: 3,
    at: 2,
  },
};
/** 틀린 직후 — 연속이 끊기고 시간 띠가 멈춘다 */
const wrongHud = (h) => ({
  ...h,
  combo: "",
  streak: 0,
  time: null,
  wrong: true,
});

export const TILES = [
  ["약수", "line"],
  ["배수", "line"],
  ["약수와 배수의 개수", "line"],
  ["약수와 배수의 관계", "done"],
  ["곱으로 짝지은 약수", "again"],
  ["같은 두 약수의 곱", "todo"],
  ["공약수", "todo"],
  ["최대공약수", "done"],
  ["공약수와 최대공약수의 관계", "todo"],
  ["공배수", "todo"],
  ["최소공배수", "todo"],
  ["공배수와 최소공배수의 관계", "todo"],
];
const TILES_OPEN = TILES.map(([term, state], i) => [
  term,
  i === 5 ? "open" : state,
]);

export const END_A = {
  letter: "A",
  eyebrow: "참·거짓 가리기",
  title: "한 판 끝",
  big: "8 / 10",
  unit: "문장",
  total: 10,
  wrongAt: [4, 7],
  chips: ["최고 연속 5문제", "2분 08초", `내 최고 9 / 10 ${ex()}`],
  listTitle: "틀린 2문장 — 까닭과 함께",
  items: [
    {
      text: "4와 6의 공배수는 12 하나뿐이다.",
      mine: "맞다",
      right: "틀리다",
      why: "12의 배수인 24, 36 등도 공배수이다.",
    },
    {
      text: "12와 18의 공약수는 모두 6의 약수이다.",
      mine: "틀리다",
      right: "맞다",
      why: "공약수 1, 2, 3, 6은 모두 최대공약수 6을 나누어떨어지게 한다.",
    },
  ],
  buttons: ["틀린 것만 다시", "한 판 더"],
  note: "틀린 문장은 «오늘의 기억»에서 다시 써 봐요.",
};

const ox = (mark, word) =>
  el("span", "display:inline-flex; align-items:center; gap:8px", [
    el("span", "font-size:26px; line-height:1", mark),
    el("span", "", word),
  ]);
/**
 * 긴 문장 재기 — ARCADE_STRESS=top1(66자 · 은행 상위 1%) 또는 max(95자 · 가장 긴 문장)를 주면
 * A안의 문장 · 까닭이 실제 은행의 긴 것으로 바뀐다. 넘침을 재는 데만 쓰고 시안에는 싣지 않는다.
 */
const STRESS = {
  top1: [
    "두 자연수의 공배수는 두 수의 최소공배수의 배수와 같으므로, 공배수를 구할 때는 최소공배수의 배수를 차례로 쓰면 된다.",
    "가장 긴 변이 나머지 두 변의 합보다 작아야 한다. 2, 3, 5처럼 합과 같으면 두 원이 밑변 위의 한 점에서 닿을 뿐이어서 삼각형이 생기지 않는다.",
  ],
  max: [
    "직각삼각형의 직각을 낀 두 변을 지름으로 바깥쪽에 그린 두 반원에서, 빗변을 지름으로 삼각형 쪽에 그린 반원 밖에 남는 두 초승달의 넓이의 합은 직각삼각형의 넓이와 같다.",
    "원기둥이나 원뿔의 옆면은 휘어 있어도 자르면 모양과 크기 그대로 펴진다. 구의 겉면은 작게 잘라 낸 조각도 휘어 있어, 펴면 모양이나 크기가 달라진다. 오렌지 껍질 조각을 눌러 펴면 찢어지거나 겹치는 것과 같다.",
  ],
}[process.env.ARCADE_STRESS ?? ""];
const STATEMENT = STRESS?.[0] ?? "4와 6의 공배수는 12 하나뿐이다.";
const WHY = STRESS?.[1] ?? "12의 배수인 24, 36 등도 공배수이다.";

/* ══ 폰 390 × 844 ═══════════════════════════════════════════════════════ */
export const phoneScreens = (K) => {
  const play = (who, crumb, body, o = {}) =>
    root(
      [
        topBar(who),
        content([subHeader(o.back ?? "그만하기", crumb), ...body], {
          nav: o.nav ?? true,
          pad: o.pad,
        }),
        (o.nav ?? true) ? bottomNav() : (o.tail ?? ""),
      ],
      K.pageBg(o.kind ?? "play"),
    );
  const bSentence = () =>
    K.sentence(
      `약수와 배수를 말할 때는 0을 빼고 ${K.cells([
        K.cell("자", "typed"),
        K.cell("연", "typed"),
        K.caret(),
        K.cell("ㅅ", "hint"),
      ])}끼리만 생각한다.`,
    );
  return [
    {
      id: "lobby",
      title: "오락실 목록",
      html: play(WHO5, "초5 · 1학기 · 약수와 배수", K.lobby(), {
        back: "학습 홈",
        kind: "lobby",
      }),
    },
    {
      id: "a-play",
      title: "A 참·거짓 · 놀이 중",
      html: play(
        WHO5,
        CRUMB5,
        K.stage(HUD.A, [
          ...K.head("개념", "공배수와 최소공배수"),
          K.statement(STATEMENT),
          K.hint("답을 누르면 바로 확인해요"),
          K.choices([
            K.choice(1, ox("○", "맞다"), "base", "", { minH: 88 }),
            K.choice(2, ox("×", "틀리다"), "base", "", { minH: 88 }),
          ]),
        ]),
      ),
    },
    {
      id: "b-play",
      title: "B 초성 빈칸 · 놀이 중",
      html: play(
        WHO5,
        CRUMB5,
        K.stage(
          HUD.B,
          [
            ...K.head("개념", "약수와 배수"),
            bSentence(),
            K.hint("초성에 맞는 낱말을 써요"),
          ],
          { pad: "14px 18px 8px" },
        ),
        { nav: false, pad: "12px 12px 0", tail: keyboard() },
      ),
    },
    {
      id: "c-play",
      title: "C 복습판 · 놀이 중",
      html: play(
        WHO5,
        CRUMB5,
        K.stage(
          HUD.C,
          [
            K.tiles(TILES),
            K.note(
              "칸을 누르면 문제가 열려요. 한 줄을 다 뒤집으면 줄 완성이에요.",
            ),
          ],
          { bare: true, board: true },
        ),
      ),
    },
    {
      id: "d-play",
      title: "D 산성비 · 놀이 중",
      html: play(
        WHO5,
        CRUMB5,
        K.stage(
          HUD.D,
          [
            K.sky(
              [
                K.drop("9 × 6", 34, 38),
                K.drop("56 ÷ 7", 228, 92),
                K.drop("12와 18의 최대공약수", 22, 164),
                K.drop("4와 6의 최소공배수", 150, 250, "target"),
              ],
              2,
            ),
            K.hint("가장 아래 방울의 답을 골라요", "accent", ""),
            K.choices([
              K.choice(1, "10", "base", "", { minH: 64 }),
              K.choice(2, "12", "base", "", { minH: 64 }),
              K.choice(3, "18", "base", "", { minH: 64 }),
              K.choice(4, "24", "base", "", { minH: 64 }),
            ]),
          ],
          { bare: true, sky: true },
        ),
      ),
    },
    {
      id: "e-play",
      title: "E 다음 줄 · 놀이 중",
      html: play(
        WHO7,
        CRUMB7,
        K.stage(
          HUD.E,
          [K.solveBoard(), el("div", "height:8px"), K.askBoard(false)],
          { bare: true, chalk: true },
        ),
      ),
    },
    {
      id: "a-wrong",
      title: "A 참·거짓 · 틀린 순간",
      html: play(
        WHO5,
        CRUMB5,
        K.stage(
          wrongHud(HUD.A),
          [
            ...K.head("개념", "공배수와 최소공배수"),
            K.statement(STATEMENT, { minH: 70 }),
            K.choices([
              K.choice(1, ox("○", "맞다"), "no", "내 답", { minH: 88 }),
              K.choice(2, ox("×", "틀리다"), "ok", "정답", { minH: 88 }),
            ]),
            K.why("까닭", WHY, { wrong: true }),
            K.action("다음 문장"),
          ],
          { wrong: true },
        ),
      ),
    },
    {
      id: "a-end",
      title: "A 참·거짓 · 한 판 끝",
      html: play(WHO5, CRUMB5, K.end(END_A), { back: "오락실", kind: "end" }),
    },
  ];
};

/* ══ PC 1280 × 800 ══════════════════════════════════════════════════════ */
export const pcScreens = (K) => {
  const play = (who, crumb, body, o = {}) =>
    pcRoot(
      [
        topBar(who),
        o.tabs ? pcTabs() : "",
        pcContent([pcSubHeader(o.back ?? "그만하기", crumb), ...body]),
      ],
      K.pageBg(o.kind ?? "play"),
    );
  return [
    {
      id: "lobby",
      title: "오락실 목록",
      html: play(WHO5, "초5 · 1학기 · 약수와 배수", K.lobby(), {
        back: "학습 홈",
        kind: "lobby",
        tabs: true,
      }),
    },
    {
      id: "a-play",
      title: "A 참·거짓 · 놀이 중",
      html: play(WHO5, CRUMB5, [
        ...K.stage(HUD.A, [
          ...K.head("개념", "공배수와 최소공배수"),
          K.statement(STATEMENT),
          K.hint("답을 누르면 바로 확인해요"),
          K.choices([
            K.choice(1, ox("○", "맞다"), "base", "", { minH: 86 }),
            K.choice(2, ox("×", "틀리다"), "base", "", { minH: 86 }),
          ]),
        ]),
        K.keys(1, 2, "로 골라요.", "·"),
      ]),
    },
    {
      id: "b-play",
      title: "B 초성 빈칸 · 놀이 중",
      html: play(WHO5, CRUMB5, [
        ...K.stage(HUD.B, [
          ...K.head("개념", "약수와 배수"),
          K.sentence(
            `약수와 배수를 말할 때는 0을 빼고 ${K.cells([
              K.cell("자", "typed"),
              K.cell("연", "typed"),
              K.caret(),
              K.cell("ㅅ", "hint"),
            ])}끼리만 생각한다.`,
            { minH: 110 },
          ),
          K.hint("초성에 맞는 낱말을 써요"),
          K.action("확인", { mt: 4 }),
        ]),
        K.note("키보드로 바로 써요. 화면 자판은 없어요."),
      ]),
    },
    {
      id: "c-play",
      title: "C 복습판 · 놀이 중",
      html: play(
        WHO5,
        CRUMB5,
        K.stage(
          HUD.C,
          [
            el(
              "div",
              `display:grid; grid-template-columns:${FLOW(480)}; gap:24px; align-items:start`,
              [
                el("div", "min-width:0", [
                  K.tiles(TILES_OPEN),
                  K.legend(),
                  el(
                    "div",
                    "text-align:left",
                    K.note(
                      "칸을 누르면 오른쪽에 문제가 열려요. 한 줄을 다 뒤집으면 줄 완성이에요.",
                    ),
                  ),
                ]),
                el("div", "min-width:0", [
                  K.sheet([
                    ...K.head("개념", "같은 두 약수의 곱", [
                      el("span", "font-size:14px; font-weight:700", "6번 칸"),
                      ex("예시 문항"),
                    ]),
                    K.ask("36의 약수는 모두 몇 개입니까?", { minH: 70 }),
                    K.hint("답을 누르면 바로 확인해요"),
                    K.choices([
                      K.choice(1, "8"),
                      K.choice(2, "9"),
                      K.choice(3, "10"),
                      K.choice(4, "12"),
                    ]),
                  ]),
                  K.keys(1, 4),
                ]),
              ],
            ),
          ],
          { bare: true, board: true },
        ),
      ),
    },
    {
      id: "d-play",
      title: "D 산성비 · 놀이 중",
      html: play(WHO5, CRUMB5, [
        ...K.stage(
          HUD.D,
          [
            K.sky(
              [
                K.drop("9 × 6", "8%", 40),
                K.drop("56 ÷ 7", "71%", 96),
                K.drop("12와 18의 최대공약수", "27%", 168),
                K.drop("4와 6의 최소공배수", "52%", 250, "target"),
              ],
              2,
            ),
            K.hint("가장 아래 방울의 답을 골라요", "accent", ""),
            K.choices(
              [
                K.choice(1, "10", "base", "", { minH: 64 }),
                K.choice(2, "12", "base", "", { minH: 64 }),
                K.choice(3, "18", "base", "", { minH: 64 }),
                K.choice(4, "24", "base", "", { minH: 64 }),
              ],
              "repeat(auto-fit, minmax(160px, 1fr))",
            ),
          ],
          { bare: true, sky: true },
        ),
        K.keys(1, 4),
      ]),
    },
    {
      id: "e-play",
      title: "E 다음 줄 · 놀이 중",
      html: play(WHO7, CRUMB7, [
        ...K.stage(
          HUD.E,
          [
            el(
              "div",
              `display:grid; grid-template-columns:${FLOW(480)}; gap:18px; align-items:stretch`,
              [
                K.solveBoard({ tray: true, minH: 400 }),
                K.askBoard(false, { minH: 400, style: "margin-bottom:28px" }),
              ],
            ),
          ],
          { bare: true, chalk: true },
        ),
        K.keys(1, 4),
      ]),
    },
    {
      id: "a-wrong",
      title: "A 참·거짓 · 틀린 순간",
      html: play(WHO5, CRUMB5, [
        ...K.stage(
          wrongHud(HUD.A),
          [
            ...K.head("개념", "공배수와 최소공배수"),
            K.statement(STATEMENT, { minH: 56 }),
            K.choices([
              K.choice(1, ox("○", "맞다"), "no", "내 답", { minH: 76 }),
              K.choice(2, ox("×", "틀리다"), "ok", "정답", { minH: 76 }),
            ]),
            K.why("까닭", WHY, { wrong: true }),
            K.action("다음 문장", { hint: "엔터로 넘어가요" }),
          ],
          { wrong: true },
        ),
      ]),
    },
    {
      id: "a-end",
      title: "A 참·거짓 · 한 판 끝",
      html: play(WHO5, CRUMB5, K.end(END_A), { back: "오락실", kind: "end" }),
    },
  ];
};

export { m };

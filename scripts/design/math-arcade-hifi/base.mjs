/**
 * 수학 오락실 Hi-fi — 바탕 조각 한 벌(«H1 넘김책 한 장»의 모양)과 칠판 조각.
 * 옷(skins.mjs)은 이 한 벌에서 달라지는 조각만 덮어쓴다. 조각은 서로를 K.xxx 로 부르므로
 * 덮어쓴 조각이 다른 조각 안에서도 쓰인다.
 *   pc = false → 폰 390 폭의 값 · pc = true → PC 1280 폭의 값(지금 화면을 띄워 잰 값)
 */
import {
  T,
  el,
  icon,
  I,
  m,
  ex,
  asset,
  pic,
  keycap,
  enterKey,
  FLOW,
} from "./kit.mjs";

/* ── 이미 있는 그림: 학원 테마 판(§8.24) · 학생이 고른 길잡이 · 단계별 풀이의 칠판 ── */
export const THEME = {
  name: "하늘섬",
  rider: "열기구",
  board: "journey/sky-board.webp",
  riderPic: "journey/sky-left.webp",
};
export const GUIDE = { id: "marten", name: "담비" };
/** 길잡이 그림(200 × 152 원본) — pose: guide · correct · again · done */
export const guidePic = (pose, w, style = "") =>
  pic(`guides/${GUIDE.id}/${pose}.webp`, w, Math.round((w * 152) / 200), style);
const BOARD = {
  surface: "stepwise/boards/chalkboard-surface.png",
  frame: "stepwise/boards/chalkboard-frame.svg",
  tray: "stepwise/boards/chalkboard-tray.svg",
  tools: "stepwise/boards/chalkboard-tools.svg",
  stamp: "stepwise/stamps/well-done.svg",
};
/** 칠판의 분필 색 — stepwise.module.css .boardChalk */
export const CHALK = {
  base: "#203e34",
  ink: "#f4f5e9",
  accent: "#ffdf86",
  tag: "#addfff",
  recess: "#101b15a8",
  dash: "rgb(244 245 233 / 42%)",
  dim: "rgb(244 245 233 / 75%)",
};

/* ── 게임 다섯 ──────────────────────────────────────────────────────────── */
export const GAMES = {
  A: {
    title: "참·거짓 가리기",
    what: "개념 문장 10개",
    best: "내 최고 9 / 10",
    art: "갈림길 앞의 ○ · × 두 문",
  },
  B: {
    title: "초성 빈칸",
    what: "개념 낱말 10개",
    best: "내 최고 8 / 10",
    art: "초성이 적힌 낱말 카드",
  },
  C: {
    title: "복습판 뒤집기",
    what: "오늘 복습 12칸",
    best: "어제 11칸",
    art: "뒤집히는 카드 판",
  },
  D: {
    title: "연산 산성비",
    what: "계산 60초",
    best: "내 최고 21방울",
    art: "식이 적힌 빗방울과 우산",
  },
  E: {
    title: "다음 줄 고르기",
    what: "풀이 3문제",
    best: "내 최고 9 / 9줄",
    art: "풀이가 적힌 칠판",
  },
};
/** 게임을 가리키는 글자 표 — 그림이 아니라 그 게임이 쓰는 글자 그대로다 */
export const glyph = (letter, ink = T.accentDeep) => {
  const big = (text, size = "17px", family = "inherit") =>
    el(
      "span",
      `font-size:${size}; font-weight:800; letter-spacing:-0.5px; font-family:${family}; color:${ink}; white-space:nowrap`,
      text,
    );
  if (letter === "A") return big("○ ×", "18px");
  if (letter === "B") return big("ㅅㄱ", "18px");
  if (letter === "D") return big("9×6", "16px");
  if (letter === "E")
    return big("<i>x</i> =", "19px", "'Times New Roman', Times, serif");
  const sq = (on) =>
    el(
      "span",
      `width:12px; height:12px; border-radius:3px; box-sizing:border-box; ${on ? `background:${ink}` : `border:2px solid ${ink}`}`,
    );
  return el("span", "display:grid; grid-template-columns:12px 12px; gap:3px", [
    sq(true),
    sq(false),
    sq(false),
    sq(true),
  ]);
};

/* ── 칠판 조각 — E안은 어느 옷에서나 이 판이다(단계별 풀이의 확정 모양) ───── */
export const chalk = (pc) => {
  const url = (key) => `url(${asset(BOARD[key])})`;
  const C = {};
  /** 판 — 나무 틀(16px) · 분필 자국 면 · (PC) 받침과 분필 */
  C.board = (kids, o = {}) =>
    el(
      "div",
      `position:relative; display:flex; flex-direction:column; min-width:0; ${o.grow ? "flex:1;" : ""} ${o.style ?? ""}`,
      [
        el(
          "div",
          `position:relative; flex:1; box-sizing:border-box; padding:16px; ${o.minH ? `min-height:${o.minH}px;` : ""}
           filter:drop-shadow(0 4px 5px #231b172e)`,
          [
            el(
              "div",
              `position:absolute; inset:16px; background:${url("surface")} repeat ${CHALK.base};
               box-shadow:inset 0 3px 9px ${CHALK.recess}`,
            ),
            el(
              "div",
              `position:absolute; inset:0; border:16px solid transparent;
               border-image:${url("frame")} 26 stretch; pointer-events:none`,
            ),
            el(
              "div",
              `position:relative; box-sizing:border-box; height:100%; padding:${o.pad ?? (pc ? "13px 14px 14px" : "11px 12px 12px")};
               color:${CHALK.ink}; display:flex; flex-direction:column`,
              kids,
            ),
          ],
        ),
        o.tray
          ? el(
              "div",
              `position:relative; flex:none; height:36px; margin:-8px 8px 0; background:${url("tray")} center / 100% 100% no-repeat;
               filter:drop-shadow(0 3px 3px #231b1736)`,
              el(
                "div",
                `position:absolute; left:12px; bottom:9px; width:min(268px, calc(100% - 24px)); height:43px;
                 background:${url("tools")} left center / contain no-repeat`,
              ),
            )
          : "",
      ],
    );
  C.label = (text, right = "") =>
    el(
      "div",
      `display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:${pc ? 8 : 6}px;
       font-size:${pc ? 14 : 13}px; font-weight:700`,
      [
        el("span", `color:${CHALK.tag}`, text),
        right ? el("span", `color:${CHALK.dim}; font-weight:500`, right) : "",
      ],
    );
  C.prompt = (text, o = {}) =>
    el(
      "p",
      `margin:0 0 ${o.mb ?? (pc ? 14 : 10)}px; font-size:${o.size ?? (pc ? "27px" : "22px")}; font-weight:700;
       line-height:1.4; letter-spacing:-0.4px; ${o.minH ? `min-height:${o.minH}px;` : ""}`,
      text,
    );
  C.text = (text, o = {}) =>
    el(
      "p",
      `margin:0 0 ${o.mb ?? 10}px; font-size:${o.size ?? (pc ? "19px" : "17px")}; line-height:${o.lh ?? 1.6};
       ${o.minH ? `min-height:${o.minH}px;` : ""}`,
      text,
    );
  C.rule = (text) =>
    el(
      "span",
      `flex:none; padding:0 7px; border:1px solid currentColor; border-radius:5px; color:${CHALK.tag};
       font-size:13px; font-weight:600; white-space:nowrap`,
      text,
    );
  C.key = (n, dim = false) =>
    el(
      "span",
      `flex:none; display:grid; place-items:center; min-width:22px; height:22px; border-radius:5px; background:#fff;
       color:${T.keyInk}; font-size:13px; font-weight:700; box-shadow:0 2px 0 0 ${T.keyEdge}; ${dim ? "opacity:.35;" : ""}`,
      String(n),
    );
  C.tag = (text) =>
    el(
      "span",
      `position:absolute; top:-10px; right:10px; padding:0 8px; border-radius:999px; background:${CHALK.accent};
       color:#3b3212; font-size:11px; font-weight:800; line-height:19px`,
      text,
    );
  /** 분필 상자 보기 — state: base · picked · ok · no(분필 줄 하나 + 첨삭 쪽지는 note 로) */
  C.choice = (n, label, state = "base", tag = "", o = {}) =>
    el(
      "button",
      `position:relative; display:flex; align-items:center; flex-wrap:wrap; gap:10px; box-sizing:border-box; min-width:0;
       min-height:${o.minH ?? (pc ? 58 : 50)}px; padding:${o.center ? "8px 12px" : "8px 14px"};
       ${o.center ? "justify-content:center;" : ""} border-radius:10px; background:${state === "picked" ? "rgb(244 245 233 / 9%)" : "transparent"};
       border:2px ${state === "ok" || state === "picked" ? "solid" : "dashed"} ${
         state === "ok"
           ? CHALK.accent
           : state === "picked"
             ? "rgb(244 245 233 / 85%)"
             : state === "no"
               ? CHALK.accent
               : CHALK.dash
       };
       color:${state === "ok" ? CHALK.accent : CHALK.ink}; font-family:inherit; font-size:${o.size ?? (pc ? "20px" : "18px")};
       font-weight:600; text-align:left`,
      [
        ...(() => {
          const body = [
            C.key(n, state === "no"),
            el(
              "span",
              `min-width:0; ${state === "no" ? "opacity:.75;" : ""}`,
              label,
            ),
          ];
          const strike = (where) =>
            state === "no"
              ? el(
                  "span",
                  `position:absolute; ${where}; height:2px; border-radius:2px; background:${CHALK.accent}; opacity:.75;
                   transform:rotate(-1.2deg)`,
                )
              : "";
          // 세로로 쌓인 보기는 제품 그대로 상자를 가로지르고, 가운데 맞춘 넓은 보기는 글자 위에만 긋는다
          return o.center
            ? [
                el(
                  "span",
                  "position:relative; display:inline-flex; align-items:center; gap:10px; min-width:0",
                  [...body, strike("left:-10px; right:-10px; top:50%")],
                ),
              ]
            : [
                ...body,
                strike(`left:10px; right:40px; top:${o.note ? "24px" : "50%"}`),
              ];
        })(),
        tag ? C.tag(tag) : "",
        o.note
          ? el(
              "span",
              `flex:1 0 100%; box-sizing:border-box; margin:8px 0 2px; padding:6px 12px 7px; border:2px solid ${CHALK.accent};
               border-radius:12px; background:rgb(32 62 52 / 85%); color:${CHALK.accent}; font-size:15px;
               line-height:1.4; font-weight:600`,
              o.note,
            )
          : "",
      ],
      { type: "button" },
    );
  /** 점선 칸의 한마디 — 까닭 · 결과 */
  C.feedback = (label, body, o = {}) =>
    el(
      "div",
      `margin-top:${o.mt ?? 12}px; padding:9px 12px 10px; border:1.5px dashed ${CHALK.accent}; border-radius:10px;
       color:${CHALK.accent}; font-size:${pc ? "17px" : "15px"}; line-height:1.5`,
      [
        el(
          "div",
          `color:${CHALK.tag}; font-size:12.5px; font-weight:700; margin-bottom:2px`,
          label,
        ),
        el("div", "", body),
      ],
    );
  /** 노란 분필 동그라미 — stepwise.module.css .circled */
  C.circled = (html) =>
    el(
      "span",
      `display:inline-block; padding:0 12px; border:2px solid ${CHALK.accent};
       border-radius:48% 52% 50% 46% / 60% 55% 58% 52%; transform:rotate(-1.5deg)`,
      html,
    );
  C.quiet = (text = "아직 모르겠어요") =>
    el(
      "button",
      `min-height:44px; padding:0 16px; border:1.5px solid rgb(244 245 233 / 55%); border-radius:10px; background:transparent;
       color:${CHALK.dim}; font-family:inherit; font-size:${pc ? "14px" : "13px"}; font-weight:600; white-space:nowrap`,
      text,
      { type: "button" },
    );
  C.hint = (left, right = true, ink = CHALK.tag) =>
    el(
      "div",
      "display:flex; align-items:center; justify-content:space-between; gap:10px; margin:2px 0 8px; min-height:30px",
      [
        el("span", `color:${ink}; font-size:12.5px; font-weight:700`, left),
        right ? C.quiet() : "",
      ],
    );
  /** 작은 판 — 목록의 표 · 범례 */
  C.mini = (kids, size, o = {}) =>
    el(
      "div",
      `position:relative; flex:none; box-sizing:border-box; width:${size}px; height:${o.h ?? size}px; display:grid; place-items:center;
       border:${o.frame ?? 5}px solid transparent; border-image:${url("frame")} 26 stretch;
       background:${url("surface")} padding-box ${CHALK.base}; color:${CHALK.ink}; ${o.style ?? ""}`,
      kids,
    );
  /** 도장 — 이미 있는 «참 잘했어요» */
  C.stamp = (size, style = "") => pic(BOARD.stamp, size, size, style);
  return C;
};

/* ══ 바탕 한 벌 ═════════════════════════════════════════════════════════ */
export const baseKit = (pc) => {
  const K = { pc };
  const C = chalk(pc);
  K.chalk = C;
  K.pageBg = (kind) => (kind === "lobby" ? T.shell : T.bg);

  /* ── 위 줄(HUD) ─────────────────────────────────────────────────────── */
  K.pill = (text) =>
    el(
      "span",
      `display:inline-block; padding:2px 9px; border-radius:999px; background:${T.doneBg}; color:${T.done};
       font-size:12px; font-weight:800; white-space:nowrap`,
      text,
    );
  K.count = (h) =>
    `${h.lead ?? ""}${el("b", `color:${T.accent}`, h.now)}${h.rest ? ` ${h.rest}` : ""}`;
  K.hudLine = (h) =>
    el(
      "div",
      "display:flex; align-items:center; justify-content:space-between; gap:10px; min-height:24px; margin-bottom:6px",
      [
        el("div", "display:flex; align-items:center; gap:8px; min-width:0", [
          el(
            "span",
            `color:${T.muted}; font-size:13px; font-weight:600; white-space:nowrap`,
            h.game,
          ),
          h.combo ? K.pill(h.combo) : "",
        ]),
        el(
          "span",
          `color:${T.muted}; font-size:13px; white-space:nowrap`,
          K.count(h),
        ),
      ],
    );
  K.progress = (pct, mb = 14, ghost = null) =>
    el(
      "div",
      `position:relative; height:5px; border-radius:10px; background:${T.track}; margin-bottom:${ghost ? 26 : mb}px`,
      [
        el(
          "div",
          `position:absolute; left:0; top:0; bottom:0; width:${pct}%; border-radius:10px; background:${T.accent}`,
        ),
        ghost
          ? el(
              "div",
              `position:absolute; left:${ghost.pct}%; top:-4px; width:2px; height:13px; background:${T.ink}`,
            )
          : "",
        ghost
          ? el(
              "div",
              `position:absolute; left:${ghost.pct}%; top:11px; transform:translateX(-50%); white-space:nowrap;
               color:${T.muted}; font-size:11px; font-weight:700`,
              `${ghost.label} ${ex()}`,
            )
          : "",
      ],
    );
  K.timeBand = (t, o = {}) =>
    el(
      "div",
      `display:flex; align-items:center; gap:8px; margin-bottom:${o.mb ?? 12}px`,
      [
        el(
          "span",
          `color:${o.ink ?? T.muted}; font-size:12px; font-weight:700; white-space:nowrap`,
          t.label ?? "연속 시간",
        ),
        el(
          "div",
          `flex:1; height:8px; border-radius:4px; background:${o.track ?? T.track}; overflow:hidden`,
          el(
            "div",
            `width:${t.pct}%; height:100%; background:${o.fill ?? T.done}; border-radius:4px`,
          ),
        ),
        el(
          "span",
          `color:${o.ink ?? T.muted}; font-size:11.5px; white-space:nowrap`,
          t.note ?? "줄어도 문제는 남아요",
        ),
      ],
    );
  /** 놓친 방울(D) */
  K.miss = (n, o = {}) =>
    el("div", "display:flex; align-items:center; gap:8px; margin-bottom:10px", [
      el(
        "span",
        `color:${o.ink ?? T.muted}; font-size:12px; font-weight:700`,
        "놓친 방울",
      ),
      el(
        "div",
        "display:flex; gap:5px",
        [0, 1, 2, 3, 4].map((i) =>
          el(
            "span",
            `width:22px; height:7px; border-radius:4px; background:${i < n ? T.noEdge : (o.track ?? T.track)}`,
          ),
        ),
      ),
      el("span", `color:${o.ink ?? T.muted}; font-size:12px`, `${n} / 5`),
    ]);
  K.hud = (h) => [
    K.hudLine(h),
    h.pct != null ? K.progress(h.pct, h.time ? 10 : 14, h.ghost) : "",
    h.time ? K.timeBand(h.time) : "",
    h.misses != null ? K.miss(h.misses) : "",
  ];

  /* ── 놀이 면 ────────────────────────────────────────────────────────── */
  /** 머리띠 — 학원 테마 판 그림의 가운데 띠(§8.25). 기본 판인 학원은 옅은 파랑 면이다 */
  K.strip = () =>
    el(
      "div",
      `height:${pc ? 16 : 14}px; background:${T.soft} url(${asset(THEME.board)}) center / cover`,
    );
  K.sheet = (kids, o = {}) =>
    el(
      "div",
      `box-sizing:border-box; background:#fff; border:1px solid ${T.control}; border-bottom:5px solid ${T.control};
       border-radius:14px; overflow:hidden; ${o.style ?? ""}`,
      [
        K.strip(),
        el(
          "div",
          `padding:${o.pad ?? (pc ? "28px 32px" : "16px 18px 18px")}`,
          kids,
        ),
      ],
    );
  /** 위 줄 + 놀이 면. bare: 면 없이 그대로(판 · 하늘 · 칠판처럼 제 면이 있는 것) */
  K.stage = (h, kids, o = {}) => [
    ...K.hud(h),
    o.bare ? kids : K.sheet(kids, o),
  ];

  /* ── 면 안의 조각 ───────────────────────────────────────────────────── */
  K.chip = (text) =>
    el(
      "span",
      `padding:5px 10px; border-radius:6px; background:${T.soft}; color:${T.accent}; font-size:12px; font-weight:700;
       white-space:nowrap`,
      text,
    );
  K.head = (chipText, unit, extra = "") =>
    pc
      ? [
          el(
            "div",
            "display:flex; align-items:center; gap:8px; margin-bottom:12px",
            [K.chip(chipText), extra],
          ),
          el(
            "h2",
            `margin:0 0 16px; color:${T.title}; font-size:28px; font-weight:400; line-height:40.6px; letter-spacing:-0.98px`,
            unit,
          ),
        ]
      : [
          el(
            "div",
            "display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px",
            [K.chip(chipText), el("span", "font-size:15px", unit), extra],
          ),
        ];
  K.statement = (text, o = {}) =>
    el(
      "p",
      `margin:0 0 14px; min-height:${o.minH ?? (pc ? 96 : 112)}px; font-size:${pc ? "26px" : "22px"}; font-weight:700;
       line-height:1.45; letter-spacing:-0.5px`,
      text,
    );
  K.ask = (text, o = {}) =>
    el(
      "p",
      `margin:0 0 14px; min-height:${o.minH ?? 0}px; font-size:${pc ? "19px" : "18px"}; line-height:1.6`,
      text,
    );
  const TONE = { accent: T.accent, warn: T.warn, no: T.noInk };
  K.hint = (left, tone = "accent", right = "아직 모르겠어요") =>
    el(
      "div",
      "display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:6px",
      [
        el(
          "span",
          `color:${TONE[tone]}; font-size:12px; font-weight:700; ${right ? "" : "min-height:30px; display:flex; align-items:center;"}`,
          left,
        ),
        right
          ? el(
              "button",
              `min-height:44px; padding:0 2px; border:0; background:transparent; color:${T.ink}; font-family:inherit;
               font-size:12px; font-weight:700; white-space:nowrap`,
              right,
              { type: "button" },
            )
          : "",
      ],
    );
  const STATE = {
    base: `border:2px solid ${T.track}; background:#fff; color:${T.ink}`,
    picked: `border:2px solid ${T.accent}; background:${T.soft}; color:${T.accent}`,
    ok: `border:2px solid ${T.okEdge}; background:${T.okBg}; color:${T.okInk}`,
    no: `border:2px solid ${T.noEdge}; background:${T.noBg}; color:${T.noInk}`,
  };
  const NUM_INK = { base: null, picked: T.accent, ok: T.okInk, no: T.noInk };
  /** 보기 번호 — 폰은 동그라미, PC 는 자판 키(§8.18) */
  K.num = (n, state) =>
    el(
      "span",
      `display:grid; place-items:center; flex:0 0 24px; width:24px; height:24px; border-radius:${pc ? "5px" : "50%"};
       background:${pc || state !== "base" ? "#fff" : T.neutral}; color:${NUM_INK[state] ?? (pc ? T.keyInk : T.muted)};
       font-size:12px; ${pc ? `box-shadow:inset 0 0 0 1px ${T.keyEdge}, 0 2px 0 0 ${T.keyEdge};` : ""}`,
      String(n),
    );
  K.tag = (tag, state) =>
    el(
      "span",
      `position:absolute; top:-10px; right:8px; padding:0 8px; border-radius:999px;
       background:${state === "ok" ? T.okInk : T.noInk}; color:#fff; font-size:11px; font-weight:800; line-height:19px`,
      tag,
    );
  K.choice = (n, label, state = "base", tag = "", o = {}) =>
    el(
      "button",
      `display:flex; align-items:center; justify-content:${o.left ? "flex-start" : "center"}; gap:${o.left ? 12 : 8}px;
       position:relative; box-sizing:border-box; min-width:0; min-height:${o.minH ?? (pc ? 70 : 72)}px;
       padding:10px ${o.left ? "16px" : "10px"}; border-radius:10px; font-family:inherit; font-size:18px;
       font-weight:700; ${STATE[state]}`,
      [
        K.num(n, state),
        el("span", "min-width:0", label),
        tag ? K.tag(tag, state) : "",
      ],
      { type: "button" },
    );
  K.choices = (kids, cols = 2) =>
    el(
      "div",
      `display:grid; grid-template-columns:${typeof cols === "number" ? `repeat(${cols}, minmax(0, 1fr))` : cols}; gap:10px`,
      kids,
    );
  K.why = (label, body, o = {}) =>
    el(
      "div",
      `margin-top:${o.mt ?? 12}px; padding:12px 14px; border-radius:10px; background:${T.wash}; border:1px solid ${T.line}`,
      [
        el(
          "div",
          `color:${T.muted}; font-size:12px; font-weight:700; margin-bottom:3px`,
          label,
        ),
        el("div", `font-size:${pc ? "16px" : "15px"}; line-height:1.55`, body),
      ],
    );
  K.button = (label, o = {}) =>
    el(
      "button",
      `display:flex; align-items:center; justify-content:center; gap:${pc ? 7 : 10}px; box-sizing:border-box;
       ${o.wide === false ? `min-width:${o.minW ?? 200}px;` : "width:100%;"} min-height:${pc ? 52 : 56}px; padding:12px 18px;
       border:0; border-radius:10px; background:${o.soft ? T.soft : T.accent}; color:${o.soft ? T.accentDeep : "#fff"};
       font-family:inherit; font-size:15px; font-weight:700; white-space:nowrap`,
      [
        el("span", "", label),
        o.soft
          ? ""
          : pc && o.enter
            ? enterKey()
            : o.arrow
              ? icon(I.next, 18)
              : "",
      ],
      { type: "button" },
    );
  /** 넘김 단추 — 폰은 전체 폭 + 화살표 · PC 는 오른쪽 + ⏎ 키(§8.18) */
  K.action = (label, o = {}) =>
    pc
      ? el(
          "div",
          `display:flex; justify-content:flex-end; align-items:center; flex-wrap:wrap; gap:12px; margin-top:${o.mt ?? 14}px`,
          [
            o.hint
              ? el("span", `color:${T.muted}; font-size:12px`, o.hint)
              : "",
            K.button(label, { wide: false, enter: true }),
          ],
        )
      : el(
          "div",
          `margin-top:${o.mt ?? 12}px`,
          K.button(label, { arrow: true }),
        );
  K.note = (text) =>
    el(
      "p",
      `margin:${pc ? "12px 0 0" : "10px 2px 0"}; color:${T.muted}; font-size:12px; ${pc ? "text-align:center;" : ""}`,
      text,
    );
  /** PC — «키보드 1 ~ 4 로 골라요.» */
  K.keys = (from, to, tail = "로 골라요.", sep = "~") =>
    pc
      ? el(
          "p",
          `display:flex; justify-content:center; align-items:center; gap:6px; margin:12px 0 0; color:${T.muted}; font-size:12px`,
          [
            el("span", "", "키보드"),
            keycap(String(from)),
            to ? el("span", "", sep) : "",
            to ? keycap(String(to)) : "",
            el("span", "", tail),
          ],
        )
      : "";

  /* ── B · 초성 빈칸 ──────────────────────────────────────────────────── */
  const CELL = {
    typed: `border:2px solid ${T.accent}; background:${T.soft}; color:${T.accentDeep}`,
    ok: `border:2px solid ${T.okEdge}; background:${T.okBg}; color:${T.okInk}`,
    hint: `border:2px dashed ${T.control}; background:#fff; color:${T.muted}`,
  };
  K.cell = (ch, state) =>
    el(
      "span",
      `display:inline-block; box-sizing:border-box; width:1.5em; height:1.55em; margin:0 1.5px; border-radius:6px;
       text-align:center; line-height:1.45em; vertical-align:-0.32em; font-weight:700; ${CELL[state]}`,
      ch,
    );
  K.caret = () =>
    el(
      "span",
      `display:inline-block; width:2px; height:1.2em; margin-left:1px; background:${T.accent}; vertical-align:-0.22em`,
    );
  K.sentence = (html, o = {}) =>
    el(
      "p",
      `margin:0 0 12px; ${o.minH ? `min-height:${o.minH}px;` : ""} font-size:${o.size ?? (pc ? "24px" : "19px")}; line-height:2`,
      html,
    );
  K.cells = (list) => el("span", "white-space:nowrap", list);

  /* ── C · 복습판 뒤집기 ──────────────────────────────────────────────── */
  const TILE = {
    line: `background:${T.accentDeep}; border:2px solid ${T.accentDeep}; color:#fff`,
    done: `background:${T.soft}; border:2px solid ${T.line}; color:${T.ink}`,
    again: `background:${T.warnBg}; border:2px solid #e9c583; color:${T.warn}`,
    todo: `background:#fff; border:2px solid ${T.track}; color:${T.ink}`,
    open: `background:#fff; border:2px solid ${T.accent}; color:${T.ink}; box-shadow:0 0 0 4px ${T.line}`,
  };
  K.tileMark = (state) =>
    state === "line" || state === "done"
      ? icon(I.check, 15)
      : state === "again"
        ? el("span", "font-size:11px; font-weight:800", "다시")
        : state === "open"
          ? el(
              "span",
              `font-size:11px; font-weight:800; color:${T.accent}`,
              "열림",
            )
          : "";
  K.tile = (n, term, state, o = {}) =>
    el(
      "div",
      `position:relative; box-sizing:border-box; min-width:0; min-height:${o.h ?? (pc ? 104 : 92)}px; padding:${pc ? "10px 11px" : "8px 9px"};
       border-radius:12px; display:flex; flex-direction:column; justify-content:space-between; ${TILE[state]}`,
      [
        el(
          "div",
          "display:flex; justify-content:space-between; align-items:center; min-height:16px; font-size:11px; font-weight:800",
          [el("span", "", String(n)), K.tileMark(state)],
        ),
        el(
          "div",
          `font-size:${o.size ?? (pc ? "15px" : "13px")}; font-weight:700; line-height:1.3`,
          term,
        ),
      ],
    );
  K.tiles = (list, o = {}) =>
    el(
      "div",
      `display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:${pc ? 10 : 8}px; ${o.style ?? ""}`,
      list.map(([term, state], i) => K.tile(i + 1, term, state, o)),
    );
  K.legend = () => {
    const item = (style, text) =>
      el("span", "display:inline-flex; align-items:center; gap:6px", [
        el(
          "span",
          `width:18px; height:12px; border-radius:3px; box-sizing:border-box; ${style}`,
        ),
        el("span", "", text),
      ]);
    return el(
      "div",
      `display:flex; flex-wrap:wrap; gap:6px 16px; margin-top:12px; color:${T.muted}; font-size:12px; font-weight:600`,
      [
        item(`background:${T.accentDeep}`, "완성한 줄"),
        item(`background:${T.soft}; border:1px solid ${T.line}`, "뒤집은 칸"),
        item(`background:${T.warnBg}; border:1px solid #e9c583`, "다시 볼 칸"),
        item(`background:#fff; border:1px solid ${T.track}`, "아직"),
      ],
    );
  };

  /* ── D · 연산 산성비 ────────────────────────────────────────────────── */
  const DROP = {
    base: `background:#fff; border:2px solid ${T.control}; color:${T.ink}`,
    target: `background:${T.soft}; border:2px solid ${T.accent}; color:${T.ink}; box-shadow:0 0 0 4px ${T.line}`,
    wrong: `background:${T.noBg}; border:2px solid ${T.noEdge}; color:${T.noInk}`,
  };
  /** left · top: 수면 위 자리(수는 px, 글은 그대로 — PC 는 %) */
  K.drop = (text, left, top, state = "base") =>
    el(
      "span",
      `position:absolute; left:${typeof left === "number" ? `${left}px` : left}; top:${top}px;
       padding:${pc ? "9px 18px" : "7px 13px"}; border-radius:999px; font-size:${pc ? "17px" : "15px"}; font-weight:700;
       white-space:nowrap; ${DROP[state]}`,
      text,
    );
  K.skyBg = () => `background:${T.wash}; border:1px solid ${T.line}`;
  /** 하늘의 높이 — 위 줄이 높은 옷은 줄인다 */
  K.skyH = pc ? 360 : 372;
  K.water = (level) =>
    el(
      "div",
      `position:absolute; left:0; right:0; bottom:0; height:${10 + level * 14}px; background:rgb(191 219 254 / 78%);
       border-top:2px solid ${T.accent}`,
      el(
        "span",
        `position:absolute; right:10px; top:6px; color:${T.ink}; font-size:11px; font-weight:700`,
        `물 높이 ${level} / 5`,
      ),
    );
  K.sky = (drops, level, o = {}) =>
    el(
      "div",
      `position:relative; height:${o.h ?? K.skyH}px; border-radius:14px; overflow:hidden; margin-bottom:10px; ${K.skyBg()}`,
      [
        ...drops,
        K.water(level),
        el("span", "position:absolute; right:10px; top:10px", ex("예시 식")),
      ],
    );

  /* ── E · 다음 줄 고르기 — 어느 옷에서나 단계별 풀이의 칠판 ─────────────── */
  K.solveBoard = (o = {}) => {
    const line = (n, body, state) =>
      el(
        "div",
        `display:grid; grid-template-columns:30px minmax(0, 1fr); align-items:center; min-height:${pc ? 48 : 36}px;
         ${state === "todo" ? "opacity:.45;" : ""}`,
        [
          el(
            "span",
            `color:${CHALK.accent}; font-size:15px; font-weight:700`,
            `${n}`,
          ),
          body,
        ],
      );
    return C.board(
      [
        C.label("방정식", pc ? "일차방정식" : ""),
        el(
          "div",
          `font-size:${pc ? "30px" : "25px"}; margin-bottom:${pc ? 12 : 8}px`,
          m("2(x + 7) = 12", "1em"),
        ),
        el(
          "div",
          "display:grid; gap:2px; padding-top:8px; border-top:1px solid rgb(244 245 233 / 22%)",
          [
            line(
              "①",
              el(
                "div",
                "display:flex; align-items:center; justify-content:space-between; gap:10px",
                [
                  el(
                    "span",
                    `font-size:${pc ? "25px" : "22px"}`,
                    m("2x + 14 = 12", "1em"),
                  ),
                  C.rule("분배법칙"),
                ],
              ),
              "done",
            ),
            line(
              "②",
              el(
                "span",
                `display:inline-grid; place-items:center; width:${pc ? 170 : 150}px; height:${pc ? 40 : 34}px; border:2px dashed ${CHALK.tag};
                 border-radius:8px; color:${CHALK.tag}; font-size:${pc ? "17px" : "15px"}; font-weight:700`,
                "다음 줄은?",
              ),
              "now",
            ),
            line(
              "③",
              el("span", `font-size:15px; color:${CHALK.ink}`, "아직"),
              "todo",
            ),
          ],
        ),
      ],
      o,
    );
  };
  K.askBoard = (wrong, o = {}) => {
    const opts = { minH: pc ? 58 : 48, center: !pc };
    const list = [
      C.choice(1, m("2x = −2", "1.05em"), "base", "", opts),
      wrong
        ? C.choice(2, m("2x = 26", "1.05em"), "no", "", {
            ...opts,
            center: false,
            note: pc
              ? "이항할 때 부호 — 왼쪽의 14를 없애려면 오른쪽에서도 똑같이 빼야 해요."
              : "",
          })
        : C.choice(2, m("2x = 26", "1.05em"), "base", "", opts),
      C.choice(3, m("2x = −4", "1.05em"), "base", "", opts),
      C.choice(4, m("2x = −3", "1.05em"), "base", "", opts),
    ];
    return C.board(
      [
        C.label(
          wrong ? "한 번 더 골라 보세요" : "다음 줄을 골라요",
          "풀이 순서",
        ),
        C.prompt("다음 줄은?", pc ? {} : { mb: 6 }),
        el(
          "div",
          `display:grid; grid-template-columns:${pc ? "minmax(0, 1fr)" : "repeat(2, minmax(0, 1fr))"}; gap:8px`,
          list,
        ),
        el(
          "div",
          `margin-top:auto; padding-top:${pc ? 10 : 6}px; display:flex`,
          C.quiet(),
        ),
      ],
      o,
    );
  };

  /* ── 한 판 끝 ───────────────────────────────────────────────────────── */
  K.statChip = (html) =>
    el(
      "span",
      `padding:4px 9px; border-radius:6px; background:${T.neutral}; color:${T.ink}; font-size:12px; font-weight:700;
       white-space:nowrap`,
      html,
    );
  K.said = (mine, right) =>
    el(
      "div",
      "display:flex; flex-wrap:wrap; gap:6px 12px; font-size:12.5px; font-weight:700",
      [
        el("span", `color:${T.noInk}`, `내 답 ${mine}`),
        el("span", `color:${T.okInk}`, `정답 ${right}`),
      ],
    );
  K.reviewItem = (it) =>
    el(
      "div",
      `display:grid; gap:4px; padding:${pc ? "14px 16px" : "11px 13px"}; border-radius:12px;
       background:${pc ? T.wash : "#fff"}; border:1px solid ${pc ? T.line : T.track}`,
      [
        el(
          "div",
          `font-size:${pc ? "15.5px" : "14.5px"}; font-weight:700`,
          it.text,
        ),
        K.said(it.mine, it.right),
        el("div", `color:${T.muted}; font-size:13px`, it.why),
      ],
    );
  /** 기록 옆 자리 — 길잡이의 «마침» 자세(이미 있는 그림) */
  K.endSide = () => guidePic("done", pc ? 132 : 92);
  K.scoreCard = (p) =>
    el(
      "div",
      `display:flex; align-items:center; justify-content:space-between; gap:10px; padding:14px 16px;
       background:#fff; border:1px solid ${T.track}; border-radius:14px`,
      [
        el("div", "min-width:0", [
          el(
            "div",
            `color:${T.accent}; font-size:12px; font-weight:700`,
            p.eyebrow,
          ),
          el("div", "display:flex; align-items:baseline; gap:8px", [
            el(
              "b",
              "font-size:40px; font-weight:800; letter-spacing:-1px; line-height:1.25; font-variant-numeric:tabular-nums",
              p.big,
            ),
            el("span", `color:${T.muted}; font-size:15px`, p.unit),
          ]),
          el(
            "div",
            "display:flex; flex-wrap:wrap; gap:6px; margin-top:6px",
            p.chips.map(K.statChip),
          ),
        ]),
        K.endSide(),
      ],
    );
  K.end = (p) =>
    pc
      ? [
          el(
            "div",
            `box-sizing:border-box; padding:36px 48px; background:#fff; border:1px solid ${T.track}; border-radius:16px`,
            [
              el(
                "div",
                "display:flex; justify-content:space-between; align-items:flex-start; gap:24px",
                [
                  el("div", "min-width:0", [
                    el(
                      "div",
                      `color:${T.accent}; font-size:13px; font-weight:700; margin-bottom:4px`,
                      p.eyebrow,
                    ),
                    el(
                      "h2",
                      "margin:0 0 14px; font-size:34px; line-height:1.45; letter-spacing:-0.04em",
                      p.title,
                    ),
                    el(
                      "div",
                      "display:flex; align-items:baseline; flex-wrap:wrap; gap:8px 12px",
                      [
                        el(
                          "strong",
                          "font-size:36px; font-weight:700; line-height:1.2; font-variant-numeric:tabular-nums",
                          p.big,
                        ),
                        el("small", `color:${T.muted}; font-size:20px`, p.unit),
                      ],
                    ),
                    el(
                      "div",
                      "display:flex; flex-wrap:wrap; gap:8px; margin-top:14px",
                      p.chips.map(K.statChip),
                    ),
                  ]),
                  K.endSide(),
                ],
              ),
              el(
                "div",
                `margin:26px 0 10px; color:${T.muted}; font-size:13px; font-weight:700`,
                p.listTitle,
              ),
              el(
                "div",
                `display:grid; grid-template-columns:${FLOW(420)}; gap:12px`,
                p.items.map(K.reviewItem),
              ),
              el(
                "div",
                "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-top:26px",
                [
                  el("span", `color:${T.muted}; font-size:13px`, p.note),
                  el("div", "display:flex; gap:10px", [
                    K.button(p.buttons[1], {
                      wide: false,
                      soft: true,
                      minW: 150,
                    }),
                    K.button(p.buttons[0], { wide: false, enter: true }),
                  ]),
                ],
              ),
            ],
          ),
        ]
      : [
          K.scoreCard(p),
          el(
            "div",
            `margin:12px 2px 6px; color:${T.muted}; font-size:13px; font-weight:700`,
            p.listTitle,
          ),
          el("div", "display:grid; gap:8px", p.items.map(K.reviewItem)),
          el(
            "div",
            "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-top:12px",
            [K.button(p.buttons[0]), K.button(p.buttons[1], { soft: true })],
          ),
          K.note(p.note),
        ];

  /* ── 오락실 목록 ────────────────────────────────────────────────────── */
  K.thumb = (letter) =>
    el(
      "div",
      `flex:none; display:grid; place-items:center; width:56px; height:56px; border-radius:10px; background:${T.soft}`,
      glyph(letter),
    );
  K.start = () =>
    el(
      "button",
      `flex:none; min-height:44px; min-width:64px; padding:0 14px; border:0; border-radius:10px; background:${T.soft};
       color:${T.accentDeep}; font-family:inherit; font-size:14px; font-weight:700`,
      "시작",
      { type: "button" },
    );
  K.gameCard = (letter) => {
    const g = GAMES[letter];
    return pc
      ? el(
          "div",
          `display:flex; flex-direction:column; gap:10px; box-sizing:border-box; min-width:0; padding:20px; background:#fff;
           border:1px solid #dee4ea; border-radius:20px; box-shadow:0 6px 24px rgb(32 54 83 / 5%)`,
          [
            K.thumb(letter),
            el("div", "flex:1", [
              el("div", "font-size:18px; font-weight:750", g.title),
              el("div", `color:${T.muted}; font-size:13px`, g.what),
              el(
                "div",
                `color:${T.muted}; font-size:13px`,
                `${g.best} ${ex()}`,
              ),
            ]),
            el(
              "button",
              `min-height:48px; border:0; border-radius:13px; background:#edf2ff; color:#345ebd; font-family:inherit;
               font-size:14px; font-weight:750`,
              "시작",
              { type: "button" },
            ),
          ],
        )
      : el(
          "div",
          `display:flex; align-items:center; gap:12px; padding:10px 12px; background:#fff; border:1px solid ${T.track};
           border-radius:14px`,
          [
            K.thumb(letter),
            el("div", "flex:1; min-width:0", [
              el("div", "font-size:15px; font-weight:700", g.title),
              el("div", `color:${T.muted}; font-size:12px`, g.what),
              el("div", `color:${T.muted}; font-size:12px`, g.best),
            ]),
            K.start(),
          ],
        );
  };
  K.opened = () =>
    el(
      "div",
      `display:flex; align-items:center; gap:8px; padding:9px 12px; margin-bottom:${pc ? 16 : 10}px; border-radius:10px;
       background:${T.doneBg}; color:${T.done}; font-size:13px; font-weight:700`,
      [
        icon(I.check, 18),
        el("span", "", "오늘 학습 10 / 10 문제 · 오락실이 열렸어요"),
      ],
    );
  K.lobbyHead = () => [
    el(
      "div",
      `color:${T.accent}; font-size:${pc ? 13 : 12}px; font-weight:700; margin-top:4px`,
      "배운 개념으로 한 판",
    ),
    el(
      "h1",
      pc
        ? "margin:0; font-size:38px; font-weight:750; line-height:1.25; letter-spacing:-1.52px"
        : "margin:0; font-size:24px; line-height:1.3; letter-spacing:-0.5px",
      "오락실",
    ),
    el(
      "p",
      `margin:2px 0 ${pc ? 14 : 10}px; color:${T.muted}; font-size:${pc ? 15 : 13}px`,
      "한 판은 3분 안팎이에요. 틀린 것은 끝나고 까닭과 함께 다시 봐요.",
    ),
  ];
  K.gameList = () =>
    el(
      "div",
      pc
        ? "display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:16px"
        : "display:grid; gap:8px",
      ["A", "B", "C", "D", "E"].map(K.gameCard),
    );
  K.lobby = () => [...K.lobbyHead(), K.opened(), K.gameList()];
  return K;
};

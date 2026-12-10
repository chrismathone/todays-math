/**
 * 수학 오락실 Hi-fi — 옷 다섯 벌. 한 벌은 바탕 조각(base.mjs)에서 달라지는 것만 덮어쓴다.
 *   H1 넘김책 한 장 · H2 칠판 교실 · H3 테마 세계 · H4 전광판 · H5 게임 간판
 * 색은 전부 이미 있는 값이다 — 학습 토큰(--learn-*) · 칠판의 분필 색 · 옆 메뉴 남색.
 */
import { T, el, icon, I, ex, asset, pic, artSlot, FLOW } from "./kit.mjs";
import { baseKit, CHALK, GAMES, THEME, glyph, guidePic } from "./base.mjs";

const LETTERS = ["A", "B", "C", "D", "E"];

/* ══ H2 · 칠판 교실 ═════════════════════════════════════════════════════ */
const PAPER = "#f6f4ef"; // stepwise.module.css --bg
const h2 = (pc) => {
  const K = baseKit(pc);
  const C = K.chalk;
  K.pageBg = () => PAPER;
  K.sheet = (kids, o = {}) =>
    C.board(kids, {
      pad: pc ? "16px 20px 18px" : "11px 12px 12px",
      tray: pc && !o.noTray,
      style: o.style,
    });
  K.head = (chipText, unit, extra = "") => [
    C.label(chipText, [unit, ...[].concat(extra)].filter(Boolean).join(" · ")),
  ];
  K.statement = (text, o = {}) =>
    C.prompt(text, { minH: o.minH ?? (pc ? 96 : 112) });
  K.ask = (text, o = {}) =>
    C.text(text, { size: pc ? "21px" : "18px", minH: o.minH, mb: 14 });
  K.hint = (left, tone = "accent", right = "아직 모르겠어요") =>
    C.hint(left, right !== "", tone === "accent" ? CHALK.tag : CHALK.accent);
  K.choice = (n, label, state = "base", tag = "", o = {}) =>
    C.choice(n, label, state, tag, {
      minH: o.minH ? Math.min(o.minH, pc ? 70 : 66) : undefined,
      center: !o.left,
    });
  K.why = (label, body) => C.feedback(label, body);
  const baseAction = K.action;
  K.action = (label, o = {}) =>
    pc
      ? el(
          "div",
          `display:flex; justify-content:flex-end; align-items:center; flex-wrap:wrap; gap:12px; margin-top:${o.mt ?? 14}px`,
          [
            o.hint
              ? el("span", `color:${CHALK.dim}; font-size:12px`, o.hint)
              : "",
            K.button(label, { wide: false, enter: true }),
          ],
        )
      : baseAction(label, o);
  K.cell = (ch, state) =>
    el(
      "span",
      `display:inline-block; box-sizing:border-box; width:1.5em; height:1.55em; margin:0 1.5px; border-radius:6px;
       text-align:center; line-height:1.45em; vertical-align:-0.32em; font-weight:700; ${
         state === "typed"
           ? `border:2px solid ${CHALK.ink}; color:${CHALK.ink}`
           : state === "ok"
             ? `border:2px solid ${CHALK.accent}; color:${CHALK.accent}`
             : `border:2px dashed ${CHALK.tag}; color:${CHALK.tag}`
       }`,
      ch,
    );
  K.caret = () =>
    el(
      "span",
      `display:inline-block; width:2px; height:1.2em; margin-left:1px; background:${CHALK.accent}; vertical-align:-0.22em`,
    );
  K.sentence = (html, o = {}) =>
    C.text(html, { size: pc ? "24px" : "19px", lh: 2, minH: o.minH, mb: 8 });

  /* C — 판이 칠판이다. 칸은 분필 상자 */
  const TILE = {
    line: `background:${CHALK.accent}; border:2px solid ${CHALK.accent}; color:#2a3a14`,
    done: `border:2px solid ${CHALK.ink}; color:${CHALK.ink}`,
    again: `border:2px dashed ${CHALK.accent}; color:${CHALK.accent}`,
    todo: `border:2px dashed ${CHALK.dash}; color:${CHALK.dim}`,
    open: `border:2px solid ${CHALK.tag}; color:${CHALK.ink}; box-shadow:0 0 0 3px rgb(173 223 255 / 30%)`,
  };
  K.tile = (n, term, state, o = {}) =>
    el(
      "div",
      `box-sizing:border-box; min-width:0; min-height:${o.h ?? (pc ? 88 : 80)}px; padding:${pc ? "9px 10px" : "7px 8px"};
       border-radius:10px; display:flex; flex-direction:column; justify-content:space-between; ${TILE[state]}`,
      [
        el(
          "div",
          "display:flex; justify-content:space-between; align-items:center; min-height:16px; font-size:11px; font-weight:800",
          [
            el("span", "", String(n)),
            state === "open"
              ? el("span", `color:${CHALK.tag}`, "열림")
              : K.tileMark(state),
          ],
        ),
        el(
          "div",
          `font-size:${pc ? "15px" : "13px"}; font-weight:700; line-height:1.3`,
          term,
        ),
      ],
    );
  K.tiles = (list) =>
    C.board(
      [
        C.label("오늘 복습 12칸", "한 줄을 다 뒤집으면 줄 완성"),
        el(
          "div",
          `display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:${pc ? 9 : 7}px`,
          list.map(([term, state], i) => K.tile(i + 1, term, state)),
        ),
      ],
      { tray: pc, pad: pc ? "13px 14px 14px" : "10px 10px 11px" },
    );
  K.legend = () => {
    const item = (style, text) =>
      el("span", "display:inline-flex; align-items:center; gap:6px", [
        el(
          "span",
          `width:18px; height:12px; border-radius:3px; box-sizing:border-box; background:${CHALK.base}; ${style}`,
        ),
        el("span", "", text),
      ]);
    return el(
      "div",
      `display:flex; flex-wrap:wrap; gap:6px 16px; margin-top:10px; color:${T.muted}; font-size:12px; font-weight:600`,
      [
        item(`background:${CHALK.accent}`, "완성한 줄"),
        item(`border:2px solid ${CHALK.ink}`, "뒤집은 칸"),
        item(`border:2px dashed ${CHALK.accent}`, "다시 볼 칸"),
        item(`border:2px dashed ${CHALK.dash}`, "아직"),
      ],
    );
  };

  /* D — 하늘이 칠판이다. 방울은 분필 알약 */
  const DROP = {
    base: `border:2px dashed ${CHALK.dash}; color:${CHALK.ink}`,
    target: `border:2px solid ${CHALK.accent}; color:${CHALK.accent}; box-shadow:0 0 0 3px rgb(255 223 134 / 22%)`,
    wrong: `border:2px solid ${CHALK.accent}; color:${CHALK.dim}`,
  };
  K.drop = (text, left, top, state = "base") =>
    el(
      "span",
      `position:absolute; left:${typeof left === "number" ? `${Math.max(left - 14, 4)}px` : left}; top:${Math.round((top - 30) * (pc ? 0.86 : 0.8))}px;
       padding:${pc ? "8px 18px" : "5px 12px"}; border-radius:999px; font-size:${pc ? "17px" : "15px"}; font-weight:700;
       white-space:nowrap; ${DROP[state]}`,
      text,
    );
  K.skyH = pc ? 262 : 250;
  K.sky = (drops, level, o = {}) =>
    el(
      "div",
      `position:relative; height:${o.h ?? K.skyH}px; margin-bottom:${pc ? 12 : 8}px`,
      [
        ...drops,
        el(
          "div",
          `position:absolute; left:0; right:0; bottom:0; height:${8 + level * 11}px; background:rgb(173 223 255 / 14%);
           border-top:2px solid ${CHALK.tag}`,
          el(
            "span",
            `position:absolute; right:8px; top:4px; color:${CHALK.tag}; font-size:11px; font-weight:700`,
            `물 높이 ${level} / 5`,
          ),
        ),
        el("span", "position:absolute; right:0; top:0", ex("예시 식")),
      ],
    );
  /** 산성비 — 하늘과 보기가 한 판이다(분필 글씨는 판 밖에서 안 보인다) */
  const baseStage = K.stage;
  K.stage = (h, kids, o = {}) =>
    o.sky
      ? [
          ...K.hud(h),
          C.board(kids, {
            tray: pc,
            pad: pc ? "14px 18px 16px" : "10px 12px 12px",
          }),
        ]
      : baseStage(h, kids, o);

  /* 한 판 끝 — 기록을 판에 적고 노란 분필로 동그라미, 도장 하나 */
  K.end = (p) => {
    const board = C.board(
      [
        C.label(p.eyebrow, p.title),
        el(
          "div",
          "display:flex; align-items:center; justify-content:space-between; gap:12px",
          [
            el("div", "min-width:0", [
              el("div", "display:flex; align-items:baseline; gap:10px", [
                el(
                  "b",
                  `font-size:${pc ? 48 : 38}px; font-weight:800; letter-spacing:-1px; line-height:1.5`,
                  C.circled(p.big),
                ),
                el("span", `color:${CHALK.dim}; font-size:16px`, p.unit),
              ]),
              el(
                "div",
                `display:flex; flex-wrap:wrap; gap:4px 14px; margin-top:${pc ? 10 : 6}px; color:${CHALK.ink}; font-size:${pc ? 15 : 13}px; font-weight:600`,
                p.chips.map((c) => el("span", "", c)),
              ),
            ]),
            C.stamp(pc ? 124 : 84, "transform:rotate(-8deg)"),
          ],
        ),
      ],
      { tray: pc, pad: pc ? "16px 22px 20px" : "11px 12px 12px" },
    );
    const list = [
      el(
        "div",
        `margin:${pc ? "18px 0 10px" : "12px 2px 6px"}; color:${T.muted}; font-size:13px; font-weight:700`,
        p.listTitle,
      ),
      el(
        "div",
        `display:grid; grid-template-columns:${pc ? FLOW(420) : "minmax(0, 1fr)"}; gap:${pc ? 12 : 8}px`,
        p.items.map(K.reviewItem),
      ),
    ];
    return pc
      ? [
          board,
          ...list,
          el(
            "div",
            "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-top:20px",
            [
              el("span", `color:${T.muted}; font-size:13px`, p.note),
              el("div", "display:flex; gap:10px", [
                K.button(p.buttons[1], { wide: false, soft: true, minW: 150 }),
                K.button(p.buttons[0], { wide: false, enter: true }),
              ]),
            ],
          ),
        ]
      : [
          board,
          ...list,
          el(
            "div",
            "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-top:12px",
            [K.button(p.buttons[0]), K.button(p.buttons[1], { soft: true })],
          ),
          K.note(p.note),
        ];
  };
  K.thumb = (letter) => C.mini(glyph(letter, CHALK.ink), 56);
  return K;
};

/* ══ H3 · 테마 세계 ═════════════════════════════════════════════════════ */
const h3 = (pc) => {
  const K = baseKit(pc);
  /** 그림 면 — 학원 테마 판 그림. 글자는 그림에 바로 올리지 않고 받침 위에만(§8.24) */
  const scene = (h, kids, o = {}) =>
    el(
      "div",
      `position:relative; box-sizing:border-box; height:${h}px; overflow:hidden;
       background:${T.soft} url(${asset(THEME.board)}) ${o.pos ?? "center"} / ${o.size ?? "cover"}; ${o.style ?? ""}`,
      kids,
    );
  const pad = (kids, style = "") =>
    el(
      "div",
      `box-sizing:border-box; padding:4px 10px; border-radius:10px; background:rgb(255 255 255 / 88%); ${style}`,
      kids,
    );
  /** 탈것 — 오른쪽으로 가는 모습은 왼쪽 그림을 뒤집어 쓴다(§8.24) */
  const rider = (size, style) =>
    pic(
      THEME.riderPic,
      size,
      size,
      `position:absolute; transform:scaleX(-1); ${style}`,
    );
  const bandH = pc ? 104 : 78;
  /** 자르는 자리 — 판 그림의 화살표(높이 11.5 ~ 15%)가 안 걸리게 위쪽만 쓴다 */
  const CROP = {
    band: pc ? ["center top", "cover"] : ["center top", "220%"],
    lobby: pc ? ["center 1%", "130%"] : ["center top", "250%"],
    end: pc ? ["center top", "140%"] : ["center top", "360%"],
  };
  K.band = (h, o = {}) => {
    const size = pc ? 46 : 36;
    const inset = pc ? 22 : 14;
    return scene(
      bandH,
      [
        pad(
          [
            el("span", "font-size:13px; font-weight:800", h.game),
            h.combo ? K.pill(h.combo) : "",
          ],
          `position:absolute; left:${pc ? 14 : 8}px; top:${pc ? 12 : 8}px; display:flex; align-items:center; gap:8px`,
        ),
        pad(
          el("span", `color:${T.muted}; font-size:13px`, K.count(h)),
          `position:absolute; right:${pc ? 14 : 8}px; top:${pc ? 12 : 8}px`,
        ),
        h.pct != null
          ? el(
              "div",
              `position:absolute; left:${inset}px; right:${inset}px; bottom:${pc ? 12 : 8}px; height:5px; border-radius:10px;
               background:rgb(255 255 255 / 78%)`,
              [
                el(
                  "div",
                  `width:${h.pct}%; height:100%; border-radius:10px; background:${T.accent}`,
                ),
                h.ghost
                  ? el(
                      "div",
                      `position:absolute; left:${h.ghost.pct}%; top:-4px; width:2px; height:13px; background:${T.ink}`,
                    )
                  : "",
              ],
            )
          : "",
        h.pct != null
          ? rider(
              size,
              `left:calc(${inset}px + (100% - ${inset * 2}px) * ${h.pct / 100} - ${size / 2}px); bottom:${pc ? 16 : 11}px`,
            )
          : "",
        h.ghost
          ? pad(
              el(
                "span",
                `color:${T.muted}; font-size:11px; font-weight:700`,
                `${h.ghost.label} ${ex()}`,
              ),
              `position:absolute; left:calc(${inset}px + (100% - ${inset * 2}px) * ${h.ghost.pct / 100} + 8px); bottom:${pc ? 22 : 17}px; padding:1px 8px`,
            )
          : "",
      ],
      { ...o, pos: CROP.band[0], size: CROP.band[1] },
    );
  };
  K.stage = (h, kids, o = {}) => {
    if (o.sky) return [K.hudLine(h), K.miss(h.misses), ...kids];
    if (o.bare)
      return [
        K.band(h, {
          style: `border:1px solid ${T.control}; border-radius:14px; margin-bottom:10px`,
        }),
        ...kids,
      ];
    return [
      el(
        "div",
        `box-sizing:border-box; background:#fff; border:1px solid ${T.control}; border-bottom:5px solid ${T.control};
         border-radius:14px; overflow:hidden`,
        [
          K.band(h),
          el(
            "div",
            `padding:${o.pad ?? (pc ? "20px 32px 28px" : "12px 18px 18px")}`,
            [h.time ? K.timeBand(h.time) : "", ...kids],
          ),
        ],
      ),
    ];
  };
  /* C — 판이 테마 그림 위에 선다. 칸은 받침: 아직 흰 반투명 · 뒤집음 연초록 · 열림 파랑 */
  const TILE = {
    line: `background:${T.done}; border:2px solid ${T.done}; color:#fff`,
    done: `background:rgb(233 245 238 / 94%); border:2px solid #9fd2b8; color:${T.okInk}`,
    again: `background:rgb(255 244 223 / 95%); border:2px solid #e9c583; color:${T.warn}`,
    todo: `background:rgb(255 255 255 / 88%); border:2px solid rgb(255 255 255 / 88%); color:${T.ink}`,
    open: `background:#fff; border:2px solid ${T.accent}; color:${T.ink}; box-shadow:0 0 0 4px rgb(191 219 254 / 90%)`,
  };
  K.tile = (n, term, state, o = {}) =>
    el(
      "div",
      `box-sizing:border-box; min-width:0; min-height:${o.h ?? (pc ? 100 : 86)}px; padding:${pc ? "10px 11px" : "8px 9px"};
       border-radius:12px; display:flex; flex-direction:column; justify-content:space-between; ${TILE[state]}`,
      [
        el(
          "div",
          "display:flex; justify-content:space-between; align-items:center; min-height:16px; font-size:11px; font-weight:800",
          [el("span", "", String(n)), K.tileMark(state)],
        ),
        el(
          "div",
          `font-size:${pc ? "15px" : "13px"}; font-weight:700; line-height:1.3`,
          term,
        ),
      ],
    );
  K.tiles = (list) =>
    el(
      "div",
      `box-sizing:border-box; padding:${pc ? 12 : 9}px; border:1px solid ${T.control}; border-radius:14px;
       background:${T.soft} url(${asset(THEME.board)}) center / 240%`,
      el(
        "div",
        `display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:${pc ? 10 : 8}px`,
        list.map(([term, state], i) => K.tile(i + 1, term, state)),
      ),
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
        item(`background:${T.done}`, "완성한 줄"),
        item(`background:${T.doneBg}; border:1px solid #9fd2b8`, "뒤집은 칸"),
        item(`background:${T.warnBg}; border:1px solid #e9c583`, "다시 볼 칸"),
        item(`background:#fff; border:1px solid ${T.track}`, "아직"),
      ],
    );
  };
  /* D — 하늘이 곧 테마 그림이다 */
  K.skyBg = () =>
    `background:${T.soft} url(${asset(THEME.board)}) ${pc ? "center 66% / 150%" : "center / 175%"}; border:1px solid ${T.control}`;
  K.water = (level) =>
    el(
      "div",
      `position:absolute; left:0; right:0; bottom:0; height:${10 + level * 14}px; background:rgb(59 130 246 / 34%);
       border-top:2px solid ${T.accent}`,
      pad(
        el("span", "font-size:11px; font-weight:700", `물 높이 ${level} / 5`),
        "position:absolute; right:8px; top:6px; padding:1px 8px",
      ),
    );
  /* 틀린 순간 — 길잡이의 «다시» 자세가 까닭 옆에 선다 */
  const baseWhy = K.why;
  K.why = (label, body, o = {}) =>
    o.wrong
      ? el(
          "div",
          "display:flex; align-items:flex-end; gap:10px; margin-top:12px",
          [
            guidePic("again", pc ? 100 : 84),
            el("div", "flex:1; min-width:0", baseWhy(label, body, { mt: 0 })),
          ],
        )
      : baseWhy(label, body, o);
  /* 한 판 끝 — 탈것이 끝 섬에 닿고 길잡이가 맞이한다 */
  K.end = (p) => {
    const h = pc ? 190 : 150;
    const hero = scene(
      h,
      [
        pad(
          [
            el(
              "div",
              `color:${T.accent}; font-size:12px; font-weight:700`,
              `${p.eyebrow} · ${p.title}`,
            ),
            el("div", "display:flex; align-items:baseline; gap:8px", [
              el(
                "b",
                `font-size:${pc ? 44 : 36}px; font-weight:800; letter-spacing:-1px; line-height:1.25; font-variant-numeric:tabular-nums`,
                p.big,
              ),
              el("span", `color:${T.muted}; font-size:15px`, p.unit),
            ]),
          ],
          `position:absolute; left:${pc ? 20 : 10}px; top:${pc ? 18 : 10}px; padding:8px 14px 6px; border-radius:14px`,
        ),
        rider(pc ? 64 : 46, `right:${pc ? 190 : 108}px; top:${pc ? 16 : 10}px`),
        el(
          "div",
          `position:absolute; right:${pc ? 28 : 8}px; bottom:0`,
          guidePic("done", pc ? 150 : 104),
        ),
      ],
      {
        style: `border:1px solid ${T.control}; border-radius:14px`,
        pos: CROP.end[0],
        size: CROP.end[1],
      },
    );
    const chips = el(
      "div",
      `display:flex; flex-wrap:wrap; gap:6px; margin-top:${pc ? 14 : 10}px`,
      p.chips.map(K.statChip),
    );
    const list = [
      el(
        "div",
        `margin:${pc ? "18px 0 10px" : "12px 2px 6px"}; color:${T.muted}; font-size:13px; font-weight:700`,
        p.listTitle,
      ),
      el(
        "div",
        `display:grid; grid-template-columns:${pc ? FLOW(420) : "minmax(0, 1fr)"}; gap:${pc ? 12 : 8}px`,
        p.items.map(K.reviewItem),
      ),
    ];
    return pc
      ? [
          hero,
          chips,
          ...list,
          el(
            "div",
            "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-top:20px",
            [
              el("span", `color:${T.muted}; font-size:13px`, p.note),
              el("div", "display:flex; gap:10px", [
                K.button(p.buttons[1], { wide: false, soft: true, minW: 150 }),
                K.button(p.buttons[0], { wide: false, enter: true }),
              ]),
            ],
          ),
        ]
      : [
          hero,
          chips,
          ...list,
          el(
            "div",
            "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-top:12px",
            [K.button(p.buttons[0]), K.button(p.buttons[1], { soft: true })],
          ),
          K.note(p.note),
        ];
  };
  /* 목록 — 그림 면 머리 + 섬 하나씩 */
  const ISLAND = {
    A: "0% 0%",
    B: "33.3% 0%",
    C: "66.6% 0%",
    D: "100% 0%",
    E: "100% 33.3%",
  };
  K.thumb = (letter) =>
    el(
      "div",
      `flex:none; display:grid; place-items:center; width:${pc ? 84 : 56}px; height:${pc ? 84 : 56}px; border-radius:12px;
       background:${T.soft} url(${asset(THEME.board)}) ${ISLAND[letter]} / 400%`,
      el(
        "span",
        `display:grid; place-items:center; min-width:${pc ? 46 : 40}px; height:${pc ? 30 : 26}px; padding:0 4px; box-sizing:border-box;
         border-radius:8px; background:rgb(255 255 255 / 88%)`,
        glyph(letter, "#405a80"),
      ),
    );
  K.lobbyHead = () => [
    scene(
      pc ? 176 : 104,
      [
        pad(
          [
            el(
              "div",
              `color:${T.accent}; font-size:${pc ? 13 : 12}px; font-weight:700`,
              "배운 개념으로 한 판",
            ),
            el(
              "h1",
              pc
                ? "margin:0; font-size:38px; font-weight:750; line-height:1.25; letter-spacing:-1.52px"
                : "margin:0; font-size:24px; line-height:1.3; letter-spacing:-0.5px",
              "오락실",
            ),
          ],
          `position:absolute; left:${pc ? 22 : 12}px; top:${pc ? 22 : 14}px; padding:${pc ? "10px 18px 12px" : "6px 12px 8px"}; border-radius:14px`,
        ),
        rider(
          pc ? 70 : 44,
          `left:${pc ? "46%" : "50%"}; top:${pc ? 20 : 12}px`,
        ),
        el(
          "div",
          `position:absolute; right:${pc ? 36 : 10}px; bottom:0`,
          guidePic("guide", pc ? 170 : 100),
        ),
      ],
      {
        style: `border:1px solid ${T.control}; border-radius:${pc ? 20 : 14}px; margin:4px 0 ${pc ? 14 : 10}px`,
        pos: CROP.lobby[0],
        size: CROP.lobby[1],
      },
    ),
    el(
      "p",
      `margin:0 0 ${pc ? 14 : 10}px; color:${T.muted}; font-size:${pc ? 15 : 13}px`,
      "한 판은 3분 안팎이에요. 틀린 것은 끝나고 까닭과 함께 다시 봐요.",
    ),
  ];
  return K;
};

/* ══ H4 · 전광판 ════════════════════════════════════════════════════════ */
const h4 = (pc) => {
  const K = baseKit(pc);
  const N = {
    bg: T.nav,
    ink: "#fff",
    muted: T.onNavMuted,
    cell: "rgb(255 255 255 / 16%)",
    edge: "rgb(255 255 255 / 30%)",
  };
  K.strip = () => "";
  K.skyH = pc ? 348 : 330;
  const digits = (text, size) =>
    el(
      "b",
      `font-size:${size}px; font-weight:800; font-variant-numeric:tabular-nums; letter-spacing:-0.5px; line-height:1.1`,
      text,
    );
  /** 문항 수만큼의 칸 — 지난 칸 흰색 · 지금 칸 파랑 · 틀린 칸 빨강 */
  const segs = (total, at, wrongAt = [], doneAll = false) =>
    el(
      "div",
      `display:grid; grid-template-columns:repeat(${total}, minmax(0, 1fr)); gap:${pc ? 5 : 3}px`,
      Array.from({ length: total }, (_, i) =>
        el(
          "span",
          `height:${pc ? 8 : 7}px; border-radius:2px; background:${
            wrongAt.includes(i + 1)
              ? T.noEdge
              : doneAll || i + 1 < at
                ? "#fff"
                : i + 1 === at
                  ? T.accent
                  : N.cell
          }`,
        ),
      ),
    );
  const plate = (text) =>
    el(
      "span",
      `padding:1px 8px; border:1px solid ${N.edge}; border-radius:6px; color:#fff; font-size:12px; font-weight:800; white-space:nowrap`,
      text,
    );
  K.panel = (h, style = "") =>
    el(
      "div",
      `box-sizing:border-box; padding:${pc ? "12px 24px 14px" : "9px 14px 11px"}; background:${N.bg}; color:${N.ink}; ${style}`,
      [
        el(
          "div",
          "display:flex; align-items:center; justify-content:space-between; gap:10px; min-height:22px",
          [
            el("div", "display:flex; align-items:center; gap:8px", [
              el(
                "span",
                `color:${N.muted}; font-size:${pc ? 13 : 12}px; font-weight:700`,
                h.game,
              ),
              h.combo ? plate(h.combo) : "",
            ]),
            h.time
              ? el(
                  "div",
                  `display:flex; align-items:center; gap:8px; width:${pc ? 300 : 132}px`,
                  [
                    el(
                      "span",
                      `color:${N.muted}; font-size:11.5px; font-weight:700; white-space:nowrap`,
                      "연속 시간",
                    ),
                    el(
                      "div",
                      `flex:1; height:6px; border-radius:3px; background:${N.cell}; overflow:hidden`,
                      el(
                        "div",
                        `width:${h.time.pct}%; height:100%; background:${T.line}`,
                      ),
                    ),
                  ],
                )
              : "",
          ],
        ),
        el(
          "div",
          `display:flex; align-items:baseline; justify-content:space-between; gap:10px; margin:${pc ? "4px 0 10px" : "2px 0 7px"}`,
          [
            el("div", "display:flex; align-items:baseline; gap:8px", [
              h.lead
                ? el("span", `color:${N.muted}; font-size:13px`, h.lead.trim())
                : "",
              digits(h.clock ? h.now : h.now.padStart(2, "0"), pc ? 40 : 30),
              h.rest
                ? el(
                    "span",
                    `color:${N.muted}; font-size:${pc ? 16 : 14}px`,
                    h.rest,
                  )
                : "",
            ]),
            h.ghost
              ? el(
                  "span",
                  `color:${N.muted}; font-size:12px`,
                  `${h.ghost.label} ${ex()}`,
                )
              : h.misses != null
                ? el(
                    "span",
                    `color:${N.muted}; font-size:12px`,
                    `놓친 방울 ${el("b", "color:#fff", String(h.misses))} / 5`,
                  )
                : "",
          ],
        ),
        h.total
          ? segs(h.total, h.at, h.wrong ? [h.at] : [])
          : segs(
              5,
              0,
              Array.from({ length: h.misses ?? 0 }, (_, i) => i + 1),
            ),
      ],
    );
  K.stage = (h, kids, o = {}) =>
    o.bare
      ? [K.panel(h, "border-radius:14px; margin-bottom:10px"), ...kids]
      : [
          el("div", "border-radius:14px; overflow:hidden", [
            K.panel(h),
            el(
              "div",
              `box-sizing:border-box; padding:${o.pad ?? (pc ? "24px 32px 28px" : "14px 18px 18px")}; background:#fff;
               border:1px solid ${T.control}; border-top:0; border-bottom:5px solid ${T.control}; border-radius:0 0 14px 14px`,
              kids,
            ),
          ]),
        ];
  /* 보기 — 두꺼운 자판 단추. 번호는 남색 판 */
  const STATE = {
    base: `border:2px solid ${T.control}; border-bottom-width:5px; background:#fff; color:${T.ink}`,
    picked: `border:2px solid ${T.accent}; border-bottom-width:5px; background:${T.soft}; color:${T.accentDeep}`,
    ok: `border:2px solid #14694e; border-bottom-width:5px; background:${T.done}; color:#fff`,
    no: `border:2px solid ${T.noEdge}; border-bottom-width:5px; background:${T.noBg}; color:${T.noInk}`,
  };
  K.num = (n, state) =>
    el(
      "span",
      `display:grid; place-items:center; flex:0 0 26px; width:26px; height:26px; border-radius:6px;
       background:${state === "ok" ? "#fff" : state === "no" ? T.noInk : T.nav}; color:${state === "ok" ? T.done : "#fff"};
       font-size:13px; font-weight:800; font-variant-numeric:tabular-nums`,
      String(n),
    );
  K.choice = (n, label, state = "base", tag = "", o = {}) =>
    el(
      "button",
      `display:flex; align-items:center; justify-content:${o.left ? "flex-start" : "center"}; gap:10px; position:relative;
       box-sizing:border-box; min-width:0; min-height:${o.minH ?? (pc ? 70 : 72)}px; padding:10px ${o.left ? "16px" : "10px"};
       border-radius:12px; font-family:inherit; font-size:18px; font-weight:800; ${STATE[state]}`,
      [
        K.num(n, state),
        el("span", "min-width:0", label),
        tag ? K.tag(tag, state) : "",
      ],
      { type: "button" },
    );
  /* 한 판 끝 — 큰 점수판 */
  K.end = (p) => {
    const panel = el(
      "div",
      `box-sizing:border-box; padding:${pc ? "26px 32px 28px" : "14px 16px 16px"}; border-radius:14px; background:${N.bg}; color:#fff`,
      [
        el(
          "div",
          `color:${N.muted}; font-size:${pc ? 14 : 12}px; font-weight:700`,
          `${p.eyebrow} · ${p.title}`,
        ),
        el(
          "div",
          `display:flex; align-items:baseline; gap:10px; margin:${pc ? "8px 0 16px" : "4px 0 10px"}`,
          [
            digits(p.big, pc ? 72 : 52),
            el("span", `color:${N.muted}; font-size:16px`, p.unit),
          ],
        ),
        segs(p.total, p.total + 1, p.wrongAt, true),
        el(
          "div",
          `display:flex; flex-wrap:wrap; gap:6px; margin-top:${pc ? 16 : 10}px`,
          p.chips.map(plate),
        ),
      ],
    );
    const list = [
      el(
        "div",
        `margin:${pc ? "18px 0 10px" : "12px 2px 6px"}; color:${T.muted}; font-size:13px; font-weight:700`,
        p.listTitle,
      ),
      el(
        "div",
        `display:grid; grid-template-columns:${pc ? FLOW(420) : "minmax(0, 1fr)"}; gap:${pc ? 12 : 8}px`,
        p.items.map(K.reviewItem),
      ),
    ];
    return pc
      ? [
          panel,
          ...list,
          el(
            "div",
            "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-top:20px",
            [
              el("span", `color:${T.muted}; font-size:13px`, p.note),
              el("div", "display:flex; gap:10px", [
                K.button(p.buttons[1], { wide: false, soft: true, minW: 150 }),
                K.button(p.buttons[0], { wide: false, enter: true }),
              ]),
            ],
          ),
        ]
      : [
          panel,
          ...list,
          el(
            "div",
            "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-top:12px",
            [K.button(p.buttons[0]), K.button(p.buttons[1], { soft: true })],
          ),
          K.note(p.note),
        ];
  };
  /* 목록 — 남색 표 + 내 기록을 숫자판으로 */
  K.thumb = (letter) =>
    el(
      "div",
      `flex:none; display:grid; place-items:center; width:56px; height:56px; border-radius:10px; background:${N.bg}`,
      glyph(letter, "#fff"),
    );
  const record = (letter) => {
    const [label, ...rest] = GAMES[letter].best.split(" ");
    const lead = rest[0] === "최고" ? `${label} 최고` : label;
    const value = (rest[0] === "최고" ? rest.slice(1) : rest).join(" ");
    return el(
      "div",
      `flex:none; display:grid; justify-items:center; min-width:${pc ? 0 : 70}px; padding:5px 10px; border-radius:8px; background:${N.bg}`,
      [
        el("span", `color:${N.muted}; font-size:10.5px; font-weight:700`, lead),
        el(
          "b",
          "color:#fff; font-size:15px; font-weight:800; font-variant-numeric:tabular-nums; white-space:nowrap",
          value,
        ),
      ],
    );
  };
  K.gameCard = (letter) => {
    const g = GAMES[letter];
    return pc
      ? el(
          "div",
          `display:flex; flex-direction:column; gap:10px; box-sizing:border-box; min-width:0; padding:20px; background:#fff;
           border:1px solid #dee4ea; border-radius:20px; box-shadow:0 6px 24px rgb(32 54 83 / 5%)`,
          [
            el(
              "div",
              "display:flex; justify-content:space-between; align-items:flex-start; gap:8px",
              [K.thumb(letter), record(letter)],
            ),
            el("div", "flex:1", [
              el("div", "font-size:18px; font-weight:750", g.title),
              el("div", `color:${T.muted}; font-size:13px`, g.what),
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
          `display:flex; align-items:center; gap:10px; padding:10px 12px; background:#fff; border:1px solid ${T.track};
           border-radius:14px`,
          [
            K.thumb(letter),
            el("div", "flex:1; min-width:0", [
              el("div", "font-size:15px; font-weight:700", g.title),
              el("div", `color:${T.muted}; font-size:12px`, g.what),
            ]),
            record(letter),
            K.start(),
          ],
        );
  };
  return K;
};

/* ══ H5 · 게임 간판 ═════════════════════════════════════════════════════ */
/** 게임마다 한 색 — 전부 이미 있는 값(파랑 · 완료 초록 · 주의 호박 · 옆 메뉴 남색 · 칠판 초록) */
const HUE = {
  A: { bg: T.accentDeep, soft: T.soft, edge: T.line },
  B: { bg: T.done, soft: T.doneBg, edge: "#9fd2b8" },
  C: { bg: T.warn, soft: T.warnBg, edge: "#e9c583" },
  D: { bg: T.nav, soft: "#dfe7f4", edge: "#a9bad6" },
  E: { bg: CHALK.base, soft: "#e6efe9", edge: "#9fb8ac" },
};
const h5 = (pc) => {
  const K = baseKit(pc);
  const C = K.chalk;
  K.strip = () => "";
  K.skyH = pc ? 360 : 348;
  const slotTone = {
    edge: "rgb(255 255 255 / 70%)",
    bg: "rgb(255 255 255 / 14%)",
    ink: "#fff",
    size: "10px",
  };
  /** 작은 그림 — E 는 이미 있는 칠판, 나머지는 그림 자리 */
  const badge = (letter, size) =>
    letter === "E"
      ? C.mini(glyph("E", CHALK.ink), size, { frame: 4 })
      : artSlot("그림", `${size}px`, `${size}px`, "", slotTone);
  K.band = (h, style = "") => {
    const hue = HUE[h.letter];
    return el(
      "div",
      `position:relative; box-sizing:border-box; display:flex; align-items:center; gap:${pc ? 14 : 10}px;
       padding:${pc ? "14px 24px 18px" : "10px 14px 14px"}; background:${hue.bg}; color:#fff; ${style}`,
      [
        badge(h.letter, pc ? 48 : 40),
        el("div", "flex:1; min-width:0", [
          el(
            "div",
            `font-size:${pc ? 18 : 15}px; font-weight:800; letter-spacing:-0.3px`,
            h.game,
          ),
          h.combo
            ? el(
                "span",
                "display:inline-block; margin-top:2px; padding:0 8px; border-radius:999px; background:rgb(255 255 255 / 22%); font-size:11.5px; font-weight:800; line-height:19px",
                h.combo,
              )
            : h.misses != null
              ? ""
              : el(
                  "span",
                  "font-size:11.5px; opacity:.8",
                  GAMES[h.letter].what,
                ),
        ]),
        el("div", "flex:none; text-align:right; white-space:nowrap", [
          h.lead
            ? el("div", "font-size:11.5px; opacity:.85", h.lead.trim())
            : "",
          el("div", "", [
            el(
              "b",
              `font-size:${pc ? 26 : 22}px; font-weight:800; font-variant-numeric:tabular-nums; line-height:1.15`,
              h.now,
            ),
            h.rest
              ? el("span", "font-size:13px; opacity:.85", ` ${h.rest}`)
              : "",
          ]),
          h.misses != null
            ? el(
                "div",
                "font-size:11.5px; opacity:.85",
                `놓친 방울 ${h.misses} / 5`,
              )
            : "",
        ]),
        h.pct != null
          ? el(
              "div",
              "position:absolute; left:0; right:0; bottom:0; height:5px; background:rgb(255 255 255 / 26%)",
              [
                el("div", `width:${h.pct}%; height:100%; background:#fff`),
                h.ghost
                  ? el(
                      "div",
                      `position:absolute; left:${h.ghost.pct}%; top:-5px; width:2px; height:10px; background:#fff`,
                    )
                  : "",
              ],
            )
          : "",
      ],
    );
  };
  K.stage = (h, kids, o = {}) =>
    o.bare
      ? [K.band(h, "border-radius:14px; margin-bottom:10px"), ...kids]
      : [
          el("div", "border-radius:14px; overflow:hidden", [
            K.band(h),
            el(
              "div",
              `box-sizing:border-box; padding:${o.pad ?? (pc ? "22px 32px 28px" : "12px 18px 18px")}; background:#fff;
               border:1px solid ${T.control}; border-top:0; border-bottom:5px solid ${T.control}; border-radius:0 0 14px 14px`,
              [
                h.time ? K.timeBand(h.time, { fill: HUE[h.letter].bg }) : "",
                ...kids,
              ],
            ),
          ]),
        ];
  /* 한 판 끝 — 간판 색 머리 + 큰 그림 자리 */
  K.end = (p) => {
    const hue = HUE[p.letter];
    const head = el(
      "div",
      `display:flex; align-items:center; justify-content:space-between; gap:14px; box-sizing:border-box;
       padding:${pc ? "24px 32px" : "14px 16px"}; border-radius:14px; background:${hue.bg}; color:#fff`,
      [
        el("div", "min-width:0", [
          el(
            "div",
            `font-size:${pc ? 14 : 12}px; font-weight:700; opacity:.9`,
            `${p.eyebrow} · ${p.title}`,
          ),
          el("div", "display:flex; align-items:baseline; gap:10px", [
            el(
              "b",
              `font-size:${pc ? 60 : 44}px; font-weight:800; letter-spacing:-1px; line-height:1.2; font-variant-numeric:tabular-nums`,
              p.big,
            ),
            el("span", "font-size:16px; opacity:.85", p.unit),
          ]),
          el(
            "div",
            `display:flex; flex-wrap:wrap; gap:6px; margin-top:${pc ? 10 : 6}px`,
            p.chips.map((c) =>
              el(
                "span",
                "padding:2px 9px; border-radius:6px; background:rgb(255 255 255 / 20%); font-size:12px; font-weight:700; white-space:nowrap",
                c,
              ),
            ),
          ),
        ]),
        artSlot(
          "그림 자리",
          pc ? "180px" : "96px",
          pc ? "136px" : "96px",
          "",
          slotTone,
        ),
      ],
    );
    const list = [
      el(
        "div",
        `margin:${pc ? "18px 0 10px" : "12px 2px 6px"}; color:${T.muted}; font-size:13px; font-weight:700`,
        p.listTitle,
      ),
      el(
        "div",
        `display:grid; grid-template-columns:${pc ? FLOW(420) : "minmax(0, 1fr)"}; gap:${pc ? 12 : 8}px`,
        p.items.map(K.reviewItem),
      ),
    ];
    return pc
      ? [
          head,
          ...list,
          el(
            "div",
            "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-top:20px",
            [
              el("span", `color:${T.muted}; font-size:13px`, p.note),
              el("div", "display:flex; gap:10px", [
                K.button(p.buttons[1], { wide: false, soft: true, minW: 150 }),
                K.button(p.buttons[0], { wide: false, enter: true }),
              ]),
            ],
          ),
        ]
      : [
          head,
          ...list,
          el(
            "div",
            "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-top:12px",
            [K.button(p.buttons[0]), K.button(p.buttons[1], { soft: true })],
          ),
          K.note(p.note),
        ];
  };
  /* 목록 — 간판 격자. 큰 그림이 위, 이름이 아래 */
  const poster = (letter, h) => {
    const hue = HUE[letter];
    return el(
      "div",
      `display:grid; place-items:center; box-sizing:border-box; height:${h}px; padding:${pc ? 12 : 7}px; background:${hue.bg}`,
      letter === "E"
        ? C.mini(
            el(
              "span",
              `font-family:'Times New Roman', Times, serif; font-size:${pc ? 22 : 16}px; color:${CHALK.ink}; white-space:nowrap`,
              "2<i>x</i> + 14 = 12",
            ),
            pc ? 176 : 150,
            { h: h - (pc ? 24 : 14), frame: pc ? 7 : 5 },
          )
        : artSlot(
            `그림 자리 · ${GAMES[letter].art}`,
            "100%",
            "100%",
            "",
            slotTone,
          ),
    );
  };
  K.gameCard = (letter, wide = false) => {
    const g = GAMES[letter];
    return pc
      ? el(
          "div",
          `display:flex; flex-direction:column; box-sizing:border-box; min-width:0; overflow:hidden; background:#fff;
           border:1px solid #dee4ea; border-radius:20px; box-shadow:0 6px 24px rgb(32 54 83 / 5%)`,
          [
            poster(letter, 150),
            el(
              "div",
              "flex:1; display:flex; flex-direction:column; gap:10px; padding:16px 18px 18px",
              [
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
                  `min-height:48px; border:0; border-radius:13px; background:${HUE[letter].soft}; color:${HUE[letter].bg};
                   font-family:inherit; font-size:14px; font-weight:750`,
                  "시작",
                  { type: "button" },
                ),
              ],
            ),
          ],
        )
      : el(
          "div",
          `display:flex; flex-direction:column; box-sizing:border-box; min-width:0; overflow:hidden; background:#fff;
           border:1px solid ${T.track}; border-radius:14px; ${wide ? "grid-column:1 / -1;" : ""}`,
          [
            poster(letter, 78),
            el(
              "div",
              "display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 8px 7px 10px",
              [
                el("div", "min-width:0", [
                  el("div", "font-size:14px; font-weight:800", g.title),
                  el(
                    "div",
                    `color:${T.muted}; font-size:11.5px`,
                    wide ? `${g.what} · ${g.best}` : g.what,
                  ),
                  wide
                    ? ""
                    : el("div", `color:${T.muted}; font-size:11.5px`, g.best),
                ]),
                el(
                  "button",
                  `flex:none; min-height:44px; min-width:52px; padding:0 10px; border:0; border-radius:10px;
                   background:${HUE[letter].soft}; color:${HUE[letter].bg}; font-family:inherit; font-size:13px; font-weight:800`,
                  "시작",
                  { type: "button" },
                ),
              ],
            ),
          ],
        );
  };
  K.gameList = () =>
    el(
      "div",
      pc
        ? "display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:16px"
        : "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px",
      LETTERS.map((letter) => K.gameCard(letter, letter === "E")),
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
        ? "margin:0 0 12px; font-size:38px; font-weight:750; line-height:1.25; letter-spacing:-1.52px"
        : "margin:0 0 8px; font-size:24px; line-height:1.3; letter-spacing:-0.5px",
      "오락실",
    ),
  ];
  return K;
};

/* ══ 다섯 벌 ════════════════════════════════════════════════════════════ */
export const SKINS = [
  {
    id: "h1",
    code: "H1",
    name: "넘김책 한 장",
    line: "지금 풀이 화면 그대로 — 공부하던 책의 다음 장",
    uses: "문제지 틀 · 학원 테마 머리띠(§8.25) · 길잡이의 «마침» 자세",
    needs: "없음",
    diff: [
      "놀이 면은 지금 문제지와 같은 흰 종이입니다(테마 머리띠 · 아래 두꺼운 테두리).",
      "게임다운 것은 위 줄의 «연속 정답» 알약과 «연속 시간» 띠뿐입니다. 가장 차분합니다.",
      "목록의 표는 그림이 아니라 그 게임이 쓰는 글자입니다(○ × · ㅅㄱ · 9×6).",
      "한 판 끝에만 길잡이가 섭니다.",
    ],
    kit: (pc) => baseKit(pc),
  },
  {
    id: "h2",
    code: "H2",
    name: "칠판 교실",
    line: "다섯 게임이 모두 칠판 앞 — 단계별 풀이와 한 벌",
    uses: "단계별 풀이의 칠판(면 · 나무 틀 · 받침 · 분필 색) · «참 잘했어요» 도장",
    needs: "없음",
    diff: [
      "문장 · 낱말 칸 · 복습판 · 빗방울이 전부 분필로 적힙니다. 보기는 분필 점선 상자입니다.",
      "틀린 보기는 분필 줄 하나, 맞는 보기는 노란 분필 테두리, 까닭은 노란 점선 칸입니다(단계별 풀이의 첨삭 그대로).",
      "한 판 끝은 기록에 노란 동그라미와 도장 하나입니다.",
      "E 와 나머지 넷이 같은 모양이라 옷이 바뀌는 이음매가 없습니다.",
    ],
    kit: h2,
  },
  {
    id: "h3",
    code: "H3",
    name: "테마 세계",
    line: "진도판의 그림 속에서 논다 — 탈것이 한 판의 진도를 간다",
    uses: "학원 테마 판 그림 · 탈것(§8.24) · 길잡이의 «안내 · 다시 · 마침» 자세",
    needs: "없음 — 테마마다 그림 띠의 자리만 맞춰 봐야 합니다",
    diff: [
      "위 줄이 그림 띠가 됩니다. 글자는 흰 받침 위에만 올리고(§8.24), 탈것이 진행만큼 나아갑니다.",
      "D 의 하늘과 C 의 판 바탕이 테마 그림입니다. 칸은 진도판처럼 받침 — 아직 흰색 · 뒤집음 연초록 · 열림 파랑.",
      "틀린 순간에는 길잡이의 «다시» 자세, 한 판 끝에는 «마침» 자세가 섭니다.",
      "테마가 «기본 판»인 학원은 그림이 없어 H1 처럼 보입니다.",
    ],
    kit: h3,
  },
  {
    id: "h4",
    code: "H4",
    name: "전광판",
    line: "남색 점수판과 두꺼운 자판 단추 — 그림 없이 게임다운 쪽",
    uses: "옆 메뉴 남색 · 등폭 숫자 · 문제지의 두꺼운 아래 테두리",
    needs: "없음",
    diff: [
      "위 줄이 남색 점수판입니다 — 큰 숫자, 문항 수만큼의 칸(지난 칸 흰색 · 지금 칸 파랑 · 틀린 칸 빨강).",
      "보기는 아래가 두꺼운 자판 단추이고 번호는 남색 판입니다. 맞은 보기는 초록 면 · 흰 글자(§8.16 의 결과색).",
      "한 판 끝은 큰 점수판 — 어느 문항에서 틀렸는지가 칸으로 남습니다.",
      "목록에는 내 기록이 숫자판으로 섭니다.",
    ],
    kit: h4,
  },
  {
    id: "h5",
    code: "H5",
    name: "게임 간판",
    line: "게임마다 한 색과 큰 그림 — 한컴타자 오락실에 가장 가까운 쪽",
    uses: "있는 색 다섯(파랑 · 초록 · 호박 · 남색 · 칠판 초록) · E 의 칠판",
    needs:
      "게임 그림 네 장(A · B · C · D) — 이미지 생성. E 는 칠판 그림을 그대로 씁니다",
    diff: [
      "목록이 간판 격자입니다 — 큰 그림이 위, 이름이 아래.",
      "놀이 중에는 그 게임 색의 머리띠가 서고 작은 그림이 붙습니다. 진행 줄은 머리띠 아래 끝입니다.",
      "고른 보기 · 맞음 · 틀림의 색은 게임 색과 상관없이 지금 그대로입니다.",
      "그림 네 장이 생기기 전에는 점선 틀입니다.",
    ],
    kit: h5,
  },
];

/** 추천 — 시안 문서와 캔버스 쪽지가 같이 쓴다 */
export const PICK = [
  "<b>H3 테마 세계를 바탕으로</b> 권합니다. 학원이 고른 테마와 학생이 고른 길잡이가 이미 있어, 새 그림 없이 오락실이 탐험과 한 세계가 됩니다. 게임다움은 탈것이 진도만큼 나아가는 데서 납니다.",
  "<b>목록만은 H5 의 간판</b>이 한컴타자 오락실에 가장 가깝습니다. 그림 네 장이 생긴 뒤 목록에만 얹을 수 있습니다.",
  "한 벌로 끝내고 싶으시면 <b>H2 칠판 교실</b>이 E안과 이음매가 없습니다. 재료도 전부 있습니다.",
  "H1 은 가장 안전하지만 «게임처럼»이라는 처음 뜻에는 가장 멉니다. H4 는 그림 없이 게임다운 쪽이고, 틀린 문항이 칸으로 남는 것이 장점입니다.",
];
/** 재 본 것 — 사실만 */
export const CHECKED = [
  "80장(옷 다섯 × 화면 여덟 × 폰 · PC)을 머리 없는 크롬으로 그려 틀 밖 넘침 · 단추 안 넘침 · 44px 미만 단추 · 글꼴(Pretendard) · 그림 적재를 쟀습니다 — 문제 0건.",
  "긴 문장: 은행의 ○× 문장 6,957개에서 상위 1% 길이(66자 · 까닭 84자)를 넣어도 다섯 벌 모두 폰 · PC 한 화면에 듭니다.",
  "가장 긴 문장(95자)과 가장 긴 까닭(118자)을 함께 넣으면 폰의 «틀린 순간»이 H1 · H3 · H4 · H5 에서 7 ~ 66px 넘칩니다(H2 는 듭니다). 그때는 화면이 밀립니다 — H3 이 가장 큰 것은 길잡이가 까닭 칸을 좁히기 때문입니다.",
  "재지 않은 것: 움직임(차오름 · 도장 · 방울이 떨어지는 속도), 하늘섬이 아닌 테마의 그림 자리, 실제 기기의 손가락 닿음.",
];
/** 여쭐 것 — 시안 문서와 캔버스 쪽지가 같이 쓴다 */
export const ASK = [
  "<b>어느 옷으로 갈까요.</b> 섞으셔도 됩니다 — 예: H1 을 바탕으로 두고 D 의 하늘만 H3 의 그림으로.",
  "<b>길잡이를 오락실에도 세울까요.</b> H3 은 틀린 순간과 한 판 끝에, H1 은 한 판 끝에만 세웠습니다. 다른 옷에는 없습니다.",
  "<b>오락실이 열리는 때</b> — 늘 열어 둘지 · 오늘 학습을 마친 뒤에만 열지(그림은 뒤쪽).",
  "<b>들어가는 자리</b> — 탐험 홈의 카드 한 장(그림) · «오락실» 탭(폰은 아래 메뉴, PC 는 위 탭 줄).",
  "<b>기록</b> — 내 기록만(그림) · 반 순위도.",
  "<b>D안의 입력</b> — 번호 고르기(그림) · 직접 치기. PC 만 직접 치게 할 수도 있습니다.",
  "<b>C안의 자리</b> — 복습 자체에 판을 입힐지 · 복습과 따로 도는 연습판으로 둘지.",
];
/** 점선 틀로 비워 둔 그림 */
export const ART_SLOTS = [
  `H5 목록의 큰 그림 네 장(4 : 3) — ${["A", "B", "C", "D"].map((k) => `${k} ${GAMES[k].art}`).join(" · ")}.`,
  "H5 놀이 중 머리띠의 작은 그림(1 : 1) · 한 판 끝의 그림 — 위 네 장을 줄여 씁니다.",
  "H1 ~ H4 는 새 그림이 없습니다. 쓰인 그림은 전부 지금 제품에 있는 것입니다(테마 판 · 탈것 · 길잡이 · 칠판 · 도장).",
];
void icon;
void I;
void pic;

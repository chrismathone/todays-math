/**
 * 수학 오락실 — 반별 대항전(연산 산성비) Wire 다섯 안 (2026-12-11 · D-07 Wire)
 * 원장님 2026-12-11 «추천 진행시작» — 두 반이 같은 시각에 산성비 한 판(60초) · 같은 방울이 같은 차례로 ·
 * 방울마다 반에서 «먼저 세 명» · 입력은 보기 넷 번호 · 학생 화면에는 반 점수와 «내가 보탠 방울»만.
 *
 *   node scripts/design/build-math-arcade-battle-wire.mjs [--capture] [--compare-canvas=<폴더>] [--canvas=<폴더>]
 *        [--font=<캔버스 글꼴 주소>] [--assets=<그림 주소 표 JSON>] [--asset-root=<그림 폴더 주소>]
 *        [--merge=<살아 있는 캔버스의 canvas.json>]
 *
 * ① 저장소 시안: docs/design/mockups/math-arcade-battle-wire-20261211.html (그림은 public/images 를 상대 경로로).
 * ② --capture: 머리 없는 크롬으로 그 문서를 그려 넘침을 재고(틀 밖 · 아래 한계 · 단추 안 넘침 · 44px 미만 단추 ·
 *    글 넘침 · 같은 자리 조각끼리의 겹침 · 글꼴 · 그림 적재) 화면마다 PNG 한 장(1배 · 폰 390 × 844 · PC 1280 × 800)을
 *    같은 이름 폴더에 뽑는다. 잰 결과는 문서의 «재 본 것» 칸에 다시 적는다. 문제가 있으면 종료 코드 1.
 * ③ --canvas=<폴더>: 캔버스 아트보드(.dc.html)와 canvas.json 을 <폴더>/project 에 짓는다(올리는 것은 리드).
 *    --assets · --asset-root · --merge 는 build-math-arcade-hifi.mjs 와 같은 뜻이다.
 * ④ --compare-canvas=<폴더>: 아트보드를 로컬 주소로 <폴더>/canvas 에 다시 지어 시안과 화소로 견준다(아래 ④).
 *    폴더는 저장소 밖(임시 폴더)을 준다. 결과 한 줄은 «재 본 것»에 적힌다.
 *
 * 학생 화면의 모양은 H3 «테마 세계»(리드 · codex 합의 2026-12-11)다 — math-arcade-hifi/ 의 키트와 H3 옷을 그대로
 * 불러 쓰고, 대항전에만 있는 조각(두 반의 점수 · 방울의 «세 칸» · 두 반의 물 · 교사 작업실 틀)만 여기에 둔다.
 * H3 안의 작은 도구(그림 면 scene · 흰 받침 pad · 탈것 rider · 한 판 끝 머리)는 밖으로 내보내지 않아 같은 값으로 다시 둔다.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  T,
  FONT,
  PC,
  el,
  icon,
  I,
  ex,
  asset,
  pic,
  setAssetUrl,
  root,
  topBar,
  content,
  bottomNav,
  subHeader,
  pcRoot,
  pcContent,
  pcSubHeader,
} from "./math-arcade-hifi/kit.mjs";
import { THEME, guidePic } from "./math-arcade-hifi/base.mjs";
import { SKINS } from "./math-arcade-hifi/skins.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "../..");
const arg = (name) =>
  process.argv.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
const CAPTURE = process.argv.includes("--capture");
const STAMP = "20261211";
const DOC_OUT = join(
  REPO,
  `docs/design/mockups/math-arcade-battle-wire-${STAMP}.html`,
);
const PNG_OUT = join(REPO, `docs/design/mockups/math-arcade-battle-wire-${STAMP}`);
const CANVAS_DIR = arg("--canvas");
const FONT_URL = arg("--font") ?? "";
const MERGE = arg("--merge") ?? "";
const ASSET_MAP = arg("--assets")
  ? JSON.parse(readFileSync(arg("--assets"), "utf8"))
  : {};
const ASSET_ROOT = arg("--asset-root") ?? "";

/** H3 «테마 세계» 옷 — 학생 화면의 바탕 조각은 전부 여기서 온다 */
const H3 = SKINS.find((s) => s.id === "h3");

/* ══ 작업실 그림 — 제품에 있는 것을 읽어 쓴다 ══════════════════════════════ */
/** 옆 메뉴 아이콘: public/brand/workspace-icons.svg 의 기호, 없으면 WorkspaceIcon.tsx 의 선 */
const WS_ICONS = (() => {
  const out = {};
  const tsx = readFileSync(
    join(REPO, "src/components/unified/WorkspaceIcon.tsx"),
    "utf8",
  );
  const body = tsx.slice(tsx.indexOf("const paths = {"), tsx.indexOf("} satisfies"));
  let name = null;
  let buf = [];
  for (const line of body.split("\n")) {
    const head = line.match(/^ {2}(\w+): (.*)$/);
    if (head && !name) {
      if (head[2].startsWith("(")) {
        name = head[1];
        buf = [];
      } else out[head[1]] = head[2].replace(/,\s*$/, "");
      continue;
    }
    if (name && /^ {2}\),?\s*$/.test(line)) {
      out[name] = buf.join("").replace(/<\/?>/g, "");
      name = null;
      continue;
    }
    if (name) buf.push(line.trim());
  }
  const sprite = readFileSync(join(REPO, "public/brand/workspace-icons.svg"), "utf8");
  for (const hit of sprite.matchAll(/<symbol id="([\w-]+)" viewBox="0 0 24 24">([\s\S]*?)<\/symbol>/g))
    out[hit[1]] = hit[2];
  return out;
})();
const wsIcon = (name, size = 20) => icon(WS_ICONS[name] ?? WS_ICONS.info, size);
/** 상표 표지 — src/components/brand/TodayMathMark.tsx 의 두 길(흰색) */
const MARK = (() => {
  const tsx = readFileSync(join(REPO, "src/components/brand/TodayMathMark.tsx"), "utf8");
  const ds = [...tsx.matchAll(/\sd="([^"]+)"/g)].map((h) => h[1]);
  return (size = 32) =>
    `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" style="flex: none; display: block">${ds
      .map((d, i) => `<path fill="#ffffff"${i ? ' fill-rule="evenodd"' : ""} d="${d}"></path>`)
      .join("")}</svg>`;
})();

/* ══ 예시 값 — 이름 · 반 · 점수는 전부 지어낸 것 ═══════════════════════════ */
const US = { short: "A반", full: "초5 A반", size: 8 };
const THEM = { short: "B반", full: "초5 B반", size: 9 };
const WHO = "김하늘 · 초5 A반";
const CRUMB = "대항전 · A반 대 B반";
/** 판의 순간 — 놀이 중(남은 42초) · 우리 반이 가져감 · 상대 반이 가져감 · 한 판 끝(방울 24개) */
const S = {
  play: { us: 4, them: 3, miss: 1, mine: 2, time: "0:42" },
  us: { us: 5, them: 3, miss: 1, mine: 3, time: "0:39" },
  them: { us: 4, them: 4, miss: 1, mine: 2, time: "0:39" },
  end: { us: 11, them: 8, miss: 5, mine: 4, drops: 24 },
};
const NAMES_A = ["김하늘", "이도윤", "박서연", "최지우", "정민준", "강하은", "윤서준", "장예린"];
const NAMES_B = ["임시우", "한지민", "오유진", "서도현", "신아린", "권태윤", "황수아", "송이안", "배준호"];
/** 지금 과녁 «12와 18의 최대공약수»의 보기 — 답은 2번 */
const PICKS = ["3", "6", "9", "36"];
const WRONG = {
  text: "56 ÷ 7",
  mine: "9",
  right: "8",
  why: "7 × 8 = 56 이에요.",
};

/* ══ 두 반의 색 — 학생 토큰 안에서만 ════════════════════════════════════════
 * 우리 반 = --learn-accent #3b82f6(막대 · 물) · 글이 얹히는 면은 --learn-accent-hover #2563eb(흰 글 대비 5.2:1)
 *          · 옅은 면 --learn-soft · 선 --learn-line
 * 상대 반 = --learn-nav #14243d(면 · 글) · 옅은 면 --learn-neutral · 선 --learn-control
 * 아무도 못 가져간 방울 = --learn-track
 */
const SIDE = {
  us: { bar: T.accent, solid: T.accentDeep, soft: T.soft, line: T.line, water: "rgb(59 130 246 / 34%)" },
  them: { bar: T.nav, solid: T.nav, soft: T.neutral, line: T.control, water: "rgb(20 36 61 / 52%)" },
};

/* ══ H3 의 작은 도구 — 같은 값으로 다시 둔다(skins.mjs h3 의 scene · pad · rider) ═══ */
const scene = (h, kids, o = {}) =>
  el(
    "div",
    `position:relative; box-sizing:border-box; height:${h}px; overflow:hidden;
     background:${T.soft} url(${asset(THEME.board)}) ${o.pos ?? "center"} / ${o.size ?? "cover"}; ${o.style ?? ""}`,
    kids,
  );
const pad = (kids, style = "", attrs = {}) =>
  el(
    "div",
    `box-sizing:border-box; padding:4px 10px; border-radius:10px; background:rgb(255 255 255 / 88%); ${style}`,
    kids,
    attrs,
  );
/** 탈것 — 오른쪽으로 가는 모습은 왼쪽 그림을 뒤집어 쓴다(§8.24) */
const rider = (size, style) =>
  el(
    "span",
    `position:absolute; display:block; width:${size}px; height:${size}px; ${style}`,
    pic(THEME.riderPic, size, size, "transform:scaleX(-1)"),
    { "data-box": "1" },
  );
const BAND_CROP = (pc) => (pc ? ["center top", "cover"] : ["center top", "220%"]);
const END_CROP = (pc) => (pc ? ["center top", "140%"] : ["center top", "360%"]);

/* ══ 대항전 조각 — 학생 화면 ══════════════════════════════════════════════ */
const mark = (side, size = 12) =>
  el(
    "span",
    `flex:none; display:inline-block; width:${size}px; height:${size}px; border-radius:3px; background:${SIDE[side].solid}`,
  );
const plusChip = (side) =>
  el(
    "span",
    `display:inline-block; padding:0 7px; border-radius:999px; background:${SIDE[side].solid}; color:#fff;
     font-size:11px; font-weight:800; line-height:18px; white-space:nowrap`,
    "+1",
  );
/** 반 점수 한 덩이 — 우리 반은 왼쪽, 상대 반은 오른쪽에 선다 */
const teamScore = (side, n, pc, o = {}) => {
  const name = el(
    "span",
    `font-size:${pc ? 14 : 13}px; font-weight:700; color:${T.ink}; white-space:nowrap`,
    side === "us" ? (o.full ? US.full : "우리 반") : o.full ? THEM.full : THEM.short,
  );
  const num = el(
    "b",
    `font-size:${o.big ?? (pc ? 22 : 19)}px; font-weight:800; line-height:1.2; color:${SIDE[side].solid};
     font-variant-numeric:tabular-nums`,
    String(n),
  );
  const parts =
    side === "us"
      ? [mark("us"), name, num, o.plus ? plusChip("us") : ""]
      : [o.plus ? plusChip("them") : "", num, name, mark("them")];
  return el("span", "display:inline-flex; align-items:center; gap:6px; white-space:nowrap", parts);
};
/** 남은 시간 — 폰의 띠는 두 반 점수 사이가 좁아 시계 그림 + 숫자만 */
const timeText = (time, pc) =>
  pc
    ? el("span", `color:${T.muted}; font-size:14px; white-space:nowrap`, [
        "남은 시간 ",
        el("b", `color:${T.accent}; font-variant-numeric:tabular-nums`, time),
      ])
    : el("span", `display:inline-flex; align-items:center; gap:4px; color:${T.accent}; font-size:14px; white-space:nowrap`, [
        wsIcon("clock", 15),
        el("b", "font-variant-numeric:tabular-nums", time),
      ]);
/** 내가 보탠 방울 — 내 답이 우리 반의 «먼저 세 명» 안에 든 방울 수. 오른쪽은 늦음을 숨기지 않는 한 줄 */
const mineLine = (pc, n, o = {}) =>
  el(
    "div",
    `display:flex; align-items:center; justify-content:space-between; gap:10px; min-height:24px; margin-bottom:8px`,
    [
      el(
        "span",
        `display:inline-flex; align-items:center; gap:6px; font-size:${pc ? 14 : 13}px; font-weight:700; color:${T.ink}; white-space:nowrap`,
        [
          "내가 보탠 방울",
          el("b", `color:${T.accentDeep}; font-size:${pc ? 17 : 15}px; font-variant-numeric:tabular-nums`, String(n)),
          o.plus ? plusChip("us") : "",
        ],
      ),
      el(
        "span",
        `color:${T.muted}; font-size:${pc ? 12.5 : 11.5}px; white-space:nowrap`,
        o.right ?? "친구 답은 1초쯤 늦게 보여요",
      ),
    ],
  );
/** 방울이 정해진 순간의 한마디 — 힌트 줄 자리에 선다 */
const notice = (pc, side, title, body) =>
  el(
    "div",
    `box-sizing:border-box; margin-bottom:8px; padding:${pc ? "9px 14px" : "7px 12px"}; border-radius:10px;
     border:1px solid ${SIDE[side].line}; border-left:5px solid ${SIDE[side].solid}; background:${SIDE[side].soft}`,
    [
      el("div", `font-size:${pc ? 15 : 14}px; font-weight:800; color:${SIDE[side].solid}; line-height:1.4`, title),
      body
        ? el("div", `font-size:${pc ? 13.5 : 12.5}px; color:${T.ink}; line-height:1.45`, body)
        : "",
    ],
  );

/* 방울 — H3 산성비 방울(base.mjs K.drop)과 같은 치수에 대항전의 상태를 더한다 */
const DROP = {
  base: `background:#fff; border:2px solid ${T.control}; color:${T.ink}`,
  target: `background:${T.soft}; border:2px solid ${T.accent}; color:${T.ink}; box-shadow:0 0 0 4px ${T.line}`,
  sent: `background:#fff; border:2px dashed ${T.accent}; color:${T.ink}`,
  us: `background:${T.accentDeep}; border:2px solid ${T.accentDeep}; color:#fff; box-shadow:0 0 0 4px ${T.line}`,
  them: `background:${T.nav}; border:2px solid ${T.nav}; color:#fff; box-shadow:0 0 0 4px ${T.control}`,
};
const FLAG = {
  sent: `background:#fff; color:${T.accentDeep}; box-shadow:inset 0 0 0 1.5px ${T.accent}`,
  us: `background:#fff; color:${T.accentDeep}; box-shadow:inset 0 0 0 1.5px ${T.accentDeep}`,
  them: `background:#fff; color:${T.nav}; box-shadow:inset 0 0 0 1.5px ${T.nav}`,
};
/** 방울 위 세 칸 — n 칸이 찼고, me 번째 칸이 나(✓). side: us · them */
const slots = (pc, s, side = "us", label = "") => {
  const size = pc ? 17 : 14;
  const dot = (i) =>
    el(
      "span",
      `display:grid; place-items:center; box-sizing:border-box; width:${size}px; height:${size}px; border-radius:50%;
       color:#fff; ${i < s.n ? `background:${SIDE[side].solid}` : `background:#fff; border:2px solid ${SIDE[side].line}`}`,
      i === s.me ? icon(I.check, size - 5) : "",
    );
  return el(
    "span",
    `display:inline-flex; align-items:center; gap:${pc ? 5 : 4}px; padding:2px 8px 2px 6px; border-radius:999px;
     background:rgb(255 255 255 / 92%)`,
    [
      label
        ? el("span", `font-size:${pc ? 12 : 10.5}px; font-weight:800; color:${SIDE[side].solid}; margin-right:1px; white-space:nowrap`, label)
        : "",
      dot(0),
      dot(1),
      dot(2),
      el(
        "span",
        `font-size:${pc ? 12 : 11}px; font-weight:800; color:${SIDE[side].solid}; margin-left:2px; white-space:nowrap;
         font-variant-numeric:tabular-nums`,
        `${s.n} / 3`,
      ),
    ],
  );
};
/** left · top: 하늘 안의 자리(수는 px, 글은 그대로 — PC 는 %) */
const drop = (pc) => (text, left, top, state = "base", o = {}) =>
  el(
    "span",
    `position:absolute; left:${typeof left === "number" ? `${left}px` : left}; top:${top}px; display:flex;
     flex-direction:column; align-items:flex-start; gap:4px`,
    [
      el(
        "span",
        `position:relative; display:inline-block; padding:${pc ? (o.big ? "12px 24px" : "9px 18px") : "7px 13px"};
         border-radius:999px; font-size:${pc ? (o.big ? "22px" : "17px") : "15px"}; font-weight:700; white-space:nowrap; ${DROP[state]}`,
        [
          text,
          o.flag
            ? el(
                "span",
                `position:absolute; top:-12px; right:8px; padding:0 8px; border-radius:999px; font-size:11px;
                 font-weight:800; line-height:19px; white-space:nowrap; ${FLAG[o.flagTone ?? state] ?? FLAG.sent}`,
                o.flag,
              )
            : "",
        ],
      ),
      o.slots ? slots(pc || o.big, o.slots, "us", o.slotLabel ? (o.full ? US.short : "우리") : "") : "",
      o.slotsThem ? slots(pc || o.big, o.slotsThem, "them", THEM.short) : "",
    ],
    { "data-box": "1" },
  );
/** 하늘 — H3 의 테마 그림 하늘(K.skyBg) */
const sky = (K, kids, h, o = {}) =>
  el(
    "div",
    `position:relative; ${o.flex ? "flex:1; min-width:0;" : ""} height:${h}px; border-radius:14px; overflow:hidden;
     margin-bottom:${o.mb ?? 10}px; ${K.skyBg()}`,
    [
      ...kids,
      o.tag === false
        ? ""
        : el("span", "position:absolute; right:10px; top:10px", ex("예시 식"), { "data-box": "1" }),
    ],
  );
const choices = (K, pc, o = {}) =>
  K.choices(
    PICKS.map((v, i) => K.choice(i + 1, v, "base", "", { minH: o.minH ?? (pc ? 64 : 56) })),
    pc ? "repeat(4, minmax(0, 1fr))" : 2,
  );
const TARGET_HINT = "파란 테두리 방울의 답을 골라요";

/* 한 판 끝 — H3 의 끝 머리(그림 면 · 흰 받침 · 탈것 · 길잡이)에 길잡이 자세를 고를 수 있게 */
const hero = (pc, p) =>
  scene(
    pc ? 190 : 150,
    [
      p.rider === false ? "" : rider(pc ? 64 : 46, `right:${pc ? 190 : 108}px; top:${pc ? 16 : 10}px`),
      pad(
        [
          el("div", `color:${T.accent}; font-size:12px; font-weight:700; white-space:nowrap`, p.eyebrow),
          el("div", "display:flex; align-items:baseline; gap:8px", [
            el(
              "b",
              `font-size:${pc ? 44 : 36}px; font-weight:800; letter-spacing:-1px; line-height:1.25;
               font-variant-numeric:tabular-nums; white-space:nowrap`,
              p.big,
            ),
            el("span", `color:${T.muted}; font-size:15px; white-space:nowrap`, p.unit),
          ]),
        ],
        `position:absolute; left:${pc ? 20 : 10}px; top:${pc ? 18 : 10}px; padding:8px 14px 6px; border-radius:14px`,
        { "data-box": "1" },
      ),
      el("div", `position:absolute; right:${pc ? 28 : 8}px; bottom:0`, guidePic(p.pose ?? "done", pc ? 150 : 104)),
    ],
    {
      style: `border:1px solid ${T.control}; border-radius:14px`,
      pos: END_CROP(pc)[0],
      size: END_CROP(pc)[1],
    },
  );
const battleEnd = (K, pc, p) => {
  const chips = el(
    "div",
    `display:flex; flex-wrap:wrap; gap:6px; margin-top:${pc ? 14 : 10}px`,
    p.chips.map(K.statChip),
  );
  const list = p.items?.length
    ? [
        el(
          "div",
          `margin:${pc ? "16px 0 10px" : "12px 2px 6px"}; color:${T.muted}; font-size:13px; font-weight:700`,
          `틀린 식 ${p.items.length}개 — 까닭과 함께`,
        ),
        el(
          "div",
          `display:grid; grid-template-columns:${pc ? "repeat(auto-fit, minmax(min(100%, 420px), 1fr))" : "minmax(0, 1fr)"}; gap:${pc ? 12 : 8}px`,
          p.items.map(K.reviewItem),
        ),
      ]
    : [];
  const btns = pc
    ? el(
        "div",
        "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-top:18px",
        [
          el("span", `color:${T.muted}; font-size:13px`, p.note),
          el("div", "display:flex; gap:10px", [
            p.buttons[1] ? K.button(p.buttons[1], { wide: false, soft: true, minW: 150 }) : "",
            K.button(p.buttons[0], { wide: false, enter: true }),
          ]),
        ],
      )
    : el(
        "div",
        `display:grid; grid-template-columns:repeat(${p.buttons.length}, minmax(0, 1fr)); gap:10px; margin-top:12px`,
        [K.button(p.buttons[0]), p.buttons[1] ? K.button(p.buttons[1], { soft: true }) : ""],
      );
  return [p.top ?? "", hero(pc, p), chips, p.middle ?? "", ...list, btns, pc ? "" : K.note(p.note)];
};
const BUTTONS = ["오락실로", "틀린 식만 다시"];
const END_NOTE = "다음 대항전은 선생님이 열어요.";

/** 학생 화면의 틀 — H3 시안의 놀이 화면과 같은 틀(위 띠 · 뒤로 · 아래 메뉴) */
const phone = (kids, o = {}) =>
  root(
    [
      topBar(WHO),
      content([subHeader(o.back ?? "나가기", o.crumb ?? CRUMB), ...kids], { nav: true }),
      bottomNav(),
    ],
    o.bg ?? T.bg,
  );
const pcPlay = (kids, o = {}) =>
  pcRoot([topBar(WHO), pcContent([pcSubHeader(o.back ?? "나가기", o.crumb ?? CRUMB), ...kids])], o.bg ?? T.bg);

/* ══ 교사 작업실 틀 — Workroom.module.css 의 값(옆 메뉴 240 · 남색 · 위 띠 · 흰 작업 면) ══ */
const NAV_ITEMS = [
  ["home", "오늘의 작업"],
  ["bank", "시험지 만들기"],
  ["crop", "문제 추출"],
  ["exam", "기출분석"],
  ["paper", "시험지 · 내보내기"],
  ["folder", "내 시험지"],
  ["calculator", "연산대장", "start"],
  ["paper", "교재 제작"],
  ["class", "수업 · 학생 관리"],
  ["play", "오늘의 개념"],
  ["pen", "개념 백지"],
  ["clock", "오늘의 기억 · SRS", "on"],
  ["search", "지식 작업실"],
];
const sidebar = () =>
  el(
    "nav",
    `flex:none; width:240px; box-sizing:border-box; display:flex; flex-direction:column; padding:18px;
     background:${T.nav}; color:#c5d0e4; border-right:1px solid #172e4f`,
    [
      el("div", "display:flex; align-items:center; gap:11px; min-height:44px; padding:0 8px; color:#fff", [
        MARK(34),
        el("span", "font-size:21px; font-weight:780; letter-spacing:-1px; line-height:1.4", "오늘 수학"),
      ]),
      el(
        "div",
        "display:flex; flex-direction:column; gap:5px; margin-top:16px",
        NAV_ITEMS.map(([ic, label, flag]) => [
          // 금 — 위는 두 과목 공용, 아래는 수학만(Workroom.module.css .navGroupStart)
          flag === "start" ? el("div", "height:1px; margin:6px 2px 2px; background:#2c3c55") : "",
          el(
            "button",
            `display:flex; align-items:center; gap:11px; width:100%; min-height:44px; padding:0 12px; border:0;
             border-radius:8px; font-family:inherit; font-size:14px; text-align:left;
             ${flag === "on" ? "background:#304362; color:#fff; font-weight:600" : "background:transparent; color:#b9c7dd; font-weight:500"}`,
            [
              el("span", `display:flex; color:${flag === "on" ? "#93c5fd" : "#8ca1c4"}`, wsIcon(ic, 20)),
              el("span", "min-width:0", label),
            ],
            { type: "button" },
          ),
        ]),
      ),
    ],
  );
const topbar = (crumb) =>
  el(
    "div",
    `flex:none; display:flex; align-items:center; justify-content:space-between; gap:16px; height:52px;
     box-sizing:border-box; padding:0 20px; background:#fff; border-bottom:1px solid #dce3ed`,
    [
      el("div", "display:flex; align-items:center; gap:8px; font-size:14px", [
        el("span", `color:${T.muted}`, "오늘의 기억 · SRS"),
        el("span", `color:${T.control}`, "›"),
        el("b", `color:${T.ink}; font-weight:700`, crumb),
      ]),
      el("div", `display:flex; align-items:center; gap:8px; color:${T.muted}; font-size:13px`, [
        el(
          "span",
          `display:grid; place-items:center; width:30px; height:30px; border-radius:50%; background:${T.soft};
           color:${T.accentDeep}; font-size:13px; font-weight:800`,
          "원",
        ),
        el("span", "", "원장"),
        ex(),
      ]),
    ],
  );
const teacher = (crumb, kids, o = {}) =>
  el(
    "div",
    `position:relative; width:100%; min-height:${PC.h}px; box-sizing:border-box; display:flex; background:${T.bg};
     color:${T.ink}; font-family:${FONT}; font-size:14px; line-height:1.5; word-break:keep-all`,
    [
      sidebar(),
      el("div", "flex:1; min-width:0; display:flex; flex-direction:column", [
        topbar(crumb),
        el("div", "flex:1; min-height:0; box-sizing:border-box; padding:16px 20px", kids, { "data-ct": "pc" }),
      ]),
      o.overlay ?? "",
    ],
  );
const pageHead = (title, desc, actions = []) =>
  el(
    "div",
    "display:flex; align-items:flex-start; justify-content:space-between; gap:16px; min-height:60px; margin-bottom:16px",
    [
      el("div", "min-width:0", [
        el("h1", `margin:0; font-size:24px; font-weight:750; line-height:1.3; letter-spacing:-0.035em; color:${T.ink}`, title),
        desc ? el("p", `margin:4px 0 0; color:${T.muted}; font-size:14px`, desc) : "",
      ]),
      actions.length ? el("div", "display:flex; gap:8px; flex:none", actions) : "",
    ],
  );
const TBTN = {
  primary: `border:1px solid ${T.accent}; background:${T.accent}; color:#fff`,
  plain: `border:1px solid ${T.control}; background:#fff; color:${T.ink}`,
  danger: `border:1px solid ${T.control}; background:#fff; color:#b42318`,
};
const tBtn = (label, tone = "plain", style = "") =>
  el(
    "button",
    `display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:44px; padding:10px 16px;
     border-radius:8px; font-family:inherit; font-size:14px; font-weight:600; white-space:nowrap; ${TBTN[tone]}; ${style}`,
    label,
    { type: "button" },
  );
const panel = (title, kids, o = {}) =>
  el(
    "section",
    `min-width:0; box-sizing:border-box; padding:${o.pad ?? "20px"}; border:1px solid ${T.track}; border-radius:12px;
     background:#fff; ${o.style ?? ""}`,
    [
      title
        ? el(
            "h2",
            `margin:0 0 ${o.hmb ?? 14}px; display:flex; align-items:center; gap:8px; font-size:18px; font-weight:700; color:${T.ink}`,
            title,
          )
        : "",
      ...kids,
    ],
  );
const seg = (options, on) =>
  el(
    "div",
    "display:inline-flex; flex-wrap:wrap; gap:8px",
    options.map((label, i) =>
      el(
        "button",
        `min-height:44px; padding:10px 16px; border-radius:8px; font-family:inherit; font-size:14px; font-weight:600;
         ${i === on ? `border:1px solid ${T.accent}; background:${T.soft}; color:${T.accentDeep}` : TBTN.plain}`,
        label,
        { type: "button", "aria-pressed": String(i === on) },
      ),
    ),
  );
const field = (label, body) =>
  el(
    "div",
    `display:grid; grid-template-columns:120px minmax(0, 1fr); gap:16px; align-items:center; padding:12px 0;
     border-top:1px solid ${T.track}`,
    [el("div", `color:${T.muted}; font-size:13px; font-weight:700`, label), el("div", "min-width:0", body)],
  );
/** PickerDialog 의 화면 쪽 — «지금 고른 것» 한 줄과 단추 하나 */
const pickLine = (text, btn, sub = "") =>
  el("div", "display:flex; align-items:center; justify-content:space-between; gap:12px", [
    el("div", "min-width:0", [
      el("div", `font-size:15px; font-weight:700; color:${T.ink}`, text),
      sub ? el("div", `color:${T.muted}; font-size:12px`, sub) : "",
    ]),
    tBtn(btn),
  ]);
const muted = (text, style = "") => el("p", `margin:0; color:${T.muted}; font-size:13px; ${style}`, text);
/** 교사 화면의 반 점수 한 덩이 — 그림 없이(학생 장식은 교사 화면에 가져오지 않는다 · DESIGN.md §1.2) */
const tScore = (side, n, size = 30) =>
  el("span", "display:inline-flex; align-items:center; gap:8px; white-space:nowrap", [
    side === "us" ? mark("us", 14) : "",
    side === "us" ? el("span", "font-size:15px; font-weight:700", US.full) : "",
    el("b", `font-size:${size}px; font-weight:800; color:${SIDE[side].solid}; font-variant-numeric:tabular-nums; line-height:1.2`, String(n)),
    side === "them" ? el("span", "font-size:15px; font-weight:700", THEM.full) : "",
    side === "them" ? mark("them", 14) : "",
  ]);
const statusDot = (on) =>
  el("span", `flex:none; width:8px; height:8px; border-radius:50%; background:${on ? T.done : T.control}`);
/** 참여 칸 — 교사에게만. 이름은 이 화면에만 있고 큰 화면에는 없다 */
const joinPanel = (o = {}) =>
  panel(
    ["참여", ex()],
    [
      ...[
        [US, "us", o.a ?? "8 / 8명", o.aAns ?? "답 46"],
        [THEM, "them", o.b ?? "9 / 9명", o.bAns ?? "답 51"],
      ].map(([cls, side, n, ans]) =>
        el(
          "div",
          `display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid ${T.track}`,
          [
            el("span", "display:inline-flex; align-items:center; gap:8px; font-weight:700", [mark(side), cls.full]),
            el("span", `color:${T.muted}; font-size:13px; white-space:nowrap`, `${n} · ${ans}`),
          ],
        ),
      ),
      el("div", `margin:14px 0 6px; color:${T.muted}; font-size:12px; font-weight:700`, o.idleTitle ?? "10초 넘게 답이 없는 학생"),
      el("div", "display:grid; gap:4px; font-size:14px", [
        el("div", "", [el("b", "font-weight:700", `${US.short} `), o.idleA ?? "장예린"]),
        el("div", "", [el("b", "font-weight:700", `${THEM.short} `), o.idleB ?? "없음"]),
      ]),
      muted("이름은 이 화면에만 나옵니다. 큰 화면에는 반 점수만 나옵니다.", "margin-top:12px; font-size:12px"),
    ],
    { style: o.style ?? "" },
  );
const LIVE_HEAD = (actions = true) =>
  pageHead("반별 대항전 — 진행 중", "초5 A반 대 초5 B반 · 약수와 배수 · 60초 · 실시간", actions ? [tBtn("큰 화면으로"), tBtn("판 끝내기", "danger")] : []);
/** 교사 화면의 «세 칸» — 학생의 칸과 같은 모양, 두 반 */
const tSlots = (a, b) =>
  el("div", "display:flex; gap:8px; flex-wrap:wrap", [slots(true, { n: a }, "us", US.short), slots(true, { n: b }, "them", THEM.short)]);
const table = (cols, rows, o = {}) =>
  el("div", "display:grid; min-width:0", [
    el(
      "div",
      `display:grid; grid-template-columns:${cols}; gap:12px; padding:0 4px 8px; color:${T.muted}; font-size:12px; font-weight:700;
       border-bottom:1px solid ${T.track}`,
      o.head,
    ),
    ...rows.map((cells) =>
      el(
        "div",
        `display:grid; grid-template-columns:${cols}; gap:12px; align-items:center; min-height:${o.rowH ?? 44}px; padding:0 4px;
         border-bottom:1px solid ${T.track}; font-size:14px`,
        cells,
      ),
    ),
  ]);
const sideTag = (side, text) =>
  el(
    "span",
    `display:inline-block; padding:1px 9px; border-radius:6px; background:${side === "none" ? T.neutral : SIDE[side].solid};
     color:${side === "none" ? T.muted : "#fff"}; font-size:12px; font-weight:700; white-space:nowrap`,
    text,
  );

/* ══ 공통 한 벌 ════════════════════════════════════════════════════════════ */
const common = () => {
  const K = H3.kit(false);
  const KP = H3.kit(true);
  /* 학생이 들어가는 자리 — 오락실 목록 맨 위에 «대항전» 줄 */
  const battleRow = el(
    "div",
    `display:flex; align-items:center; gap:12px; margin-bottom:10px; padding:10px 12px; background:#fff;
     border:2px solid ${T.accent}; border-radius:14px; box-shadow:0 0 0 4px ${T.line}`,
    [
      K.thumb("D"),
      el("div", "flex:1; min-width:0", [
        el("div", "display:flex; align-items:center; gap:6px; flex-wrap:wrap", [
          el("span", "font-size:15px; font-weight:800", "반별 대항전"),
          K.pill("열림"),
        ]),
        el("div", `color:${T.ink}; font-size:12.5px; font-weight:600`, "A반 대 B반 · 연산 산성비 60초"),
        el("div", `color:${T.muted}; font-size:12px`, "선생님이 열었어요"),
      ]),
      el(
        "button",
        `flex:none; min-height:44px; min-width:72px; padding:0 14px; border:0; border-radius:10px; background:${T.accent};
         color:#fff; font-family:inherit; font-size:14px; font-weight:700`,
        "들어가기",
        { type: "button" },
      ),
    ],
  );
  const restList = el(
    "div",
    "position:relative; height:262px; overflow:hidden",
    [
      el("div", `margin:0 2px 6px; color:${T.muted}; font-size:12px; font-weight:700`, "혼자 하는 게임"),
      el("div", "display:grid; gap:8px", ["A", "B", "C", "D", "E"].map(K.gameCard)),
      el(
        "div",
        `position:absolute; left:0; right:0; bottom:0; height:56px; background:linear-gradient(rgb(247 245 240 / 0%), ${T.shell})`,
      ),
    ],
    { "data-clip": "1" },
  );
  const lobby = phone([...K.lobbyHead(), battleRow, restList], {
    back: "학습 홈",
    crumb: "초5 · 1학기 · 약수와 배수",
    bg: T.shell,
  });

  /* 시작을 기다리는 화면 */
  const joinBar = (side, cls, n) =>
    el("div", "display:grid; gap:4px", [
      el("div", "display:flex; align-items:center; justify-content:space-between; gap:10px", [
        el("span", "display:inline-flex; align-items:center; gap:7px; font-size:14px; font-weight:700", [
          mark(side),
          side === "us" ? `우리 반 ${cls.short}` : cls.short,
        ]),
        el("span", `color:${T.muted}; font-size:13px; font-variant-numeric:tabular-nums`, `${n} / ${cls.size}명 들어왔어요`),
      ]),
      el(
        "div",
        `height:8px; border-radius:4px; background:${T.track}; overflow:hidden`,
        el("div", `width:${(n / cls.size) * 100}%; height:100%; background:${SIDE[side].bar}`),
      ),
    ]);
  const wait = phone([
    scene(
      150,
      [
        pad(
          [
            el("div", `color:${T.accent}; font-size:12px; font-weight:700`, "반별 대항전 · 연산 산성비 60초"),
            el("div", "font-size:22px; font-weight:800; letter-spacing:-0.5px; line-height:1.35", "시작을 기다려요"),
            el("div", `color:${T.muted}; font-size:12px`, "선생님이 «시작»을 누르면 같이 시작해요"),
          ],
          "position:absolute; left:10px; top:10px; padding:8px 12px; border-radius:14px",
          { "data-box": "1" },
        ),
        el("div", "position:absolute; right:8px; bottom:0", guidePic("guide", 96)),
      ],
      { pos: "center top", size: "250%", style: `border:1px solid ${T.control}; border-radius:14px; margin-bottom:10px` },
    ),
    el(
      "div",
      `display:grid; gap:12px; margin-bottom:10px; padding:14px 16px; background:#fff; border:1px solid ${T.track}; border-radius:14px`,
      [joinBar("us", US, 6), joinBar("them", THEM, 7)],
    ),
    el("div", `padding:14px 16px; background:#fff; border:1px solid ${T.track}; border-radius:14px`, [
      el("div", `color:${T.muted}; font-size:12px; font-weight:700; margin-bottom:6px`, "이렇게 해요"),
      el(
        "ol",
        "margin:0; padding-left:18px; display:grid; gap:5px; font-size:13.5px; line-height:1.5",
        [
          "두 반 화면에 같은 방울이 같은 차례로 내려와요.",
          "방울마다 <b>우리 반에서 먼저 세 명</b>이 맞히면 우리 반 방울이에요. 혼자 빨라도 못 가져와요.",
          "파란 테두리 방울의 답을 보기 넷에서 골라요.",
          "친구가 맞힌 것은 1초쯤 늦게 보여요.",
        ].map((t) => el("li", "", t)),
      ),
    ]),
  ]);

  /* 교사 — 대항전 열기 */
  const openForm = (dim = false) =>
    teacher(
      "반별 대항전",
      [
        pageHead("반별 대항전", "두 반이 같은 산성비 한 판을 같이 합니다. 방울마다 반에서 먼저 세 명이 맞히면 그 반 방울입니다."),
        el("div", "display:grid; grid-template-columns:minmax(0, 1fr) 320px; gap:16px; align-items:start", [
          panel(
            "새 대항전",
            [
              field("방식", [
                seg(["같은 시각에 · 실시간", "반마다 제 수업에 · 시간차"], 0),
                muted("실시간은 두 반이 같은 시각에 학원에 있을 때 씁니다.", "margin-top:6px; font-size:12px"),
              ]),
              field("두 반", pickLine(`${US.full} · ${THEM.full}`, "반 고르기", `${US.size}명 · ${THEM.size}명`)),
              field("내용", pickLine("초5 1학기 · 약수와 배수", "바꾸기", "두 반 학년 초5 · 산성비 식 꼴 7가지")),
              field("길이", seg(["30초", "60초", "90초"], 1)),
              field("방울 가져가기", [
                el("div", "font-size:15px; font-weight:700", "반에서 먼저 3명이 맞히면 그 반 방울"),
                muted("학생 화면에는 반 점수와 «내가 보탠 방울»만 나옵니다. 이름 · 빠르기 순위는 나오지 않습니다.", "font-size:12px"),
              ]),
              el(
                "div",
                `display:flex; align-items:center; justify-content:flex-end; gap:12px; padding-top:16px; border-top:1px solid ${T.track}`,
                [muted("열면 두 반 학생의 오락실 맨 위에 «대항전» 줄이 생깁니다."), tBtn("대항전 열기", "primary")],
              ),
            ],
          ),
          el("div", "display:grid; gap:16px", [
            panel(
              ["최근 대항전", ex()],
              [
                ...[
                  ["12-09 (화)", "A반 11 : 8 B반", "실시간 · 60초"],
                  ["12-04 (목)", "A반 7 : 9 B반", "실시간 · 60초"],
                  ["11-27 (목)", "A반 13.2 : 12.8 B반", "시간차 · 평균"],
                ].map(([d, score, how]) =>
                  el("div", `display:grid; gap:1px; padding:8px 0; border-bottom:1px solid ${T.track}`, [
                    el("div", "display:flex; justify-content:space-between; gap:8px", [
                      el("b", "font-weight:700", score),
                      el("span", `color:${T.muted}; font-size:12px; white-space:nowrap`, d),
                    ]),
                    el("span", `color:${T.muted}; font-size:12px`, how),
                  ]),
                ),
              ],
            ),
            panel(
              "학생 화면",
              [
                el(
                  "ul",
                  "margin:0; padding-left:18px; display:grid; gap:4px; font-size:13px",
                  [
                    "오락실 맨 위 «대항전» 줄에서 들어옵니다(반은 로그인으로 정해짐).",
                    "반 점수 · «내가 보탠 방울»만 보입니다.",
                    "친구의 답은 1초쯤 늦게 반영됩니다.",
                  ].map((t) => el("li", "", t)),
                ),
              ],
            ),
          ]),
        ]),
      ],
      dim
        ? {
            overlay: el(
              "div",
              "position:absolute; inset:0; display:grid; place-items:center; background:#10213fb3",
              pickerDialog(),
            ),
          }
        : {},
    );
  /* PickerDialog(W4 — 머리 단추 둘 · 내용만큼의 높이)의 모양 */
  const pickerDialog = () => {
    const CLASSES = [
      ["초5 A반", "학생 8명", true],
      ["초5 B반", "학생 9명", true],
      ["초6 A반", "학생 11명", false],
      ["중1 A반", "학생 7명", false],
      ["중1 B반", "학생 6명", false],
      ["중2 A반", "학생 10명", false],
    ];
    const box = (on) =>
      el(
        "span",
        `flex:none; display:grid; place-items:center; width:20px; height:20px; box-sizing:border-box; border-radius:5px; color:#fff;
         ${on ? `background:${T.accent}; border:2px solid ${T.accent}` : `background:#fff; border:2px solid ${T.control}`}`,
        on ? icon(I.check, 14) : "",
      );
    return el(
      "div",
      `box-sizing:border-box; width:720px; max-height:752px; display:flex; flex-direction:column; overflow:hidden;
       border:1px solid ${T.track}; border-radius:14px; background:#fff; color:${T.ink}; box-shadow:0 18px 60px #14243d26`,
      [
        el(
          "header",
          `display:flex; align-items:center; gap:12px; padding:16px 20px; border-bottom:1px solid ${T.track}`,
          [
            el("h2", "margin:0; font-size:17px; font-weight:700", "두 반 고르기"),
            el("span", `margin-right:auto; color:${T.muted}; font-size:13px`, "2 / 2 고름"),
            el("div", "display:flex; gap:8px; flex:none", [tBtn("취소"), tBtn("적용", "primary")]),
          ],
        ),
        el(
          "div",
          "display:grid",
          CLASSES.map(([name, n, on]) =>
            el(
              "label",
              `display:flex; align-items:center; gap:12px; min-height:52px; padding:0 20px; border-bottom:1px solid ${T.track};
               ${on ? `background:${T.soft}` : ""}`,
              [
                box(on),
                el("span", "font-size:15px; font-weight:700; min-width:90px", name),
                el("span", `color:${T.muted}; font-size:13px`, n),
              ],
            ),
          ),
        ),
        el(
          "div",
          `display:flex; align-items:center; gap:8px 12px; padding:12px 20px; color:${T.muted}; font-size:12px`,
          "같은 지점의 반만 나옵니다. 두 반을 고르면 적용할 수 있습니다. 반 이름 · 학생 수는 예시입니다.",
        ),
      ],
    );
  };
  /* 교사 — 시작 전(들어온 학생 · 시작) */
  const roster = (cls, side, names, inCount) =>
    panel(
      el("span", "display:flex; align-items:center; justify-content:space-between; gap:12px; width:100%", [
        el("span", "display:inline-flex; align-items:center; gap:8px", [mark(side, 14), cls.full, ex("이름은 예시")]),
        el("span", `color:${T.muted}; font-size:14px; font-weight:600`, `${inCount} / ${cls.size}명 들어옴`),
      ]),
      [
        el(
          "div",
          "display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px",
          names.map((n, i) =>
            el(
              "div",
              `display:flex; align-items:center; gap:8px; min-height:40px; padding:0 12px; border-radius:8px;
               background:${i < inCount ? T.doneBg : T.neutral}; color:${i < inCount ? T.done : T.muted}; font-size:14px; font-weight:600`,
              [statusDot(i < inCount), n, el("span", "margin-left:auto; font-size:12px; font-weight:500", i < inCount ? "들어옴" : "아직")],
            ),
          ),
        ),
      ],
    );
  const ready = teacher("반별 대항전", [
    pageHead("반별 대항전 — 시작 전", "초5 A반 대 초5 B반 · 약수와 배수 · 60초 · 실시간", [tBtn("닫기"), tBtn("시작", "primary", "min-width:120px")]),
    el("div", "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:16px; margin-bottom:16px", [
      roster(US, "us", NAMES_A, 6),
      roster(THEM, "them", NAMES_B, 7),
    ]),
    panel("시작하면", [
      el(
        "ul",
        "margin:0; padding-left:18px; display:grid; gap:4px; font-size:14px",
        [
          "3초 뒤 두 반 화면에 같은 방울이 같은 차례로 내려옵니다(서버가 정한 씨앗과 시작 시각).",
          "늦게 들어온 학생도 진행 중인 판에 바로 들어옵니다. 들어오기 전의 방울은 그 학생에게 없습니다.",
          "학생 화면에는 반 점수와 «내가 보탠 방울»만 나옵니다.",
        ].map((t) => el("li", "", t)),
      ),
    ]),
  ]);
  void KP;
  return {
    phone: [
      { id: "common-phone-lobby", title: "학생 · 오락실 목록에 «대항전» 줄", html: lobby, ann: [
        "선생님이 대항전을 열면 두 반 학생의 오락실 맨 위에 한 줄이 생깁니다. 참가 코드는 없습니다 — 반은 로그인으로 정해집니다.",
        "아래 혼자 하는 게임 목록은 지금 H3 목록 그대로이고 화면이 아래로 넘어갑니다.",
      ] },
      { id: "common-phone-wait", title: "학생 · 시작을 기다리는 화면", html: wait, ann: [
        "들어온 사람 수만 보입니다(이름 없음). 규칙 넷은 판이 시작되면 사라집니다.",
        "길잡이의 «안내» 자세 — 이미 있는 그림입니다.",
      ] },
    ],
    pc: [
      { id: "common-pc-open", title: "교사 · 대항전 열기", html: openForm(false), ann: [
        "작업실 모양(남색 옆 메뉴 · 흰 작업 면 · 조작 44px · 글자 14px). 메뉴 자리는 «오늘의 기억 · SRS» 아래로 임시로 그렸습니다.",
        "두 반 · 내용은 PickerDialog 의 화면 쪽 — 지금 고른 것 한 줄과 단추 하나. 길이는 30 · 60 · 90초.",
        "«방울 가져가기»는 고칠 수 없는 칸으로 두었습니다 — 반 크기가 다를 때의 규칙은 여쭐 것 2.",
      ] },
      { id: "common-pc-pick", title: "교사 · 두 반 고르기 창", html: openForm(true), ann: [
        "PickerDialog W4 꼴 — 머리에 [취소] [적용], 내용만큼의 높이. 두 반을 고르면 [적용]이 켜집니다.",
      ] },
      { id: "common-pc-ready", title: "교사 · 시작 전(들어온 학생 · 시작)", html: ready, ann: [
        "교사에게만 이름이 보입니다. «시작»을 누르면 서버가 씨앗과 시작 시각을 두 반에 나눠 줍니다.",
        "늦게 들어온 학생을 판에 넣을지는 그림처럼 «넣는다»로 두었습니다(빈틈 8).",
      ] },
    ],
  };
};

/* ══ 1안 · 줄다리기 막대 ══════════════════════════════════════════════════ */
const tugBand = (pc, s, o = {}) => {
  const p = s.us / (s.us + s.them);
  const inset = pc ? 22 : 14;
  const size = pc ? 44 : 34;
  const top = pc ? 12 : 8;
  return scene(
    pc ? 118 : 100,
    [
      pad(teamScore("us", s.us, pc, { plus: o.plus === "us" }), `position:absolute; left:${pc ? 14 : 8}px; top:${top}px`, { "data-box": "1" }),
      pad(timeText(s.time, pc), `position:absolute; left:50%; top:${top + 3}px; transform:translateX(-50%)`, { "data-box": "1" }),
      pad(teamScore("them", s.them, pc, { plus: o.plus === "them" }), `position:absolute; right:${pc ? 14 : 8}px; top:${top}px`, { "data-box": "1" }),
      el(
        "div",
        `position:absolute; left:${inset}px; right:${inset}px; bottom:${pc ? 14 : 10}px; height:${pc ? 14 : 12}px; display:flex;
         border-radius:999px; overflow:hidden; box-shadow:0 0 0 2px rgb(255 255 255 / 90%)`,
        [
          el("div", `width:${(p * 100).toFixed(1)}%; background:${SIDE.us.bar}`),
          el("div", `flex:1; background:${SIDE.them.bar}`),
        ],
      ),
      el(
        "div",
        `position:absolute; left:50%; bottom:${pc ? 8 : 5}px; width:2px; height:${pc ? 26 : 22}px; margin-left:-1px;
         background:#fff; box-shadow:0 0 0 1px ${T.ink}`,
      ),
      rider(size, `left:calc(${inset}px + (100% - ${inset * 2}px) * ${p.toFixed(3)} - ${size / 2}px); bottom:${pc ? 26 : 20}px`),
    ],
    {
      pos: BAND_CROP(pc)[0],
      size: BAND_CROP(pc)[1],
      style: `border:1px solid ${T.control}; border-radius:14px; margin-bottom:8px`,
    },
  );
};
/** 그림 없는 막대 — 한 판 끝 · 교사 진행판 */
const plainTug = (pc, s, o = {}) => {
  const p = s.us / (s.us + s.them);
  return el("div", "display:grid; gap:8px", [
    el("div", "display:flex; align-items:center; justify-content:space-between; gap:10px", [
      o.teacher ? tScore("us", s.us, o.size) : teamScore("us", s.us, pc),
      o.mid ?? "",
      o.teacher ? tScore("them", s.them, o.size) : teamScore("them", s.them, pc),
    ]),
    el("div", "position:relative", [
      el(
        "div",
        `display:flex; height:${o.h ?? 14}px; border-radius:999px; overflow:hidden`,
        [el("div", `width:${(p * 100).toFixed(1)}%; background:${SIDE.us.bar}`), el("div", `flex:1; background:${SIDE.them.bar}`)],
      ),
      el(
        "div",
        `position:absolute; left:50%; top:-5px; width:2px; height:${(o.h ?? 14) + 10}px; margin-left:-1px; background:${T.ink}`,
      ),
    ]),
  ]);
};
const v1 = () => {
  const K = H3.kit(false);
  const KP = H3.kit(true);
  const D = drop(false);
  const DP = drop(true);
  const phoneSky = (fourState, flag) =>
    sky(
      K,
      [
        D("9 × 6", 28, 26),
        D("56 ÷ 7", 220, 64),
        D("12와 18의 최대공약수", 22, 122, "target"),
        D("4와 6의 최소공배수", 150, 196, fourState, { flag }),
      ],
      262,
    );
  const pcSky = (fourState, flag) =>
    sky(
      KP,
      [
        DP("9 × 6", "8%", 34),
        DP("56 ÷ 7", "72%", 64),
        DP("12와 18의 최대공약수", "24%", 126, "target"),
        DP("4와 6의 최소공배수", "52%", 214, fourState, { flag }),
      ],
      300,
    );
  const phones = [
    {
      id: "v1-phone-play",
      title: "1안 · 놀이 중",
      html: phone([
        tugBand(false, S.play),
        mineLine(false, S.play.mine),
        phoneSky("sent", "맞혔어요"),
        K.hint(TARGET_HINT, "accent", ""),
        choices(K, false),
      ]),
      ann: [
        "위 띠가 막대입니다 — 파랑이 우리 반, 남색이 B반. 가져간 방울만큼 금이 상대 쪽으로 밀리고 탈것이 금 위에 섭니다.",
        "내가 맞힌 방울은 점선 테두리 «맞혔어요»로 남아 반의 결과를 기다리고, 과녁(파란 테두리)은 그 위 방울로 옮겨 갑니다.",
        "방울마다 몇 명이 맞혔는지는 안 보입니다 — 막대 하나만.",
      ],
    },
    {
      id: "v1-phone-take-us",
      title: "1안 · 우리 반이 가져감",
      html: phone([
        tugBand(false, S.us, { plus: "us" }),
        mineLine(false, S.us.mine, { plus: true }),
        phoneSky("us", "우리 반"),
        notice(false, "us", "우리 반이 가져갔어요", "내 답이 우리 반 먼저 세 명 안에 들었어요."),
        choices(K, false),
      ]),
      ann: ["방울이 파랗게 차고 막대가 한 칸 밀립니다. «내가 보탠 방울»에 +1.", "힌트 줄 자리에 한마디가 2초 섭니다."],
    },
    {
      id: "v1-phone-take-them",
      title: "1안 · 상대 반이 가져감",
      html: phone([
        tugBand(false, S.them, { plus: "them" }),
        mineLine(false, S.them.mine),
        phoneSky("them", THEM.short),
        notice(false, "them", "늦었어요 — B반이 먼저 가져갔어요", "내 답은 맞았지만 B반이 먼저 세 명을 채웠어요."),
        choices(K, false),
      ]),
      ann: [
        "내가 맞힌 뒤 반의 결과를 기다리던 방울을 B반이 가져간 경우. 서버가 정한 차례를 그대로 알려 줍니다 — 늦음을 감추지 않습니다.",
        "방울은 두 반 화면에서 함께 사라집니다(남색으로 한 번 보인 뒤).",
      ],
    },
    {
      id: "v1-phone-end",
      title: "1안 · 한 판 끝",
      html: phone(
        battleEnd(K, false, {
          eyebrow: "대항전 · 이겼어요",
          big: "11 : 8",
          unit: "방울",
          chips: [`내가 보탠 방울 ${S.end.mine}`, `아무도 못 가져간 방울 ${S.end.miss}`],
          middle: el(
            "div",
            `margin-top:10px; padding:12px 14px; background:#fff; border:1px solid ${T.track}; border-radius:14px`,
            plainTug(false, S.end),
          ),
          items: [WRONG],
          buttons: BUTTONS,
          note: END_NOTE,
        }),
        { back: "오락실" },
      ),
      ann: ["끝의 막대 하나로 두 반을 견줍니다. 숫자는 반 점수와 «내가 보탠 방울»뿐입니다.", "틀린 식은 혼자 하는 산성비처럼 까닭과 함께 — 나만 봅니다."],
    },
  ];
  const pcs = [
    {
      id: "v1-pc-play",
      title: "1안 · PC · 놀이 중",
      html: pcPlay([
        tugBand(true, S.play),
        mineLine(true, S.play.mine),
        pcSky("sent", "맞혔어요"),
        KP.hint(TARGET_HINT, "accent", ""),
        choices(KP, true),
        KP.keys(1, 4),
      ]),
      ann: ["폰과 같은 짜임을 넓게. 보기는 자판 키 1 ~ 4."],
    },
    {
      id: "v1-pc-teacher",
      title: "1안 · 교사 진행판",
      html: teacher("반별 대항전", [
        LIVE_HEAD(),
        panel(
          "",
          [
            plainTug(true, S.play, {
              teacher: true,
              size: 34,
              h: 22,
              mid: el("span", "display:grid; justify-items:center", [
                el("span", `color:${T.muted}; font-size:12px; font-weight:700`, "남은 시간"),
                el("b", `font-size:28px; font-weight:800; color:${T.accent}; font-variant-numeric:tabular-nums; line-height:1.2`, S.play.time),
              ]),
            }),
            muted("정해진 방울 8 · 아무도 못 가져간 방울 1 · 내려오는 중 4", "margin-top:10px"),
          ],
          { style: "margin-bottom:16px" },
        ),
        el("div", "display:grid; grid-template-columns:minmax(0, 1fr) 300px; gap:16px; align-items:start", [
          panel(
            ["방금 정해진 방울", ex("예시 식")],
            [
              table(
                "64px minmax(0, 1fr) 80px 150px",
                [
                  ["0:19", "4와 6의 최소공배수", sideTag("us", US.short), "세 명까지 2.4초"],
                  ["0:16", "8 × 7", sideTag("them", THEM.short), "세 명까지 1.9초"],
                  ["0:13", "48 ÷ 6", sideTag("us", US.short), "세 명까지 2.1초"],
                  ["0:10", "6과 9의 최소공배수", sideTag("none", "놓침"), "A 2명 · B 1명"],
                  ["0:07", "9 × 6", sideTag("us", US.short), "세 명까지 1.6초"],
                ].map((r) => r.map((c, i) => el("span", i === 0 || i === 3 ? `color:${T.muted}; font-size:13px; font-variant-numeric:tabular-nums` : "min-width:0", c))),
                { head: ["시각", "식", "가져간 반", "걸린 때"].map((h) => el("span", "", h)) },
              ),
            ],
          ),
          joinPanel(),
        ]),
      ]),
      ann: [
        "교사 화면에는 그림을 넣지 않습니다(학생의 장식은 교사 화면에 가져오지 않는다 — DESIGN.md §1.2). 같은 막대를 크게.",
        "«걸린 때»는 방울이 나온 뒤 그 반의 셋째 답이 들어오기까지 — 반의 빠르기이지 학생 순위가 아닙니다.",
      ],
    },
  ];
  return { phones, pcs };
};

/* ══ 2안 · 방울 위 세 칸 ══════════════════════════════════════════════════ */
const scoreBand = (pc, s, o = {}) =>
  scene(
    pc ? 64 : 56,
    [
      pad(teamScore("us", s.us, pc, { plus: o.plus === "us" }), `position:absolute; left:${pc ? 14 : 8}px; top:50%; transform:translateY(-50%)`, { "data-box": "1" }),
      pad(timeText(s.time, pc), "position:absolute; left:50%; top:50%; transform:translate(-50%, -50%)", { "data-box": "1" }),
      pad(teamScore("them", s.them, pc, { plus: o.plus === "them" }), `position:absolute; right:${pc ? 14 : 8}px; top:50%; transform:translateY(-50%)`, { "data-box": "1" }),
    ],
    {
      pos: BAND_CROP(pc)[0],
      size: BAND_CROP(pc)[1],
      style: `border:1px solid ${T.control}; border-radius:14px; margin-bottom:8px`,
    },
  );
const v2 = () => {
  const K = H3.kit(false);
  const KP = H3.kit(true);
  const D = drop(false);
  const DP = drop(true);
  const phoneSky = (four) =>
    sky(
      K,
      [
        D("9 × 6", 28, 20, "base", { slots: { n: 0 } }),
        D("56 ÷ 7", 212, 56, "base", { slots: { n: 1 } }),
        D("12와 18의 최대공약수", 18, 126, "target", { slots: { n: 1 } }),
        four,
      ],
      292,
    );
  const pcSky = (four) =>
    sky(
      KP,
      [
        DP("9 × 6", "8%", 26, "base", { slots: { n: 0 } }),
        DP("56 ÷ 7", "70%", 52, "base", { slots: { n: 1 } }),
        DP("12와 18의 최대공약수", "22%", 130, "target", { slots: { n: 1 } }),
        four,
      ],
      312,
    );
  const SLOT_HINT = "파란 테두리 방울을 골라요 · 세 칸이 차면 우리 반 방울";
  const phones = [
    {
      id: "v2-phone-play",
      title: "2안 · 놀이 중",
      html: phone([
        scoreBand(false, S.play),
        mineLine(false, S.play.mine, { right: "친구 칸은 1초쯤 늦게 차요" }),
        phoneSky(D("4와 6의 최소공배수", 140, 210, "sent", { slots: { n: 2, me: 1 } })),
        K.hint(SLOT_HINT, "accent", ""),
        choices(K, false),
      ]),
      ann: [
        "방울마다 아래에 우리 반 세 칸 — 친구가 맞히면 파랗게, 내 칸은 ✓. 셋째 칸이 차면 우리 반 방울입니다.",
        "«먼저 세 명» 규칙이 화면에 그대로 보입니다. 상대 반의 칸은 학생 화면에 없습니다(교사 · 큰 화면에만).",
        "점수는 위 한 줄로 작게.",
      ],
    },
    {
      id: "v2-phone-take-us",
      title: "2안 · 우리 반이 가져감",
      html: phone([
        scoreBand(false, S.us, { plus: "us" }),
        mineLine(false, S.us.mine, { plus: true, right: "친구 칸은 1초쯤 늦게 차요" }),
        phoneSky(D("4와 6의 최소공배수", 140, 210, "us", { slots: { n: 3, me: 1 }, flag: "우리 반 방울" })),
        notice(false, "us", "세 칸이 찼어요 — 우리 반 방울", "내 칸이 들어 있어요. 내가 보탠 방울 +1."),
        choices(K, false),
      ]),
      ann: ["셋째 칸이 차는 순간 방울이 파랗게 바뀝니다. 몇 번째로 맞혔는지는 말하지 않습니다(내 칸이 들었는지만)."],
    },
    {
      id: "v2-phone-take-them",
      title: "2안 · 상대 반이 가져감",
      html: phone([
        scoreBand(false, S.them, { plus: "them" }),
        mineLine(false, S.them.mine, { right: "친구 칸은 1초쯤 늦게 차요" }),
        phoneSky(
          D("4와 6의 최소공배수", 140, 196, "them", {
            slots: { n: 2, me: 1 },
            slotsThem: { n: 3 },
            slotLabel: true,
            flag: THEM.short,
          }),
        ),
        notice(false, "them", "한 칸 모자랐어요", "B반이 먼저 세 명을 채웠어요. 우리 반은 두 명이었어요."),
        choices(K, false),
      ]),
      ann: ["상대 반이 가져간 순간에만 B반의 세 칸이 한 번 보입니다 — «한 칸 차이»가 보여 아쉬움이 숫자가 아니라 칸으로 남습니다."],
    },
    {
      id: "v2-phone-end",
      title: "2안 · 한 판 끝(진 판 예시)",
      html: phone(
        battleEnd(K, false, {
          eyebrow: "대항전 · B반이 이겼어요",
          big: "9 : 11",
          unit: "방울",
          pose: "again",
          chips: ["내가 보탠 방울 3", "아무도 못 가져간 방울 4"],
          middle: dropTrail(false),
          items: [WRONG],
          buttons: BUTTONS,
          note: END_NOTE,
        }),
        { back: "오락실" },
      ),
      ann: [
        "진 판으로 그렸습니다 — 길잡이는 «다시» 자세, 말은 «B반이 이겼어요» 한 줄. 학생 개인의 잘잘못은 말하지 않습니다.",
        "방울 24개가 어디로 갔는지 차례대로 — ✓ 는 내가 보탠 방울.",
      ],
    },
  ];
  const pcs = [
    {
      id: "v2-pc-play",
      title: "2안 · PC · 놀이 중",
      html: pcPlay([
        scoreBand(true, S.play),
        mineLine(true, S.play.mine, { right: "친구 칸은 1초쯤 늦게 차요" }),
        pcSky(DP("4와 6의 최소공배수", "50%", 210, "sent", { slots: { n: 2, me: 1 } })),
        KP.hint(SLOT_HINT, "accent", ""),
        choices(KP, true),
        KP.keys(1, 4),
      ]),
      ann: ["하늘이 넓어 칸이 방울 아래에 넉넉히 섭니다."],
    },
    {
      id: "v2-pc-teacher",
      title: "2안 · 교사 진행판",
      html: teacher("반별 대항전", [
        LIVE_HEAD(),
        el("div", "display:grid; grid-template-columns:minmax(0, 1fr) 300px; gap:16px; align-items:start", [
          el("div", "display:grid; gap:16px; min-width:0", [
            panel(
              [
                el("span", "display:inline-flex; align-items:center; gap:16px; flex-wrap:wrap", [
                  tScore("us", S.play.us, 24),
                  el("span", `color:${T.muted}; font-weight:400`, ":"),
                  tScore("them", S.play.them, 24),
                  el("span", `color:${T.muted}; font-size:14px; font-weight:600`, ["남은 시간 ", el("b", `color:${T.accent}`, S.play.time)]),
                ]),
              ],
              [
                el("div", `margin:2px 0 8px; color:${T.muted}; font-size:13px; font-weight:700`, "내려오는 방울"),
                table(
                  "minmax(0, 1fr) 300px 110px",
                  [
                    ["4와 6의 최소공배수", tSlots(2, 2), "바닥까지 2.1초"],
                    ["12와 18의 최대공약수", tSlots(1, 2), "바닥까지 3.4초"],
                    ["56 ÷ 7", tSlots(1, 0), "바닥까지 5.0초"],
                    ["9 × 6", tSlots(0, 1), "바닥까지 6.2초"],
                  ].map((r) => r.map((c, i) => el("span", i === 2 ? `color:${T.muted}; font-size:13px` : "min-width:0", c))),
                  { head: ["식", "두 반의 세 칸", ""].map((h) => el("span", "", h)), rowH: 46 },
                ),
              ],
              { hmb: 12 },
            ),
            panel(
              ["정해진 방울", ex("예시 식")],
              [
                table(
                  "minmax(0, 1fr) 300px 80px",
                  [
                    ["8 × 7", tSlots(2, 3), sideTag("them", THEM.short)],
                    ["48 ÷ 6", tSlots(3, 1), sideTag("us", US.short)],
                    ["6과 9의 최소공배수", tSlots(2, 1), sideTag("none", "놓침")],
                  ].map((r) => r.map((c) => el("span", "min-width:0", c))),
                  { head: ["식", "두 반의 세 칸", "가져간 반"].map((h) => el("span", "", h)), rowH: 46 },
                ),
              ],
            ),
          ]),
          joinPanel(),
        ]),
      ]),
      ann: ["교사는 두 반의 세 칸을 나란히 봅니다 — 어느 방울에서 한 칸 차이로 갈렸는지가 보입니다."],
    },
  ];
  return { phones, pcs };
};
/** 방울 24개가 간 곳 — 차례대로(✓ = 내가 보탠 방울) */
function dropTrail(pc) {
  const ORDER = "ABBAMBABBAMABBABMBAABBMA"; // A 9 · B 11 · 놓침 4
  const MINE = new Set([3, 9, 19]);
  const size = pc ? 26 : 22;
  const dot = (c, i) =>
    el(
      "span",
      `display:grid; place-items:center; width:${size}px; height:${size}px; border-radius:50%; box-sizing:border-box; color:#fff;
       ${c === "A" ? `background:${SIDE.us.solid}` : c === "B" ? `background:${SIDE.them.solid}` : `background:#fff; border:2px solid ${T.track}`}`,
      MINE.has(i) ? icon(I.check, size - 8) : "",
    );
  const legend = (style, text) =>
    el("span", "display:inline-flex; align-items:center; gap:5px", [el("span", `width:12px; height:12px; border-radius:50%; box-sizing:border-box; ${style}`), text]);
  return el("div", `margin-top:10px; padding:12px 14px; background:#fff; border:1px solid ${T.track}; border-radius:14px`, [
    el("div", `color:${T.muted}; font-size:12px; font-weight:700; margin-bottom:8px`, "방울 24개가 간 곳 — 나온 차례대로"),
    el("div", `display:grid; grid-template-columns:repeat(12, ${size}px); justify-content:space-between; row-gap:6px`, [...ORDER].map(dot)),
    el("div", `display:flex; flex-wrap:wrap; gap:4px 12px; margin-top:8px; color:${T.muted}; font-size:11.5px; font-weight:600`, [
      legend(`background:${SIDE.us.solid}`, "우리 반"),
      legend(`background:${SIDE.them.solid}`, THEM.short),
      legend(`border:2px solid ${T.track}`, "아무도 못 가져감"),
      el("span", "", "✓ 내가 보탠 방울"),
    ]),
  ]);
}

/* ══ 3안 · 두 반의 물 높이 ════════════════════════════════════════════════ */
const STEP = (pc) => (pc ? 10 : 9);
const waterH = (pc, level) => Math.round(8 + level * STEP(pc));
const usWater = (pc, level, o = {}) =>
  el(
    "div",
    `position:absolute; left:0; right:0; bottom:0; height:${waterH(pc, level)}px; background:${SIDE.us.water};
     border-top:2px solid ${T.accent}`,
    [
      o.plus ? el("div", `position:absolute; left:0; right:0; top:0; height:${STEP(pc)}px; background:rgb(37 99 235 / 38%)`) : "",
      pad(
        el("span", "font-size:11px; font-weight:700; white-space:nowrap", `우리 물 ${level}칸${o.plus ? " · +1" : ""}`),
        "position:absolute; right:8px; top:6px; padding:1px 8px",
      ),
    ],
  );
const themTank = (K, pc, level, h, o = {}) =>
  el(
    "div",
    // 좁은 칸이라 K.skyBg 의 «폭 기준 175%»는 그림이 되풀이된다 — 높이 기준으로 한 장만 깐다
    `position:relative; flex:none; width:${pc ? 132 : 66}px; height:${h}px; border-radius:14px; overflow:hidden;
     background:${T.soft} url(${asset(THEME.board)}) 50% 50% / auto 170% no-repeat; border:1px solid ${T.control}`,
    [
      pad(
        [
          el("div", `font-size:${pc ? 13 : 11}px; font-weight:800; color:${T.nav}; white-space:nowrap`, THEM.short),
          el("div", `font-size:${pc ? 12 : 10.5}px; color:${T.muted}; white-space:nowrap`, "물"),
        ],
        "position:absolute; left:6px; right:6px; top:6px; padding:3px 4px; text-align:center",
      ),
      el(
        "div",
        `position:absolute; left:0; right:0; bottom:0; height:${waterH(pc, level)}px; background:${SIDE.them.water};
         border-top:2px solid ${T.nav}`,
        [
          o.plus ? el("div", `position:absolute; left:0; right:0; top:0; height:${STEP(pc)}px; background:rgb(20 36 61 / 40%)`) : "",
          pad(
            el("span", `font-size:11px; font-weight:800; white-space:nowrap; color:${T.nav}`, `${level}칸${o.plus ? " +1" : ""}`),
            "position:absolute; left:50%; top:6px; transform:translateX(-50%); padding:1px 6px",
          ),
        ],
      ),
    ],
  );
const v3 = () => {
  const K = H3.kit(false);
  const KP = H3.kit(true);
  const D = drop(false);
  const DP = drop(true);
  const H = 300;
  const HP = 320;
  const hud = (pc, s) =>
    el("div", "display:flex; align-items:center; justify-content:space-between; gap:10px; min-height:24px; margin-bottom:6px", [
      el("span", `color:${T.muted}; font-size:13px; font-weight:600; white-space:nowrap`, "반별 대항전 · 연산 산성비"),
      timeText(s.time, pc),
    ]);
  const row = (pc, ourKids, ourLevel, theirLevel, o = {}) =>
    el("div", `display:flex; gap:8px; margin-bottom:6px`, [
      sky(pc ? KP : K, [...ourKids, usWater(pc, ourLevel, { plus: o.usPlus })], pc ? HP : H, { flex: true, mb: 0 }),
      themTank(pc ? KP : K, pc, theirLevel, pc ? HP : H, { plus: o.themPlus }),
    ]);
  const caption = (pc) =>
    el(
      "p",
      `margin:0 0 6px; color:${T.muted}; font-size:${pc ? 12.5 : 11.5}px; line-height:1.45`,
      "물이 낮은 반이 이겨요. 놓친 방울과 B반이 가져간 방울만큼 우리 물이 올라요.",
    );
  const base = (Dx, pc) => [
    Dx("9 × 6", pc ? "8%" : 24, pc ? 30 : 24),
    Dx("56 ÷ 7", pc ? "66%" : 176, pc ? 60 : 64),
    Dx("12와 18의 최대공약수", pc ? "20%" : 14, pc ? 124 : 116, "target"),
  ];
  const phones = [
    {
      id: "v3-phone-play",
      title: "3안 · 놀이 중",
      html: phone([
        hud(false, S.play),
        mineLine(false, S.play.mine),
        row(false, [...base(D, false), D("4와 6의 최소공배수", 120, 186, "sent", { flag: "맞혔어요" })], 4, 5),
        caption(false),
        K.hint(TARGET_HINT, "accent", ""),
        choices(K, false),
      ]),
      ann: [
        "혼자 하는 산성비의 물을 그대로 두 반에 — 왼쪽이 우리 하늘과 물, 오른쪽 좁은 칸이 B반의 물입니다.",
        "우리가 가져간 방울은 B반 물로, B반이 가져간 방울은 우리 물로 떨어집니다. 낮은 쪽이 이깁니다.",
        "60초는 그대로 — 물이 다 차도 판은 끝나지 않게 그렸습니다(빈틈 12).",
      ],
    },
    {
      id: "v3-phone-take-us",
      title: "3안 · 우리 반이 가져감",
      html: phone([
        hud(false, S.us),
        mineLine(false, S.us.mine, { plus: true }),
        row(false, [...base(D, false), D("4와 6의 최소공배수", 124, 176, "us", { flag: "B반 물로" })], 4, 6, { themPlus: true }),
        caption(false),
        notice(false, "us", "우리 반이 가져갔어요", "B반 물이 한 칸 올라가요. 내가 보탠 방울이에요."),
        choices(K, false),
      ]),
      ann: ["가져간 방울이 «B반 물로» 날아가고 오른쪽 칸의 물이 한 칸 오릅니다."],
    },
    {
      id: "v3-phone-take-them",
      title: "3안 · 상대 반이 가져감",
      html: phone([
        hud(false, S.them),
        mineLine(false, S.them.mine),
        row(false, [...base(D, false), D("4와 6의 최소공배수", 110, 196, "them", { flag: "우리 물로" })], 5, 5, { usPlus: true }),
        caption(false),
        notice(false, "them", "B반이 먼저 가져갔어요", "우리 물이 한 칸 올라왔어요. 내 답은 늦었어요."),
        choices(K, false),
      ]),
      ann: ["B반이 가져간 방울이 남색으로 우리 물에 떨어집니다 — 놓친 방울과 같은 자리에서 끝납니다."],
    },
    {
      id: "v3-phone-end",
      title: "3안 · 한 판 끝",
      html: phone(
        battleEnd(K, false, {
          eyebrow: "대항전 · 물이 낮아 이겼어요",
          big: "13 : 16",
          unit: "칸",
          chips: [`내가 보탠 방울 ${S.end.mine}`, `가져온 방울 ${S.end.us} : ${S.end.them}`],
          middle: tanks(false),
          items: [WRONG],
          buttons: BUTTONS,
          note: END_NOTE,
        }),
        { back: "오락실" },
      ),
      ann: ["숫자가 «낮을수록 좋다»는 점이 다른 안과 거꾸로입니다 — 칩에 가져온 방울을 같이 둡니다."],
    },
  ];
  const pcs = [
    {
      id: "v3-pc-play",
      title: "3안 · PC · 놀이 중",
      html: pcPlay([
        hud(true, S.play),
        mineLine(true, S.play.mine),
        row(true, [...base(DP, true), DP("4와 6의 최소공배수", "50%", 214, "sent", { flag: "맞혔어요" })], 4, 5),
        caption(true),
        KP.hint(TARGET_HINT, "accent", ""),
        choices(KP, true),
        KP.keys(1, 4),
      ]),
      ann: ["B반의 물 칸이 넓어져 두 물을 견주기 쉽습니다."],
    },
    {
      id: "v3-pc-teacher",
      title: "3안 · 교사 진행판",
      html: teacher("반별 대항전", [
        LIVE_HEAD(),
        el("div", "display:grid; grid-template-columns:minmax(0, 1fr) 300px; gap:16px; align-items:start", [
          panel(
            [
              "두 반의 물",
              el("span", `margin-left:auto; color:${T.muted}; font-size:14px; font-weight:600`, ["남은 시간 ", el("b", `color:${T.accent}`, S.play.time)]),
            ],
            [
              el("div", "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:24px", [
                // 놀이 중: 우리 4 · B 3 · 놓침 1 → A 물 = 1 + 3, B 물 = 1 + 4
                teacherTank("us", US, S.play.miss + S.play.them, S.play.miss),
                teacherTank("them", THEM, S.play.miss + S.play.us, S.play.miss),
              ]),
              muted("물 = 놓친 방울 + 상대 반이 가져간 방울. 낮은 반이 이깁니다. 칸은 방울 24개 기준입니다.", "margin-top:12px"),
            ],
          ),
          joinPanel(),
        ]),
      ]),
      ann: ["교사 화면의 물은 그림 없는 막대 통입니다. 몇 칸이 «놓침»이고 몇 칸이 «상대가 가져감»인지 나눠 칠합니다."],
    },
  ];
  return { phones, pcs };
};
function tanks(pc) {
  const tank = (side, label, level, took) =>
    el("div", "display:grid; justify-items:center; gap:6px; min-width:0", [
      el(
        "div",
        `position:relative; width:100%; height:${pc ? 120 : 92}px; border-radius:10px; overflow:hidden; background:${T.wash};
         border:1px solid ${T.line}`,
        el("div", `position:absolute; left:0; right:0; bottom:0; height:${Math.round((level / 24) * 100)}%; background:${SIDE[side].water}; border-top:2px solid ${SIDE[side].bar}`),
      ),
      el("div", "display:flex; align-items:center; gap:6px; font-size:13px; font-weight:700; white-space:nowrap", [mark(side), label, el("b", `color:${SIDE[side].solid}`, `물 ${level}칸`)]),
      el("div", `color:${T.muted}; font-size:12px; white-space:nowrap`, `가져온 방울 ${took}`),
    ]);
  return el(
    "div",
    `margin-top:10px; display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:14px; padding:12px 14px; background:#fff;
     border:1px solid ${T.track}; border-radius:14px`,
    [tank("us", "우리 반", 13, S.end.us), tank("them", THEM.short, 16, S.end.them)],
  );
}
/** 교사의 물통 — 아래는 놓친 방울(빗금), 그 위는 상대 반이 가져간 방울(상대 반 색). 눈금 한 칸 = 방울 하나 */
function teacherTank(side, cls, level, missPart) {
  const H = 300;
  const cell = H / 24;
  const took = level - missPart;
  const other = side === "us" ? "them" : "us";
  const MISS = `repeating-linear-gradient(135deg, ${T.control} 0 5px, ${T.track} 5px 10px)`;
  const swatch = (bg) => el("span", `width:12px; height:12px; border-radius:3px; background:${bg}`);
  return el("div", "display:grid; gap:8px; min-width:0", [
    el("div", "display:flex; align-items:center; gap:8px; font-size:15px; font-weight:700", [mark(side, 14), cls.full, el("b", `margin-left:auto; font-size:22px; color:${SIDE[side].solid}`, `물 ${level}칸`)]),
    el(
      "div",
      `position:relative; height:${H}px; border-radius:10px; overflow:hidden; background:${T.wash}; border:1px solid ${T.line};
       background-image:repeating-linear-gradient(to top, transparent 0 ${cell - 1}px, ${T.neutral} ${cell - 1}px ${cell}px)`,
      [
        el("div", `position:absolute; left:0; right:0; bottom:0; height:${missPart * cell}px; background:${MISS}`),
        el("div", `position:absolute; left:0; right:0; bottom:${missPart * cell}px; height:${took * cell}px; background:${SIDE[other].bar}; opacity:0.8`),
      ],
    ),
    el("div", `display:flex; gap:12px; color:${T.muted}; font-size:12px; flex-wrap:wrap`, [
      el("span", "display:inline-flex; align-items:center; gap:5px", [swatch(MISS), `놓친 방울 ${missPart}`]),
      el("span", "display:inline-flex; align-items:center; gap:5px", [
        swatch(SIDE[other].bar),
        `${other === "us" ? US.short : THEM.short}이 가져감 ${took}`,
      ]),
    ]),
  ]);
}

/* ══ 4안 · 교실 큰 화면 중심 ══════════════════════════════════════════════ */
const v4 = () => {
  const K = H3.kit(false);
  const KP = H3.kit(true);
  const bigNote = (pc) =>
    el(
      "div",
      `display:flex; align-items:center; gap:10px; margin-bottom:8px; padding:${pc ? "10px 14px" : "8px 12px"}; border-radius:10px;
       background:${T.soft}; border:1px solid ${T.line}; color:${T.ink}; font-size:${pc ? 14 : 12.5}px; line-height:1.45`,
      [
        el("span", `flex:none; display:flex; color:${T.accentDeep}`, wsIcon("play", pc ? 22 : 20)),
        el("span", "min-width:0", "방울은 교실 큰 화면에서 내려와요. 폰에는 내 과녁만 떠요."),
      ],
    );
  const target = (pc, text, o = {}) =>
    (pc ? KP : K).sheet(
      [
        el("div", "display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px", [
          K.chip("지금 내 과녁"),
          el("span", `color:${T.muted}; font-size:12px`, o.sub ?? "큰 화면에서 내가 안 푼 가장 아래 방울"),
        ]),
        el(
          "div",
          `text-align:center; font-size:${pc ? 40 : 28}px; font-weight:800; letter-spacing:-0.5px; line-height:1.35; padding:${pc ? "14px 0 10px" : "8px 0 6px"}`,
          text,
        ),
        el("div", `text-align:center; color:${T.muted}; font-size:12px`, ["그다음 과녁 ", el("b", `color:${T.ink}`, o.next ?? "56 ÷ 7"), " ", ex("예시 식")]),
      ],
      { pad: pc ? "20px 28px 18px" : "14px 16px 14px", style: "margin-bottom:10px" },
    );
  const bigChoices = (Kx, pc) =>
    Kx.choices(
      PICKS.map((v, i) => Kx.choice(i + 1, v, "base", "", { minH: pc ? 84 : 92 })),
      pc ? "repeat(4, minmax(0, 1fr))" : 2,
    );
  const phones = [
    {
      id: "v4-phone-play",
      title: "4안 · 놀이 중(폰)",
      html: phone([
        bigNote(false),
        mineLine(false, S.play.mine, { right: "결과는 1초쯤 뒤에 와요" }),
        target(false, "12와 18의 최대공약수"),
        K.hint("답을 누르면 바로 보내요", "accent", ""),
        bigChoices(K, false),
      ]),
      ann: [
        "폰에는 하늘이 없습니다 — 과녁 식 하나와 보기 넷. 방울 · 두 반 점수는 교실 큰 화면에서 봅니다.",
        "보기가 커서 누르기 쉽고, 화면이 단순해 느린 폰에서도 같습니다.",
      ],
    },
    {
      id: "v4-phone-take-us",
      title: "4안 · 우리 반이 가져감(폰)",
      html: phone([
        notice(false, "us", "방금 — 우리 반이 가져갔어요", "4와 6의 최소공배수 · 내가 보탠 방울이에요."),
        mineLine(false, S.us.mine, { plus: true, right: "결과는 1초쯤 뒤에 와요" }),
        target(false, "12와 18의 최대공약수"),
        K.hint("답을 누르면 바로 보내요", "accent", ""),
        bigChoices(K, false),
      ]),
      ann: ["앞서 맞힌 방울의 결과가 1초쯤 뒤에 위 한 줄로 옵니다. 과녁은 이미 다음 식입니다."],
    },
    {
      id: "v4-phone-take-them",
      title: "4안 · 상대 반이 가져감(폰)",
      html: phone([
        notice(false, "them", "방금 — B반이 먼저 가져갔어요", "4와 6의 최소공배수 · 내 답은 늦었어요."),
        mineLine(false, S.them.mine, { right: "결과는 1초쯤 뒤에 와요" }),
        target(false, "12와 18의 최대공약수"),
        K.hint("답을 누르면 바로 보내요", "accent", ""),
        bigChoices(K, false),
      ]),
      ann: ["상대 반이 가져간 것도 같은 자리 한 줄로. 큰 화면에서는 그 방울이 남색으로 바뀝니다."],
    },
    {
      id: "v4-phone-end",
      title: "4안 · 한 판 끝(폰)",
      html: phone(
        [
          K.sheet(
            [
              el("div", `color:${T.accent}; font-size:12px; font-weight:700`, "반별 대항전 · 한 판 끝"),
              el("div", "font-size:22px; font-weight:800; letter-spacing:-0.5px; margin:2px 0 8px", "결과는 큰 화면에서 봐요"),
              plainTug(false, S.end),
            ],
            { pad: "14px 16px 16px", style: "margin-bottom:10px" },
          ),
          el("div", "display:flex; flex-wrap:wrap; gap:6px", [K.statChip(`내가 보탠 방울 ${S.end.mine}`), K.statChip(`아무도 못 가져간 방울 ${S.end.miss}`)]),
          el("div", `margin:12px 2px 6px; color:${T.muted}; font-size:13px; font-weight:700`, "틀린 식 1개 — 까닭과 함께"),
          K.reviewItem(WRONG),
          el("div", "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-top:12px", [K.button(BUTTONS[0]), K.button(BUTTONS[1], { soft: true })]),
          K.note(END_NOTE),
        ],
        { back: "오락실" },
      ),
      ann: ["판이 끝나는 장면은 큰 화면이 맡고, 폰은 결과 한 줄과 내 틀린 식만."],
    },
  ];
  /* 교실 큰 화면 — 학생이 보는 화면이라 학생 앱 모양(H3). 이름 없음 */
  const DB = drop(true);
  const bigScreen = el(
    "div",
    `position:relative; width:100%; height:${PC.h}px; box-sizing:border-box; overflow:hidden; color:${T.ink}; font-family:${FONT};
     font-size:14px; line-height:1.5; word-break:keep-all; background:${T.soft} url(${asset(THEME.board)}) center 66% / 150%`,
    el("div", "position:absolute; inset:0", [
      pad(teamScore("us", S.play.us, true, { full: true, big: 52 }), "position:absolute; left:24px; top:20px; padding:8px 18px; border-radius:16px", { "data-box": "1" }),
      pad(
        el("div", "display:grid; justify-items:center", [
          el("span", `color:${T.muted}; font-size:14px; font-weight:700`, "남은 시간"),
          el("b", `font-size:44px; font-weight:800; color:${T.accent}; line-height:1.1; font-variant-numeric:tabular-nums`, S.play.time),
        ]),
        "position:absolute; left:50%; top:20px; transform:translateX(-50%); padding:8px 22px; border-radius:16px",
        { "data-box": "1" },
      ),
      pad(teamScore("them", S.play.them, true, { full: true, big: 52 }), "position:absolute; right:24px; top:20px; padding:8px 18px; border-radius:16px", { "data-box": "1" }),
      DB("9 × 6", "10%", 170, "base", { big: true, slots: { n: 0 }, slotsThem: { n: 1 }, slotLabel: true, full: true }),
      DB("56 ÷ 7", "70%", 200, "base", { big: true, slots: { n: 1 }, slotsThem: { n: 0 }, slotLabel: true, full: true }),
      // 큰 화면은 반 전체가 같이 보므로 학생마다 다른 과녁(파란 테두리)을 그리지 않는다 — 과녁은 폰에만
      DB("12와 18의 최대공약수", "30%", 330, "base", { big: true, slots: { n: 1 }, slotsThem: { n: 2 }, slotLabel: true, full: true }),
      DB("4와 6의 최소공배수", "56%", 460, "base", { big: true, slots: { n: 2 }, slotsThem: { n: 2 }, slotLabel: true, full: true }),
      el("span", "position:absolute; right:24px; top:140px", ex("예시 식"), { "data-box": "1" }),
      pad(
        [
          el("span", "font-size:15px; font-weight:700", "방울마다 반에서 먼저 세 명이 맞히면 그 반 방울"),
          el("span", `color:${T.muted}; font-size:14px`, "아무도 못 가져간 방울 1 · 참여 A반 8 / 8 · B반 9 / 9"),
          el("span", "margin-left:auto; display:flex; gap:8px", [tBtn("큰 화면 닫기"), tBtn("판 끝내기", "danger")]),
        ],
        "position:absolute; left:24px; right:24px; bottom:20px; display:flex; align-items:center; gap:18px; padding:10px 14px 10px 18px; border-radius:14px",
        { "data-box": "1" },
      ),
    ], { "data-ct": "pc" }),
  );
  const pcs = [
    {
      id: "v4-pc-play",
      title: "4안 · PC · 놀이 중(학생)",
      html: pcPlay([
        bigNote(true),
        mineLine(true, S.play.mine, { right: "결과는 1초쯤 뒤에 와요" }),
        el("div", "max-width:860px; margin:0 auto", [target(true, "12와 18의 최대공약수"), KP.hint("답을 누르면 바로 보내요", "accent", ""), bigChoices(KP, true), KP.keys(1, 4)]),
      ]),
      ann: ["컴퓨터실에서 PC 로 할 때도 같은 짜임 — 과녁 하나와 키 1 ~ 4."],
    },
    {
      id: "v4-pc-bigscreen",
      title: "4안 · 교실 큰 화면(교사 PC → 프로젝터)",
      html: bigScreen,
      ann: [
        "교사가 진행판에서 «큰 화면으로»를 누르면 작업실 틀 없이 전체 화면 — 학생이 보는 화면이라 학생 앱 모양(H3 테마 하늘)입니다.",
        "방울마다 두 반의 세 칸이 함께 보입니다. 이름은 없습니다. 두 반이 다른 교실이면 교실마다 같은 화면을 띄웁니다.",
        "과녁(파란 테두리)은 그리지 않았습니다 — 학생마다 과녁이 달라 한 화면에 표시할 수 없어, 과녁 식은 폰에 글로 띄웁니다(빈틈 2).",
        "방울은 모든 화면에서 같은 서버 시각을 따라 내려오고, 정해짐은 1초 안에 반영됩니다.",
      ],
    },
  ];
  return { phones, pcs };
};

/* ══ 5안 · 시간차 대항전 ══════════════════════════════════════════════════ */
const v5 = () => {
  const K = H3.kit(false);
  const KP = H3.kit(true);
  const HUD5 = { game: "연산 산성비", combo: "", lead: "내 방울 6 · 남은 시간 ", now: "0:42", rest: "", misses: 2 };
  const classStrip = (pc) =>
    scene(
      pc ? 70 : 62,
      [
        pad(
          [
            el("div", "display:flex; align-items:center; gap:6px; font-size:13px; font-weight:700; white-space:nowrap", [mark("us"), "우리 반 평균", el("b", `color:${T.accentDeep}; font-size:${pc ? 17 : 15}px`, "11.5방울")]),
            el("div", `color:${T.muted}; font-size:11.5px; white-space:nowrap`, "8명 중 4명 끝냄"),
          ],
          `position:absolute; left:${pc ? 14 : 8}px; top:50%; transform:translateY(-50%)`,
          { "data-box": "1" },
        ),
        pad(
          [
            el("div", "display:flex; align-items:center; justify-content:flex-end; gap:6px; font-size:13px; font-weight:700; white-space:nowrap", [THEM.short, mark("them")]),
            el("div", `color:${T.muted}; font-size:11.5px; white-space:nowrap`, "12-12(목)에 해요"),
          ],
          `position:absolute; right:${pc ? 14 : 8}px; top:50%; transform:translateY(-50%); text-align:right`,
          { "data-box": "1" },
        ),
      ],
      { pos: BAND_CROP(pc)[0], size: BAND_CROP(pc)[1], style: `border:1px solid ${T.control}; border-radius:14px; margin-bottom:8px` },
    );
  const D = drop(false);
  const DP = drop(true);
  const soloSky = (pc) =>
    el(
      "div",
      `position:relative; height:${pc ? 300 : 278}px; border-radius:14px; overflow:hidden; margin-bottom:10px; ${(pc ? KP : K).skyBg()}`,
      [
        ...(pc
          ? [DP("9 × 6", "8%", 34), DP("56 ÷ 7", "71%", 70), DP("12와 18의 최대공약수", "27%", 140), DP("4와 6의 최소공배수", "52%", 200, "target")]
          : [D("9 × 6", 30, 30), D("56 ÷ 7", 226, 74), D("12와 18의 최대공약수", 20, 128), D("4와 6의 최소공배수", 148, 190, "target")]),
        (pc ? KP : K).water(2),
        el("span", "position:absolute; right:10px; top:10px", ex("예시 식"), { "data-box": "1" }),
      ],
    );
  const LCM = ["10", "12", "18", "24"];
  const soloChoices = (Kx, pc) =>
    Kx.choices(LCM.map((v, i) => Kx.choice(i + 1, v, "base", "", { minH: pc ? 64 : 56 })), pc ? "repeat(4, minmax(0, 1fr))" : 2);
  const avgRow = (side, label, avg, done, pc) =>
    el("div", "display:grid; gap:4px", [
      el("div", "display:flex; align-items:center; justify-content:space-between; gap:10px", [
        el("span", "display:inline-flex; align-items:center; gap:7px; font-size:14px; font-weight:700", [mark(side), label]),
        el("span", `font-size:13px; color:${T.muted}; white-space:nowrap`, [el("b", `font-size:${pc ? 18 : 16}px; color:${SIDE[side].solid}`, `${avg}방울`), ` · ${done}`]),
      ]),
      el("div", `height:8px; border-radius:4px; background:${T.track}; overflow:hidden`, el("div", `width:${(avg / 20) * 100}%; height:100%; background:${SIDE[side].bar}`)),
    ]);
  const statusCard = (pc) =>
    el("div", `margin-top:10px; display:grid; gap:10px; padding:12px 14px; background:#fff; border:1px solid ${T.track}; border-radius:14px`, [
      avgRow("us", "우리 반 평균", "13.4", "8명 중 6명 끝냄", pc),
      el("div", "display:flex; align-items:center; justify-content:space-between; gap:10px", [
        el("span", "display:inline-flex; align-items:center; gap:7px; font-size:14px; font-weight:700", [mark("them"), THEM.short]),
        el("span", `font-size:13px; color:${T.muted}`, "12-12(목) 수업 시간에 해요"),
      ]),
      el("div", `color:${T.muted}; font-size:12px`, "두 반이 다 끝나면 결과가 오락실에 떠요."),
    ]);
  const resultCard = (pc) =>
    el("div", `margin-top:10px; display:grid; gap:12px; padding:12px 14px; background:#fff; border:1px solid ${T.track}; border-radius:14px`, [
      avgRow("us", "우리 반 평균", "13.6", "8명 중 8명", pc),
      avgRow("them", `${THEM.short} 평균`, "12.1", "9명 중 8명", pc),
      el("div", `color:${T.muted}; font-size:12px`, "평균은 판을 끝낸 학생으로 냈어요."),
    ]);
  const phones = [
    {
      id: "v5-phone-play",
      title: "5안 · 놀이 중",
      html: phone([classStrip(false), ...K.stage(HUD5, [soloSky(false), K.hint("가장 아래 방울의 답을 골라요", "accent", ""), soloChoices(K, false)], { sky: true })], {
        crumb: "시간차 대항전 · A반 대 B반",
        back: "그만하기",
      }),
      ann: [
        "실시간이 없습니다 — 판은 혼자 하는 산성비 그대로(물 · 놓친 방울 5개), 두 반이 같은 씨앗의 판을 받을 뿐입니다.",
        "위 띠에 우리 반 평균(끝낸 학생까지)과 B반이 할 날. 내 방울이 평균에 들어갑니다.",
      ],
    },
    {
      id: "v5-phone-end",
      title: "5안 · 한 판 끝(B반은 아직)",
      html: phone(
        battleEnd(K, false, {
          eyebrow: "시간차 대항전 · 한 판 끝",
          big: "15",
          unit: "방울 · 우리 반 평균에 들어갔어요",
          rider: false,
          chips: ["놓친 방울 3", "최고 연속 7문제"],
          middle: statusCard(false),
          items: [WRONG],
          buttons: BUTTONS,
          note: "결과는 B반까지 끝난 뒤에 나와요.",
        }),
        { back: "오락실", crumb: "시간차 대항전 · A반 대 B반" },
      ),
      ann: ["끝나도 승패는 아직 없습니다 — 우리 반 평균과 B반이 할 날만."],
    },
    {
      id: "v5-phone-result",
      title: "5안 · 두 반 결과(다음 날)",
      html: phone(
        battleEnd(K, false, {
          eyebrow: "시간차 대항전 · 이겼어요",
          big: "13.6 : 12.1",
          unit: "평균",
          rider: false,
          chips: ["내 방울 15", "12-11 · 12-12"],
          middle: resultCard(false),
          items: [],
          buttons: [BUTTONS[0]],
          note: "B반이 12-12(목)에 끝내서 결과가 나왔어요.",
        }),
        { back: "오락실", crumb: "시간차 대항전 · A반 대 B반" },
      ),
      ann: ["B반이 끝난 뒤 오락실에 들어오면 한 번 뜹니다. 반 평균만 견주고 학생 이름은 없습니다."],
    },
  ];
  const pcs = [
    {
      id: "v5-pc-play",
      title: "5안 · PC · 놀이 중",
      html: pcPlay(
        [
          classStrip(true),
          ...KP.stage(HUD5, [soloSky(true), KP.hint("가장 아래 방울의 답을 골라요", "accent", ""), soloChoices(KP, true)], { sky: true }),
          KP.keys(1, 4),
        ],
        { crumb: "시간차 대항전 · A반 대 B반", back: "그만하기" },
      ),
      ann: ["혼자 하는 산성비 PC 화면에 반 띠 한 줄만 더했습니다."],
    },
    {
      id: "v5-pc-teacher",
      title: "5안 · 교사 진행판(시간차)",
      html: teacher("반별 대항전", [
        pageHead("반별 대항전 — 시간차", "초5 A반 대 초5 B반 · 약수와 배수 · 60초 · 두 반이 같은 판(씨앗 하나)", [tBtn("판 닫기", "danger")]),
        el("div", "display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:16px; margin-bottom:16px", [
          panel(
            el("span", "display:flex; align-items:center; gap:8px; width:100%", [mark("us", 14), US.full, el("span", `margin-left:auto; padding:2px 10px; border-radius:6px; background:${T.doneBg}; color:${T.done}; font-size:12px; font-weight:700`, "진행 중")]),
            [
              el("div", "display:flex; align-items:baseline; gap:10px; margin-bottom:4px", [el("b", `font-size:34px; font-weight:800; color:${T.accentDeep}`, "13.4"), el("span", `color:${T.muted}`, "방울 · 끝낸 학생 평균")]),
              el("div", `height:10px; border-radius:5px; background:${T.track}; overflow:hidden; margin-bottom:10px`, el("div", `width:75%; height:100%; background:${T.accent}`)),
              el("div", "font-size:14px", "끝낸 학생 6 / 8명 · 오늘 16:10 ~ 17:00"),
              el("div", `margin-top:6px; color:${T.muted}; font-size:13px`, ["아직: 장예린 · 윤서준 ", ex("이름은 예시")]),
              el("div", "display:flex; gap:8px; margin-top:14px", [tBtn("A반 닫기")]),
            ],
          ),
          panel(
            el("span", "display:flex; align-items:center; gap:8px; width:100%", [mark("them", 14), THEM.full, el("span", `margin-left:auto; padding:2px 10px; border-radius:6px; background:${T.neutral}; color:${T.muted}; font-size:12px; font-weight:700`, "예정")]),
            [
              el("div", "display:flex; align-items:baseline; gap:10px; margin-bottom:4px", [el("b", `font-size:34px; font-weight:800; color:${T.muted}`, "—"), el("span", `color:${T.muted}`, "아직 안 함")]),
              el("div", `height:10px; border-radius:5px; background:${T.track}; margin-bottom:10px`),
              el("div", "font-size:14px", "12-12 (목) 16:10 ~ 17:00 수업에 열림"),
              el("div", `margin-top:6px; color:${T.muted}; font-size:13px`, "열리기 전에는 B반 학생의 오락실에 줄이 없습니다."),
              el("div", "display:flex; gap:8px; margin-top:14px", [tBtn("시간 바꾸기"), tBtn("지금 열기")]),
            ],
          ),
        ]),
        panel("견주는 법", [
          el(
            "ul",
            "margin:0; padding-left:18px; display:grid; gap:4px; font-size:14px",
            [
              "두 반이 같은 판(같은 방울 · 같은 차례)을 제 수업 시간에 합니다. 실시간 연결은 쓰지 않습니다.",
              "반의 점수는 판을 끝낸 학생의 평균입니다. 안 한 학생은 평균에 넣지 않습니다.",
              "두 반이 모두 닫히면 학생 오락실에 결과가 한 번 뜹니다.",
            ].map((t) => el("li", "", t)),
          ),
        ]),
      ]),
      ann: ["반마다 연 시각 · 끝낸 학생 수 · 평균. 이름은 «아직 안 한 학생»에만(교사에게만)."],
    },
  ];
  return { phones, pcs };
};

/* ══ 시안 문서의 글 ══════════════════════════════════════════════════════ */
const VARIANTS = [
  {
    key: "v1",
    code: "1안",
    name: "줄다리기 막대",
    line: "위 띠가 두 반의 막대 — 방울마다의 사정은 안 보이고 막대 하나로 견준다",
    needs: "실시간(1초 다시 받기)",
    build: v1,
  },
  {
    key: "v2",
    code: "2안",
    name: "방울 위 세 칸",
    line: "방울마다 우리 반 세 칸이 차오른다 — «먼저 세 명»이 화면에 그대로 보인다",
    needs: "실시간(1초 다시 받기)",
    build: v2,
  },
  {
    key: "v3",
    code: "3안",
    name: "두 반의 물 높이",
    line: "혼자 하는 산성비의 물을 두 반에 — 가져간 방울은 상대 물로, 낮은 반이 이긴다",
    needs: "실시간(1초 다시 받기)",
    build: v3,
  },
  {
    key: "v4",
    code: "4안",
    name: "교실 큰 화면 중심",
    line: "하늘은 교실 큰 화면에만 — 학생 폰에는 과녁 식 하나와 보기 넷",
    needs: "실시간 + 교실마다 큰 화면(교사 PC · 프로젝터)",
    build: v4,
  },
  {
    key: "v5",
    code: "5안",
    name: "시간차 대항전",
    line: "실시간 없이 — 반마다 제 수업 시간에 같은 판, 끝에 반 평균을 견준다",
    needs: "없음(실시간 연결 없이 됨)",
    build: v5,
  },
];
const DELAY = {
  v1: "내 방울 «맞혔어요» 점선 → 1초 안에 파랑/남색. 막대는 1초마다.",
  v2: "친구 칸이 1초쯤 늦게 찬다 — 늦음이 칸으로 보인다.",
  v3: "물이 1초마다 오른다. 내 방울은 1안과 같다.",
  v4: "폰은 앞 방울의 결과를 1초 뒤 한 줄로. 큰 화면은 하나라 기기끼리 어긋남이 없다.",
  v5: "늦음이 없다 — 결과는 두 반이 다 끝난 뒤.",
};
const PICK = [
  "<b>2안(방울 위 세 칸)을 바탕으로, 위 한 줄 점수 자리에 1안의 막대를 얹는 것</b>을 권합니다. «먼저 세 명»이 이번에 새로 정한 규칙인데, 그것이 방울마다 보이는 것은 2안뿐입니다. 맞혔는데 방울을 못 가져온 까닭(한 칸 모자람)이 칸으로 남아 억울함이 적고, 1초 늦음도 «친구 칸이 늦게 찬다»로 자연스럽게 드러납니다.",
  "1안만으로는 규칙이 안 보여, 맞힌 답이 «안 센 답»이 될 때 까닭을 말로만 들어야 합니다. 3안은 숫자가 거꾸로(낮을수록 이김)이고 «가져가기»가 «상대 물에 붓기»로 읽힙니다. 4안은 교실마다 큰 화면과 교사 PC 가 묶이는 날에만 됩니다 — 진행판의 «큰 화면으로» 단추로 2안에 덧붙일 수 있습니다.",
  "<b>5안(시간차)은 실시간이 안 되는 날의 둘째 방식으로 같이</b> 두기를 권합니다. 새 연결 없이 지금 혼자 하는 산성비에 «같은 씨앗»과 «반 평균»만 더하면 되어 먼저 낼 수도 있습니다.",
  "결정이 아니라 리드의 추천입니다.",
];
const GAPS = [
  "<b>찍기</b> — 보기가 넷이라 반에서 여럿이 마구 누르면 «세 명»이 빨리 찹니다. 틀린 답의 값이 정해져야 합니다(여쭐 것 3). 그림에는 틀린 순간을 그리지 않았습니다.",
  "<b>한 학생은 한 방울에 한 번</b> — 같은 학생이 세 칸을 다 채울 수 없으니, 맞힌 뒤에는 과녁이 다음 방울로 옮겨 갑니다. 그래서 과녁은 «가장 아래 방울»이 아니라 «내가 아직 안 푼 가장 아래 방울(파란 테두리)»로 그렸습니다. 혼자 하는 산성비와 말이 다릅니다. 과녁이 학생마다 달라 4안의 큰 화면에는 과녁을 표시할 수 없습니다.",
  "<b>파랑이 두 뜻</b> — 과녁의 파란 테두리(H3 의 정해진 표시)와 «우리 반» 색이 둘 다 <code>--learn-accent</code> 계열입니다. 과녁은 옅은 면 + 테두리, 우리 반 방울은 꽉 찬 면으로 갈랐지만 한 화면에 둘이 같이 나옵니다. 대항전에서 우리 반 색을 따로 둘지는 Hi-fi 에서 볼 일입니다.",
  "<b>느린 학생</b> — 빠른 세 명이 차는 순간 나머지의 맞은 답은 세지 않습니다. «내가 보탠 방울 0»인 학생이 생기기 쉽습니다(여쭐 것 4).",
  "<b>반 크기</b> — «먼저 세 명»은 사람이 많은 반이 유리합니다(빠른 세 명을 뽑을 사람이 많다). 5명 반은 60%가, 15명 반은 20%가 맞히면 됩니다(여쭐 것 2).",
  "<b>시계</b> — 방울의 높이는 서버가 준 시작 시각부터 기기가 잽니다. 기기 시계가 어긋나면 방울 높이가 기기마다 조금 다르고, «바닥에 닿음(놓침)»은 서버 시각으로 정해 화면에서는 아직 떠 있는 방울이 «놓침»이 될 수 있습니다(0.5초 안팎). 시작 때 서버 시각과의 차이를 한 번 재 두면 줄어듭니다.",
  "<b>편 정하기</b> — <code>Student.classId</code> 는 하나지만 <code>StudentEnrollment</code> 는 반 여럿에 걸릴 수 있습니다(반 이동 중 등). 대항전의 편은 <code>Student.classId</code> 로 정하는 것이 단순합니다. 두 반 모두에 걸린 학생은 막아야 합니다.",
  "<b>늦게 들어온 학생 · 끊긴 학생</b> — «시작 전» 화면에는 «진행 중인 판에 바로 들어온다»로 적었습니다. 끊겼다 돌아오면 같은 판의 지금 자리로 들어옵니다. 들어오기 전의 방울은 그 학생에게 없습니다.",
  "<b>1초마다 다시 받기의 값</b> — 두 반 17명이면 판 하나에 초당 17번, 60초에 1,000번 남짓입니다. 서버리스 함수 · DB 연결 수를 먼저 재 볼 일입니다. 답을 보내는 요청의 답으로 «그 방울의 지금 상태»를 같이 돌려주면 내 답의 결과는 기다림 없이 옵니다(그림이 그렇게 가정했습니다).",
  "<b>시간차의 판 새기</b> — 같은 씨앗이면 먼저 한 반이 식과 답을 알려 줄 수 있습니다. 식의 꼴과 차례는 같고 수만 다르게(같은 난이도) 할지 정해야 합니다.",
  "<b>시간차 평균의 분모</b> — 판을 끝낸 학생만으로 그렸습니다. 안 한 학생이 많은 반은 평균이 흔들립니다. 반 인원의 몇 % 이상이 끝내야 결과를 낼지 정할 수 있습니다.",
  "<b>3안의 물이 다 차면</b> — 60초 고정이라 판은 끝나지 않게 그렸습니다(넘칠 뿐). 혼자 하는 산성비는 놓친 방울 5개로 끝나서 말이 다릅니다.",
  "<b>교사 메뉴의 자리</b> — 대항전을 «오늘의 기억 · SRS» 아래로 임시로 그렸습니다. 오락실의 교사 쪽 자리가 아직 없습니다.",
  "<b>두 반의 학년이 다르면</b> — 내용은 하나라 교사가 «내용»에서 아래 학년 쪽을 고르게 됩니다. 반 고르기 창은 지금 학년을 가리지 않게 그렸습니다.",
];
const ASK = [
  "<b>어느 안으로 갈까요.</b> 실시간은 1 ~ 4안 가운데(섞으셔도 됩니다 — 예: 2안의 세 칸 + 1안의 막대 · 교실 큰 화면은 덧붙이기), 시간차(5안)는 실시간이 안 되는 날의 둘째 방식으로 같이 둘지. 물 높이(3안)를 대항전에도 둘지도 이 물음에 들어 있습니다.",
  "<b>반 인원이 다를 때 «먼저 세 명»</b> — 그대로 세 명(사람이 많은 반이 유리 — 5명 반 대 15명 반이면 5명 반은 60%가 맞혀야 함) · 반 인원에 맞춰(예: 반의 3분의 1, 적어도 2명).",
  "<b>틀린 답</b> — 아무 일 없음 · 그 방울은 나에게 잠김(다음 방울로) · 2초 쉬기. 보기가 넷이라 마구 누르면 «세 명»이 빨리 찹니다.",
  "<b>늦게 맞힌 답</b> — 학생 화면에 «내가 보탠 방울»만(그림) · «내가 맞힌 식»도 같이. 빠른 세 명이 차는 순간 나머지의 맞은 답은 세지 않아, 느린 학생은 «보탠 방울 0»이 되기 쉽습니다.",
];

/* ══ 화면 모으기 ══════════════════════════════════════════════════════════ */
const renderAll = (assetUrl) => {
  setAssetUrl(assetUrl);
  return {
    common: common(),
    variants: VARIANTS.map((v) => ({ ...v, ...v.build() })),
  };
};

/* ══ ① 저장소 시안 HTML ═════════════════════════════════════════════════ */
const forDoc = renderAll((path) => `../../../public/images/${path}`);
const li = (list) => list.map((t) => `<li>${t}</li>`).join("");
const figure = (shot, pc) => `
<figure class="shot${pc ? " pc" : ""}" id="${shot.id}">
  <figcaption>${shot.title}</figcaption>
  <div class="${pc ? "pcframe" : "phone"}">${shot.html}</div>
  ${shot.ann?.length ? `<ul class="ann">${li(shot.ann)}</ul>` : ""}
</figure>`;
const countShots = (r) =>
  r.common.phone.length + r.common.pc.length + r.variants.reduce((n, v) => n + v.phones.length + v.pcs.length, 0);
const CHECK_PLACEHOLDER = `<li>아직 재지 않았습니다 — <code>node scripts/design/build-math-arcade-battle-wire.mjs --capture</code> 로 재면 여기에 적힙니다.</li>`;

const buildDoc = (checkedHtml) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>수학 오락실 — 반별 대항전 Wire 다섯 안 (2026-12-11)</title>
<style>
@font-face{font-family:Pretendard;src:url('../../../public/fonts/PretendardVariable.woff2') format('woff2');font-weight:100 900;font-display:swap}
:root{--ink:${T.ink};--muted:${T.muted};--accent:${T.accent};--track:${T.track};--warn:${T.warn};--warn-bg:${T.warnBg}}
*{box-sizing:border-box}
body{margin:0;background:#e3e7ee;color:var(--ink);font-family:${FONT};font-size:14px;line-height:1.6;word-break:keep-all}
h1,h2,h3,p,ol,ul{margin:0}
button{font:inherit;color:inherit}
button:not(:disabled){cursor:pointer}
code{font-size:12.5px;background:#f1f3f7;padding:0 4px;border-radius:4px}
.doc{padding:30px 40px 6px}
.doc h1{font-size:24px;line-height:1.35}
.doc .sub{color:var(--muted);margin-top:4px;max-width:1240px}
.exmark{display:inline-block;padding:1px 8px;border-radius:6px;background:var(--warn-bg);color:var(--warn);font-size:12px;font-weight:700;vertical-align:2px}
.block{background:#fff;border:1px solid var(--track);border-radius:14px;margin:18px 40px;padding:24px 28px;width:1320px}
.block h2{font-size:19px;margin-bottom:10px}
.block h3{font-size:15px;margin:18px 0 6px}
.block p,.block li{font-size:14px}
.block ul,.block ol{padding-left:20px}
.block li{margin:3px 0}
.block .muted{color:var(--muted)}
.tbl{border-collapse:collapse;width:100%;font-size:13.5px}
.tbl th,.tbl td{border-bottom:1px solid var(--track);padding:7px 9px;text-align:left;vertical-align:top}
.tbl thead th{color:var(--muted);font-weight:700;background:#fafbfd}
.swatch{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-right:4px}
.vtag{display:inline-grid;place-items:center;min-width:40px;height:26px;padding:0 6px;border-radius:8px;background:var(--accent);color:#fff;font-weight:800;font-size:13px;margin-right:8px;vertical-align:-1px}
.ask li{margin:8px 0}
.variant{background:#fff;border:1px solid var(--track);border-radius:14px;margin:26px 40px;padding:24px 28px;width:max-content}
.variant > header{max-width:1320px}
.variant > header h2{font-size:20px}
.variant > header h2 small{font-weight:400;color:var(--muted);font-size:14px;margin-left:8px}
.variant h3{font-size:14px;margin-top:26px;color:var(--muted)}
.row{display:flex;gap:30px;align-items:flex-start;margin-top:14px}
figure.shot{margin:0;width:390px}
figure.shot.pc{width:${PC.w}px}
figure.shot figcaption{font-size:13.5px;font-weight:700;margin-bottom:8px}
.ann{margin:10px 0 0;padding-left:18px;color:var(--muted);font-size:12.5px;line-height:1.55}
.ann li{margin:2px 0}
.phone{width:390px;height:844px;border-radius:24px;overflow:hidden;outline:1px solid #aab4c3;box-shadow:0 3px 14px rgba(20,36,61,.14)}
.pcframe{width:${PC.w}px;height:${PC.h}px;border-radius:12px;overflow:hidden;outline:1px solid #aab4c3;box-shadow:0 3px 14px rgba(20,36,61,.14)}
body.cap .phone,body.cap .pcframe{border-radius:0;box-shadow:none;outline:0}
</style>
</head>
<body>
<div class="doc">
  <h1>수학 오락실 — 반별 대항전(연산 산성비) Wire 다섯 안 <span class="exmark">이름 · 반 · 점수 · 식은 예시</span></h1>
  <p class="sub">같은 학원의 두 반이 산성비 한 판을 겨룹니다(D-07 Wire · 2026-12-11). 학생 화면은 정해진 H3 «테마 세계»의 부품으로, 교사 화면은 작업실 모양으로 그렸습니다. 안마다 폰 390 × 844 — 놀이 중 · 우리 반이 가져감 · 상대 반이 가져감 · 한 판 끝, PC 1280 × 800 — 학생 놀이 중 · 교사 진행판(또는 교실 큰 화면). 모든 안에 같은 «공통 한 벌»(교사가 여는 화면 · 학생이 들어가는 자리 · 시작 기다림)이 앞에 있습니다. 모두 ${countShots(forDoc)}장.</p>
</div>

<section class="block" id="notes">
  <h2>먼저 읽을 것</h2>
  <h3>정해진 규칙 — 원장님 2026-12-11 «추천 진행시작»</h3>
  <ol>
    <li>같은 학원의 <b>두 반이 같은 시각에</b> 산성비 한 판(60초)을 합니다. 두 반 화면에 <b>같은 방울이 같은 차례로</b> 내려옵니다(서버가 씨앗과 시작 시각을 나눠 줌).</li>
    <li><b>«먼저»는 반 단위</b>입니다. 한 반에서 <b>먼저 세 명</b>이 그 방울을 맞히면 그 반이 가져갑니다 — 그 방울은 두 반 모두에서 사라집니다. 빠른 한 명으로는 못 가져갑니다.</li>
    <li>모두가 계속 답합니다. 입력은 혼자 하는 산성비와 같은 <b>보기 넷 번호 고르기</b>(폰은 번호 동그라미 · PC 는 키 1 ~ 4 — §8.18).</li>
    <li>학생 화면에는 <b>반 점수와 «내가 보탠 방울»</b>(내 답이 우리 반 먼저 세 명 안에 든 방울 수)만 보입니다. 개인 빠르기 순위 · 다른 학생 이름은 없습니다(미성년자 서열 — <code>srs-overhaul-20261006.md</code> §5).</li>
    <li>두 반이 같은 시각에 없을 때를 위한 <b>«시간차 대항전»</b>(반마다 제 수업 시간에 같은 판 · 반 평균으로 견줌 — 실시간 없이 됨)도 추천에 들어 있었습니다 → 5안.</li>
  </ol>
  <h3>지금 코드의 사실</h3>
  <ul>
    <li><b>실시간 수단이 저장소에 없습니다</b>(<code>package.json</code> 에 실시간 의존물 0 · <code>src</code> 에 실시간 연결 0). 그래서 <b>서버가 답을 받아 차례를 정하고, 화면은 1초 안팎마다 반 점수를 다시 받습니다</b>(새 외부 서비스 없이 — 리드의 기술 선택).</li>
    <li>그래서 <b>같은 반 친구가 방금 맞힌 것은 최대 1초쯤 늦게 보입니다.</b> 모든 안이 이 늦음을 숨기지 않게 그렸습니다 — ① 내 답의 결과는 보낸 요청의 답으로 바로 ② 친구 · 상대 반의 움직임은 1초마다 ③ 이미 정해진 방울에 답하면 «늦었어요 — B반이 먼저…»를 그대로 말합니다. 화면의 한 줄 «친구 답은 1초쯤 늦게 보여요».</li>
    <li>학생은 로그인하면 반이 정해집니다(<code>Student.classId</code> · <code>StudentEnrollment</code>). 참가 코드는 없습니다.</li>
    <li>새 표(대항전 · 답)와 교사가 판을 여는 화면은 시안 뒤의 일입니다.</li>
  </ul>
  <h3>모든 안에 같게 둔 것</h3>
  <ul>
    <li><b>학생 화면은 H3 «테마 세계»</b>(위 띠 · 테마 하늘 · 흰 받침 위의 글 · 탈것 · 길잡이 «안내 · 다시 · 마침» 자세) — <code>scripts/design/math-arcade-hifi/</code> 의 키트와 H3 옷을 그대로 불러 썼습니다. 테마는 «하늘섬», 길잡이는 «담비». 그림은 전부 제품에 있는 것이고 새 그림 자리는 없습니다.</li>
    <li><b>두 반의 색</b>(학생 토큰 안에서): <span class="swatch" style="background:${T.accent}"></span>우리 반 = <code>--learn-accent</code> ${T.accent}(막대 · 물) · 흰 글이 얹히는 면은 <code>--learn-accent-hover</code> ${T.accentDeep}(대비 5.2:1) · 옅은 면 <code>--learn-soft</code> · 선 <code>--learn-line</code> / <span class="swatch" style="background:${T.nav}"></span>상대 반 = <code>--learn-nav</code> ${T.nav} · 옅은 면 <code>--learn-neutral</code> · 선 <code>--learn-control</code> / <span class="swatch" style="background:${T.track}"></span>아무도 못 가져간 방울 = <code>--learn-track</code>. 학생 화면에서는 «우리 반»이 늘 파랑입니다(B반 학생의 화면에서는 B반이 파랑). 교사 화면에서는 먼저 고른 반이 파랑입니다.</li>
    <li><b>과녁은 «파란 테두리 방울»</b> — 내가 아직 안 푼 가장 아래 방울. 내가 맞힌 방울은 점선 테두리로 남아 반의 결과를 기다립니다(빈틈 2).</li>
    <li><b>한 판 끝</b>에는 반 점수 · «내가 보탠 방울» · 내 틀린 식(까닭과 함께 — 혼자 하는 산성비와 같은 꼴)만. «한 판 더»는 없습니다 — 다음 대항전은 선생님이 엽니다.</li>
    <li><b>교사 화면에는 학생의 그림 장식을 넣지 않았습니다</b>(DESIGN.md §1.2). 4안의 «교실 큰 화면»만 학생이 보는 화면이라 H3 모양입니다. 이름은 교사 화면에만, 큰 화면에는 없습니다.</li>
  </ul>
  <h3>안마다 한 줄</h3>
  <table class="tbl">
    <thead><tr><th style="width:190px">안</th><th>짜임</th><th style="width:330px">1초 늦음이 드러나는 곳</th><th style="width:230px">필요한 것</th></tr></thead>
    <tbody>
${VARIANTS.map((v) => `      <tr><th><span class="vtag">${v.code}</span>${v.name}</th><td>${v.line}</td><td>${DELAY[v.key]}</td><td>${v.needs}</td></tr>`).join("\n")}
    </tbody>
  </table>
  <h3>리드 추천 <small class="muted">— 결정이 아닙니다</small></h3>
  <ul>${li(PICK)}</ul>
</section>

<section class="variant" id="common">
  <header>
    <h2><span class="vtag">공통</span>모든 안이 같이 쓰는 한 벌<small>교사가 여는 화면 · 학생이 들어가는 자리 · 시작 기다림</small></h2>
  </header>
  <h3>폰 390 × 844 — 학생</h3>
  <div class="row">${forDoc.common.phone.map((s) => figure(s, false)).join("")}</div>
  <h3>PC 1280 × 800 — 교사</h3>
  <div class="row">${forDoc.common.pc.slice(0, 2).map((s) => figure(s, true)).join("")}</div>
  <div class="row">${forDoc.common.pc.slice(2).map((s) => figure(s, true)).join("")}</div>
</section>
${forDoc.variants
  .map(
    (v) => `
<section class="variant" id="${v.key}">
  <header>
    <h2><span class="vtag">${v.code}</span>${v.name}<small>${v.line}</small></h2>
  </header>
  <h3>폰 390 × 844 — 학생</h3>
  <div class="row">${v.phones.map((s) => figure(s, false)).join("")}</div>
  <h3>PC 1280 × 800</h3>
  <div class="row">${v.pcs.map((s) => figure(s, true)).join("")}</div>
</section>`,
  )
  .join("\n")}

<section class="block" id="gaps">
  <h2>그리면서 본 빈틈</h2>
  <ol>${li(GAPS)}</ol>
</section>

<section class="block" id="checked">
  <h2>재 본 것</h2>
  <ul>${checkedHtml}</ul>
</section>

<section class="block" id="ask">
  <h2>여쭐 것 <small class="muted" style="font-weight:400;font-size:14px">— 원장님께</small></h2>
  <ol class="ask">${li(ASK)}</ol>
</section>
</body>
</html>
`;
/* «재 본 것»은 --capture · --compare-canvas 가 채운다. 그 둘 없이 다시 지을 때(예: --canvas 만)는 앞서 잰 줄을 그대로 둔다 */
const CANVAS_MARK = "캔버스 아트보드";
let checkedItems = (() => {
  try {
    const hit = readFileSync(DOC_OUT, "utf8").match(
      /<section class="block" id="checked">\s*<h2>재 본 것<\/h2>\s*<ul>([\s\S]*?)<\/ul>/,
    );
    const items = hit ? [...hit[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]) : [];
    return items.length && !items[0].startsWith("아직 재지 않았습니다") ? items : null;
  } catch {
    return null;
  }
})();
const writeDoc = () => writeFileSync(DOC_OUT, buildDoc(checkedItems ? li(checkedItems) : CHECK_PLACEHOLDER));
mkdirSync(dirname(DOC_OUT), { recursive: true });
writeDoc();
console.log(`시안 HTML: ${DOC_OUT} — 화면 ${countShots(forDoc)}장`);

/* ══ ② 넘침 재기 · PNG ═════════════════════════════════════════════════ */
if (CAPTURE) {
  const { chromium } = await import("@playwright/test");
  mkdirSync(PNG_OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  const failed = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("requestfailed", (r) => failed.push(r.url().split("/").pop()));
  await page.goto(pathToFileURL(DOC_OUT).href);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  const report = await page.evaluate(async () => {
    const out = { pretendard: document.fonts.check("13px Pretendard"), screens: [], images: { img: 0, bg: 0, broken: [] } };
    const bgUrls = new Set();
    for (const node of document.querySelectorAll("figure.shot *")) {
      const cs = getComputedStyle(node);
      for (const value of [cs.backgroundImage, cs.borderImageSource])
        for (const hit of value.matchAll(/url\("?([^")]+)"?\)/g)) bgUrls.add(hit[1]);
    }
    await Promise.all(
      [...bgUrls].map(
        (url) =>
          new Promise((done) => {
            const probe = new Image();
            probe.onload = () => {
              if (!probe.naturalWidth) out.images.broken.push(url);
              done();
            };
            probe.onerror = () => {
              out.images.broken.push(url);
              done();
            };
            probe.src = url;
          }),
      ),
    );
    out.images.bg = bgUrls.size;
    for (const img of document.querySelectorAll("figure.shot img")) {
      out.images.img += 1;
      if (!img.complete || !img.naturalWidth) out.images.broken.push(img.src);
    }
    const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    /** 뿌리 안쪽의 «잘라 내는» 부모(하늘 · 그림 면)가 틀 안에 있으면 그 밖은 일부러 자른 것이다 */
    const clippedInside = (node, root, fr) => {
      for (let p = node.parentElement; p && p !== root; p = p.parentElement) {
        if (getComputedStyle(p).overflow === "hidden" && p.getBoundingClientRect().bottom <= fr.bottom + 0.5) return true;
      }
      return false;
    };
    for (const fig of document.querySelectorAll("figure.shot")) {
      const pc = fig.classList.contains("pc");
      const frame = fig.querySelector(pc ? ".pcframe" : ".phone");
      const root = frame.firstElementChild;
      const fr = frame.getBoundingClientRect();
      const problems = [];
      const rootH = root.getBoundingClientRect().height;
      if (rootH > frame.clientHeight + 0.5) problems.push(`틀 세로 넘침 ${Math.round(rootH - frame.clientHeight)}px`);
      if (root.scrollHeight > root.clientHeight + 1 && getComputedStyle(root).overflow === "hidden")
        problems.push(`뿌리 안 세로 넘침 ${root.scrollHeight - root.clientHeight}px`);
      if (root.scrollWidth > frame.clientWidth + 1) problems.push(`틀 가로 넘침 ${root.scrollWidth - frame.clientWidth}px`);
      const ct = root.querySelector("[data-ct]");
      const nav = pc ? null : root.querySelector("[data-nav]");
      const limit = nav ? nav.getBoundingClientRect().top : ct ? Math.min(ct.getBoundingClientRect().bottom, fr.bottom) : fr.bottom;
      let lowest = 0;
      for (const kid of ct ? ct.children : []) lowest = Math.max(lowest, kid.getBoundingClientRect().bottom);
      const slack = Math.round(limit - lowest);
      if (slack < 6) problems.push(`내용이 아래 한계를 ${-slack}px 넘거나 붙음`);
      for (const node of root.querySelectorAll("*")) {
        if (node.closest("[data-clip]")) continue;
        const r = node.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        const label = `<${node.tagName.toLowerCase()}> «${(node.textContent || "").trim().slice(0, 18)}»`;
        if (r.right > fr.right + 0.5 || r.left < fr.left - 0.5) problems.push(`가로 밖: ${label} ${Math.round(r.left - fr.left)}~${Math.round(r.right - fr.left)}`);
        if (r.bottom > fr.bottom + 0.5 && !clippedInside(node, root, fr))
          problems.push(`세로 밖: ${label} 바닥 ${Math.round(r.bottom - fr.top)}`);
        if ((node.tagName === "BUTTON" || node.tagName === "A") && (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1))
          problems.push(`단추 안 넘침: ${label} ${node.scrollWidth}x${node.scrollHeight} > ${node.clientWidth}x${node.clientHeight}`);
        if (node.tagName === "BUTTON" && (r.height < 43.5 || r.width < 43.5) && !node.closest("[data-nav]"))
          problems.push(`작은 단추: ${label} ${Math.round(r.width)}x${Math.round(r.height)}`);
        if (node.children.length === 0 && node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== "inline")
          problems.push(`글 넘침: ${label} ${node.scrollWidth} > ${node.clientWidth}`);
      }
      // 같은 자리에 놓인 조각(방울 · 받침 · 탈것 · 예시 표)끼리 겹치는지 — 같은 부모 안에서만 견준다
      const boxes = [...root.querySelectorAll("[data-box]")];
      for (let i = 0; i < boxes.length; i += 1)
        for (let j = i + 1; j < boxes.length; j += 1) {
          if (boxes[i].parentElement !== boxes[j].parentElement) continue;
          // 방울은 아래 칸(세 칸)까지 한 덩이로 잰다
          if (hit(boxes[i].getBoundingClientRect(), boxes[j].getBoundingClientRect()))
            problems.push(`겹침: «${boxes[i].textContent.trim().slice(0, 14)}» × «${boxes[j].textContent.trim().slice(0, 14)}»`);
        }
      // 방울이 제 하늘 밖으로 잘리는지
      for (const b of boxes) {
        const sky = b.parentElement;
        if (getComputedStyle(sky).overflow !== "hidden") continue;
        const r = b.getBoundingClientRect();
        const s = sky.getBoundingClientRect();
        if (r.left < s.left - 0.5 || r.right > s.right + 0.5 || r.top < s.top - 0.5 || r.bottom > s.bottom + 0.5)
          problems.push(`면 밖으로 잘림: «${b.textContent.trim().slice(0, 14)}»`);
      }
      out.screens.push({ id: fig.id, slack, problems });
    }
    return out;
  });
  let bad = report.pretendard ? 0 : 1;
  console.log(`글꼴 Pretendard: ${report.pretendard ? "실림" : "✗ 안 실림 — 대체 글꼴로 잰 값"}`);
  console.log(`그림: <img> ${report.images.img}개 · 배경 그림 주소 ${report.images.bg}개 · 못 실은 것 ${report.images.broken.length}개`);
  for (const url of report.images.broken) console.log(`  ✗ ${url}`);
  bad += report.images.broken.length;
  for (const s of report.screens) {
    console.log(`${s.problems.length ? "✗" : "✓"} ${s.id.padEnd(22)} 아래 여유 ${String(s.slack).padStart(4)}px${s.problems.length ? `\n    ${s.problems.join("\n    ")}` : ""}`);
    bad += s.problems.length;
  }
  await page.evaluate(() => document.body.classList.add("cap"));
  // 틀을 잠깐 화면 왼쪽 위(0, 0)에 붙여 찍는다 — 문서 안의 자리는 소수점이라 그대로 찍으면 1px 이 더 붙는다
  for (const fig of await page.$$("figure.shot")) {
    const id = await fig.getAttribute("id");
    const size = await fig.evaluate((f) => {
      const fr = f.querySelector(".phone, .pcframe");
      fr.dataset.keep = fr.getAttribute("style") ?? "";
      fr.style.cssText += ";position:fixed;left:0;top:0;z-index:9999;margin:0";
      return { w: fr.offsetWidth, h: fr.offsetHeight };
    });
    await page.screenshot({ path: join(PNG_OUT, `${id}.png`), clip: { x: 0, y: 0, width: size.w, height: size.h } });
    await fig.evaluate((f) => {
      const fr = f.querySelector(".phone, .pcframe");
      fr.setAttribute("style", fr.dataset.keep);
    });
  }
  console.log(`콘솔 오류: ${errors.length ? errors.join(" | ") : "없음"} · 못 받은 요청: ${failed.length ? failed.join(", ") : "없음"}`);
  bad += errors.length + failed.length;
  await browser.close();
  const phones = report.screens.filter((s) => !s.id.includes("-pc-")).length;
  const pcs = report.screens.length - phones;
  const minSlack = Math.min(...report.screens.map((s) => s.slack));
  const checked = [
    `${report.screens.length}장(폰 ${phones} · PC ${pcs})을 머리 없는 크롬으로 그려 틀 밖 넘침 · 아래 한계(폰은 아래 메뉴 위) · 단추 안 넘침 · 44px 미만 단추 · 글 넘침 · 같은 자리 조각(방울 · 받침 · 탈것)끼리의 겹침 · 하늘 밖으로 잘린 방울 · 글꼴(Pretendard) · 그림 적재를 쟀습니다 — <b>문제 ${bad}건</b>. 가장 적은 아래 여유 ${minSlack}px.`,
    "식은 지금 산성비의 식 길이(가장 긴 «12와 18의 최대공약수» 11자)로 그렸습니다. 더 긴 식 · 큰 수는 재지 않았습니다.",
    "재지 않은 것: 움직임(방울이 떨어지는 속도 · 칸이 차는 때 · 한마디가 머무는 시간), 1초 다시 받기의 실제 늦음, 하늘섬이 아닌 테마, 실제 기기의 손가락 닿음.",
    `PNG: <code>docs/design/mockups/math-arcade-battle-wire-${STAMP}/</code> — 화면마다 한 장(1배).`,
  ];
  checkedItems = [...checked, ...(checkedItems ?? []).filter((t) => t.startsWith(CANVAS_MARK))];
  writeDoc();
  console.log(bad ? `문제 ${bad}건` : "문제 없음");
  console.log(`PNG: ${PNG_OUT}`);
  if (bad) process.exitCode = 1;
}

/* ══ ③ 캔버스 아트보드 — --canvas 를 줄 때만 ══════════════════════════════ */
/** dir/project 에 아트보드와 canvas.json 을 짓고 [{ file, id, w, h }] 를 돌려준다 */
function buildCanvas(dir, { font, assetUrl, merge }) {
  const FONT_URL = font;
  const MERGE = merge;
  const CANVAS_OUT = resolve(dir, "project");
  const forCanvas = renderAll(assetUrl);
  /** 캔버스는 그림 주소를 인라인 스타일에 두지 못한다 — 그 선언만 클래스 규칙으로 옮긴다(build-math-arcade-hifi.mjs 와 같은 일) */
  const hoistUrls = (html) => {
    const rules = new Map();
    const out = html.replace(/ style="([^"]*)"/g, (whole, style) => {
      if (!style.includes("url(")) return whole;
      const keep = [];
      const lift = [];
      for (const decl of style.split(";")) {
        const text = decl.trim();
        if (!text) continue;
        (text.includes("url(") ? lift : keep).push(text);
      }
      const key = lift.join("; ");
      if (!rules.has(key)) rules.set(key, `art-${createHash("sha1").update(key).digest("hex").slice(0, 8)}`);
      return ` class="${rules.get(key)}"${keep.length ? ` style="${keep.join("; ")}"` : ""}`;
    });
    const css = [...rules]
      .map(([decls, name]) => `.${name}{${decls.split("; ").map((d) => `${d} !important`).join(";")}}`)
      .join("\n");
    return { html: out, css };
  };
  const PAGE_BASICS = `*{box-sizing:border-box}
h1,h2,h3,p,ol,ul{margin:0}
button{font:inherit;color:inherit;cursor:pointer}`;
  const artboard = (title, rawBody, w, h, bg) => {
    const { html: body, css } = hoistUrls(rawBody);
    return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
${FONT_URL ? "" : `<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700;800&display=swap" rel="stylesheet">\n`}<style>
${FONT_URL ? `@font-face{font-family:Pretendard;src:url('${FONT_URL}') format('woff2');font-weight:100 900;font-display:swap}\n` : ""}body{margin:0${bg ? `;background:${bg}` : ""}}
${PAGE_BASICS}
${css}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
  };
  mkdirSync(CANVAS_OUT, { recursive: true });
  const PAGES = [
    { id: "battle-phone", name: "대항전 Wire 폰" },
    { id: "battle-pc", name: "대항전 Wire PC" },
  ];
  const camel = (id) => id.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
  const boards = {};
  const order = [];
  const made = [];
  const PHONE_COL = 470;
  const PHONE_ROW = 1010;
  const PC_COL = 1400;
  const PC_ROW = 980;
  const rows = [
    { code: "공통", phones: forCanvas.common.phone, pcs: forCanvas.common.pc },
    ...forCanvas.variants.map((v) => ({ code: v.code, phones: v.phones, pcs: v.pcs })),
  ];
  rows.forEach((r, row) => {
    r.phones.forEach((shot, col) => {
      const path = `Bw${camel(shot.id)}.dc.html`;
      writeFileSync(join(CANVAS_OUT, path), artboard(shot.title, shot.html, 390, 844, ""));
      boards[path] = { x: col * PHONE_COL, y: row * PHONE_ROW, w: 390, h: 844, title: shot.title, page: "battle-phone" };
      order.push(path);
      made.push({ file: path, id: shot.id, w: 390, h: 844 });
    });
    r.pcs.forEach((shot, col) => {
      const path = `Bw${camel(shot.id)}.dc.html`;
      writeFileSync(join(CANVAS_OUT, path), artboard(shot.title, shot.html, PC.w, PC.h, T.bg));
      boards[path] = { x: col * PC_COL, y: row * PC_ROW, w: PC.w, h: PC.h, title: shot.title, expand: "fill", page: "battle-pc" };
      order.push(path);
      made.push({ file: path, id: shot.id, w: PC.w, h: PC.h });
    });
  });
  const plain = (html) => html.replace(/<[^>]+>/g, "");
  const notes = {};
  const NOTE_W = 520;
  const NOTE_STEP = 620;
  const NOTE_Y = -860;
  for (const page of ["battle-phone", "battle-pc"]) {
    const key = page === "battle-phone" ? "bwp" : "bwc";
    const rowH = page === "battle-phone" ? PHONE_ROW : PC_ROW;
    notes[`${key}Title`] = { page, x: 0, y: NOTE_Y - 340, kind: "title1", maxW: 3600, text: `수학 오락실 — 반별 대항전 Wire 다섯 안 · ${page === "battle-phone" ? "폰 390 × 844" : "PC 1280 × 800"}` };
    notes[`${key}Rule`] = {
      page, x: 0, y: NOTE_Y, w: NOTE_W, fill: "orange",
      text: "정해진 규칙(2026-12-11)\n\n두 반이 같은 시각에 산성비 한 판(60초) · 같은 방울이 같은 차례로.\n\n방울마다 반에서 먼저 세 명이 맞히면 그 반 방울 — 두 반에서 함께 사라짐.\n\n입력은 보기 넷 번호.\n\n학생 화면에는 반 점수와 «내가 보탠 방울»만.\n\n실시간 수단이 없어 화면은 1초마다 다시 받는다 — 친구 답은 1초쯤 늦게 보인다.\n\n이름 · 반 · 점수 · 식은 예시.",
    };
    notes[`${key}Ask`] = { page, x: NOTE_STEP, y: NOTE_Y, w: NOTE_W, fill: "blue", text: `여쭐 것\n\n${ASK.map((a, i) => `${i + 1}. ${plain(a)}`).join("\n")}` };
    notes[`${key}Pick`] = { page, x: 2 * NOTE_STEP, y: NOTE_Y, w: NOTE_W, fill: "green", text: `리드 추천(결정 아님)\n\n${PICK.map(plain).join("\n\n")}` };
    notes[`${key}Gaps`] = { page, x: 3 * NOTE_STEP, y: NOTE_Y, w: NOTE_W, fill: "gray", text: `그리면서 본 빈틈\n\n${GAPS.slice(0, 7).map((g) => `· ${plain(g)}`).join("\n")}` };
    rows.forEach((r, row) => {
      const v = VARIANTS.find((x) => x.code === r.code);
      notes[`${key}Row${row}`] = {
        page, x: -600, y: row * rowH, w: 460, fill: "gray",
        text: v ? `${v.code} · ${v.name}\n\n${v.line}\n\n1초 늦음: ${DELAY[v.key]}\n\n필요한 것: ${v.needs}` : "공통 한 벌\n\n교사가 여는 화면 · 두 반 고르기 창 · 시작 전 · 학생이 들어가는 자리 · 시작 기다림.",
      };
    });
  }
  let index = {
    v: 3,
    createdOnFiles: { v: 1, at: "2026-12-11T12:00:00Z" },
    title: "수학 오락실 — 반별 대항전 Wire",
    launch: { view: "canvas" },
    pages: PAGES,
    boards,
    order,
    notes,
    designSystems: [],
  };
  if (MERGE) {
    const live = JSON.parse(readFileSync(MERGE, "utf8"));
    const livePages = live.pages ?? [];
    index = {
      ...index,
      ...live,
      pages: [...livePages, ...PAGES.filter((p) => !livePages.some((l) => l.id === p.id))],
      boards: { ...boards, ...live.boards },
      notes: { ...notes, ...live.notes },
      order: [...live.order, ...order.filter((f) => !live.order.includes(f))],
      launch: { ...(live.launch ?? { view: "canvas" }), page: PAGES[0].id },
    };
  }
  writeFileSync(join(CANVAS_OUT, "canvas.json"), JSON.stringify(index, null, 1));
  console.log(`캔버스: ${CANVAS_OUT} — 아트보드 ${order.length}장${MERGE ? " · 살아 있는 색인에 더함" : ""}`);
  return made;
}
if (CANVAS_DIR)
  buildCanvas(CANVAS_DIR, {
    font: FONT_URL,
    merge: MERGE,
    assetUrl: (path) =>
      ASSET_MAP[path] ?? (ASSET_ROOT ? `${ASSET_ROOT}/${path}` : `../../../public/images/${path}`),
  });

/* ══ ④ 캔버스 대조 — --compare-canvas=<폴더> 를 줄 때만 ═════════════════════
 * 넘침 재기는 시안 문서 안의 화면을 잰다. 아트보드는 문서 밖에서 혼자 서고 그림 주소를 머리 규칙으로 옮겨 싣기 때문에,
 * 화면 조각이 문서의 전역 규칙에 기대면 캔버스에서만 다르게 그려진다(Hi-fi 에서 80장 중 56장 — compare-math-arcade-hifi.mjs).
 * 그래서 그림 · 글꼴을 로컬 주소로 바꿔 아트보드를 <폴더>/canvas 에 다시 짓고, 캔버스 런타임 없이 파일 그대로 열어
 * 시안의 같은 화면과 1배로 견준다. 판정은 compare-math-arcade-hifi.mjs 와 같다 — 한 채널이라도 48 넘게 다른 화소가
 * 있으면 어긋남, 10 넘게는 수만 적는다. 어긋난 화면은 두 그림을 <폴더> 에 남긴다. */
const COMPARE_DIR = arg("--compare-canvas");
if (COMPARE_DIR) {
  const OUT = resolve(COMPARE_DIR);
  mkdirSync(OUT, { recursive: true });
  const made = buildCanvas(join(OUT, "canvas"), {
    font: pathToFileURL(join(REPO, "public/fonts/PretendardVariable.woff2")).href,
    assetUrl: (path) => pathToFileURL(join(REPO, "public/images", path)).href,
  });
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ headless: true });
  const docPage = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  await docPage.goto(pathToFileURL(DOC_OUT).href);
  await docPage.evaluate(() => document.fonts.ready);
  await docPage.addStyleTag({
    content:
      "[data-cmp]{position:fixed !important;left:0 !important;top:0 !important;z-index:99999 !important;margin:0 !important;border-radius:0 !important;box-shadow:none !important;outline:0 !important}",
  });
  const cmpPage = await browser.newPage();
  await cmpPage.goto("about:blank");
  let bad = 0;
  let noisy = 0;
  const rows = [];
  for (const m of made) {
    const page = await browser.newPage({ viewport: { width: m.w, height: m.h }, deviceScaleFactor: 1 });
    const failed = [];
    page.on("requestfailed", (r) => {
      if (!r.url().endsWith("support.js")) failed.push(r.url().split("/").pop());
    });
    await page.goto(pathToFileURL(join(OUT, "canvas/project", m.file)).href);
    await page.evaluate(() => document.fonts.ready);
    const meta = await page.evaluate(() => {
      const r = document.querySelector("x-dc > div").getBoundingClientRect();
      return {
        rootH: Math.round(r.height),
        docW: document.documentElement.scrollWidth,
        font: [...document.fonts].some((f) => f.family === "Pretendard" && f.status === "loaded"),
      };
    });
    const a = await page.screenshot({ clip: { x: 0, y: 0, width: m.w, height: m.h } });
    await page.close();
    await docPage.evaluate((figureId) => {
      for (const node of document.querySelectorAll("[data-cmp]")) node.removeAttribute("data-cmp");
      document.querySelector(`#${figureId} .phone, #${figureId} .pcframe`).setAttribute("data-cmp", "1");
    }, m.id);
    const b = await docPage.screenshot({ clip: { x: 0, y: 0, width: m.w, height: m.h } });
    const diff = await cmpPage.evaluate(
      async ({ a, b }) => {
        const load = async (b64) => {
          const img = new Image();
          img.src = `data:image/png;base64,${b64}`;
          await img.decode();
          return img;
        };
        const [ia, ib] = await Promise.all([load(a), load(b)]);
        if (ia.width !== ib.width || ia.height !== ib.height)
          return { size: `${ia.width}x${ia.height} / ${ib.width}x${ib.height}` };
        const read = (img) => {
          const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, img.width, img.height).data;
        };
        const da = read(ia);
        const db = read(ib);
        let small = 0;
        let big = 0;
        for (let i = 0; i < da.length; i += 4) {
          const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
          if (d <= 10) continue;
          small += 1;
          if (d > 48) big += 1;
        }
        return { small, big };
      },
      { a: a.toString("base64"), b: b.toString("base64") },
    );
    const wrong =
      Boolean(diff.size) || diff.big > 0 || meta.rootH !== m.h || meta.docW > m.w + 1 || !meta.font || failed.length > 0;
    if (wrong) {
      bad += 1;
      writeFileSync(join(OUT, `${m.id}-canvas.png`), a);
      writeFileSync(join(OUT, `${m.id}-doc.png`), b);
    } else if (diff.small > 0) noisy += 1;
    if (wrong || diff.small > 0)
      rows.push(
        `${wrong ? "✗" : "·"} ${m.id.padEnd(22)} ${diff.size ? `크기 다름 ${diff.size}` : `48 넘게 다른 화소 ${diff.big} · 10 넘게 ${diff.small}`}${
          meta.rootH !== m.h ? ` · 뿌리 높이 ${meta.rootH}` : ""
        }${meta.docW > m.w + 1 ? ` · 문서 폭 ${meta.docW}` : ""}${meta.font ? "" : " · 글꼴 안 실림"}${
          failed.length ? ` · 못 받은 것 ${failed.join(", ")}` : ""
        }`,
      );
  }
  await browser.close();
  if (rows.length) console.log(rows.join("\n"));
  const line = bad
    ? `${CANVAS_MARK} ${made.length}장을 시안과 화소로 견줌 — <b>어긋난 화면 ${bad}장</b>.`
    : `${CANVAS_MARK} ${made.length}장을 캔버스 런타임 없이 파일 그대로 열어 시안의 같은 화면과 1배로 견줬습니다 — 48 넘게 다른 화소 0${noisy ? ` (${noisy}장은 10 ~ 48 사이의 잡음뿐)` : ""}.`;
  console.log(line.replace(/<[^>]+>/g, ""));
  checkedItems = [...(checkedItems ?? []).filter((t) => !t.startsWith(CANVAS_MARK)), line];
  writeDoc();
  if (bad) process.exitCode = 1;
}

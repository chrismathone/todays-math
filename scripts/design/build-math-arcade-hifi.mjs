/**
 * 수학 오락실 Hi-fi — 옷 다섯 벌 (2026-12-11)
 * Wire(build-math-arcade-wire.mjs)에서 원장님이 다섯 게임을 모두 고르셨다. 같은 화면 · 같은 내용에
 * 시각 표현만 다섯 가지로 입힌다. 화면은 옷마다 폰(390 × 844) 8장 · PC(1280 × 800) 8장.
 *   node scripts/design/build-math-arcade-hifi.mjs [--canvas=<폴더>] [--font=<캔버스에 올린 글꼴 주소>]
 *        [--assets=<그림 주소 표 JSON>] [--asset-root=<그림 폴더 주소>] [--merge=<살아 있는 캔버스의 canvas.json>]
 * ① 저장소 시안: docs/design/mockups/math-arcade-hifi-20261211.html — 그림은 public/images 를 상대 경로로 읽는다.
 *    캡처와 넘침 검사는 capture-math-arcade-hifi.mjs.
 * ② 캔버스 아트보드: <폴더>/project (기본 .qa-artifacts/math-arcade-hifi/canvas — 저장소에 안 든다).
 *    --assets 는 { "journey/sky-board.webp": "<캔버스에 올린 주소>", … } 꼴이다. 표에 없는 그림은 --asset-root 아래에서
 *    찾고(로컬 대조용 — compare-math-arcade-hifi-canvas.mjs), 그것도 없으면 상대 경로로 남는다.
 *    --merge 를 주면 그 색인에 이미 있는 쪽 · 아트보드 · 쪽지는 그대로 두고 없는 것만 더한다.
 *    올리기 전에 compare-math-arcade-hifi-canvas.mjs 로 아트보드가 시안과 같은 그림인지 견준다.
 * 화면 조각은 math-arcade-hifi/ 에 있다(kit 틀 · base 바탕 한 벌 · skins 옷 · screens 화면).
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { T, FONT, PC, setAssetUrl } from "./math-arcade-hifi/kit.mjs";
import {
  SKINS,
  ASK,
  ART_SLOTS,
  PICK,
  CHECKED,
} from "./math-arcade-hifi/skins.mjs";
import { phoneScreens, pcScreens } from "./math-arcade-hifi/screens.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..");
const ROOT = join(REPO, "..");
const arg = (name) =>
  process.argv.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
const DOC_OUT = join(
  ROOT,
  "docs/design/mockups/math-arcade-hifi-20261211.html",
);
const CANVAS_OUT = resolve(
  arg("--canvas") ?? join(ROOT, ".qa-artifacts/math-arcade-hifi/canvas"),
  "project",
);
const FONT_URL = arg("--font") ?? "";
const MERGE = arg("--merge") ?? "";
const ASSET_MAP = arg("--assets")
  ? JSON.parse(readFileSync(arg("--assets"), "utf8"))
  : {};
const ASSET_ROOT = arg("--asset-root") ?? "";

/** 옷마다 폰 8장 · PC 8장을 그린다 — 그림 주소를 정하는 함수만 바꿔 두 번(시안 · 캔버스) 부른다 */
const renderAll = (assetUrl) => {
  setAssetUrl(assetUrl);
  return SKINS.map((skin) => ({
    skin,
    phone: phoneScreens(skin.kit(false)),
    pc: pcScreens(skin.kit(true)),
  }));
};

/* ══ ① 저장소 시안 HTML ═════════════════════════════════════════════════ */
const forDoc = renderAll((path) => `../../../public/images/${path}`);
const figure = (skin, shot, pc) => `
<figure class="shot${pc ? " pc" : ""}" id="${skin.id}-${pc ? "pc" : "phone"}-${shot.id}">
  <figcaption><span>${skin.code} · ${pc ? "PC" : "폰"} · ${shot.title}</span></figcaption>
  <div class="${pc ? "pcframe" : "phone"}">${shot.html}</div>
</figure>`;
const li = (list) => list.map((t) => `<li>${t}</li>`).join("");

const doc = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>수학 오락실 Hi-fi — 옷 다섯 벌 (2026-12-11)</title>
<style>
@font-face{font-family:Pretendard;src:url('../../../public/fonts/PretendardVariable.woff2') format('woff2');font-weight:100 900;font-display:swap}
:root{--ink:${T.ink};--muted:${T.muted};--accent:${T.accent};--track:${T.track};--warn:${T.warn};--warn-bg:${T.warnBg}}
*{box-sizing:border-box}
body{margin:0;background:#e3e7ee;color:var(--ink);font-family:${FONT};font-size:14px;line-height:1.6;word-break:keep-all}
h1,h2,h3,p,ol,ul{margin:0}
button{font:inherit;color:inherit}
button:not(:disabled){cursor:pointer}
.doc{padding:30px 40px 6px}
.doc h1{font-size:24px;line-height:1.35}
.doc .sub{color:var(--muted);margin-top:4px;max-width:1180px}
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
.vtag{display:inline-grid;place-items:center;min-width:34px;height:26px;padding:0 6px;border-radius:8px;background:var(--accent);color:#fff;font-weight:800;font-size:13px;margin-right:8px;vertical-align:-1px}
.ask li{margin:6px 0}
.variant{background:#fff;border:1px solid var(--track);border-radius:14px;margin:26px 40px;padding:24px 28px;width:max-content}
.variant > header{max-width:1320px}
.variant > header h2{font-size:20px}
.variant > header h2 small{font-weight:400;color:var(--muted);font-size:14px;margin-left:8px}
.variant > header .why{color:var(--muted);margin-top:6px}
.variant > header .why b{color:var(--ink)}
.variant > header ul{margin-top:6px;padding-left:20px;color:var(--muted);font-size:13.5px}
.row{display:flex;gap:30px;align-items:flex-start;margin-top:22px}
.variant h3{font-size:14px;margin-top:26px;color:var(--muted)}
figure.shot{margin:0;width:max-content}
figure.shot figcaption{font-size:13.5px;font-weight:700;margin-bottom:8px}
.phone{box-sizing:content-box;width:390px;height:844px;border:1px solid #aab4c3;border-radius:24px;overflow:hidden;box-shadow:0 3px 14px rgba(20,36,61,.14)}
.pcframe{box-sizing:content-box;width:${PC.w}px;height:${PC.h}px;border:1px solid #aab4c3;border-radius:12px;overflow:hidden;box-shadow:0 3px 14px rgba(20,36,61,.14)}
</style>
</head>
<body>
<div class="doc">
  <h1>수학 오락실 Hi-fi — 옷 다섯 벌 <span class="exmark">이름 · 기록 수치는 예시</span></h1>
  <p class="sub">Wire 에서 다섯 게임을 모두 고르셨습니다(2026-12-11). 같은 화면 · 같은 내용에 시각 표현만 다섯 가지로 입혔습니다(D-07 Hi-fi). 옷마다 폰 390 × 844 여덟 장 · PC 1280 × 800 여덟 장 — 목록 · 다섯 게임의 놀이 중 · 틀린 순간 · 한 판 끝.</p>
</div>

<section class="block" id="notes">
  <h2>다섯 벌이 다른 것</h2>
  <table class="tbl">
    <thead><tr><th style="width:150px">옷</th><th>한 줄</th><th>재료 — 이미 있는 것</th><th>새로 만들 것</th></tr></thead>
    <tbody>
${SKINS.map((s) => `      <tr><th><span class="vtag">${s.code}</span>${s.name}</th><td>${s.line}</td><td>${s.uses}</td><td>${s.needs}</td></tr>`).join("\n")}
    </tbody>
  </table>
  <h3>어느 옷에서나 같은 것</h3>
  <ul>
    <li>앱의 위 띠 · 아래 메뉴 · 글꼴(Pretendard) · 학습 색(<code>--learn-*</code>). 새 색 · 새 글꼴은 없습니다.</li>
    <li>보기 번호는 폰 동그라미 · PC 자판 키, 넘김은 엔터(§8.18 · D-145). 연속 정답의 말은 «N문제 연속 정답»(§8.15).</li>
    <li><b>E 다음 줄 고르기는 어느 옷에서나 칠판</b>입니다 — 이미 확정된 단계별 풀이의 판 그대로이고, 옷은 그 위 줄만 바꿉니다.</li>
    <li>학원 테마(§8.24)는 «하늘섬», 길잡이는 «담비»로 그렸습니다. 실제로는 학원이 고른 테마와 학생이 고른 길잡이가 들어갑니다. 테마가 «기본 판»인 학원은 그림 띠가 옅은 파랑 면입니다.</li>
  </ul>
</section>

<section class="block" id="ask">
  <h2>추천</h2>
  <ul>${li(PICK)}</ul>
  <h3>여쭐 것</h3>
  <ol class="ask">${li(ASK)}</ol>
  <h3>재 본 것</h3>
  <ul>${li(CHECKED)}</ul>
  <h3>그림 자리 <small class="muted">— 점선 틀로 비워 둔 곳. 자연스러운 그림은 SVG · CSS 로 그리지 않고 이미지 생성으로 만듭니다</small></h3>
  <ul>${li(ART_SLOTS)}</ul>
</section>
${forDoc
  .map(
    ({ skin, phone, pc }) => `
<section class="variant" id="skin-${skin.id}">
  <header>
    <h2><span class="vtag">${skin.code}</span>${skin.name}<small>${skin.line}</small></h2>
    <ul>${li(skin.diff)}</ul>
  </header>
  <h3>폰 390 × 844</h3>
  <div class="row">${phone.map((shot) => figure(skin, shot, false)).join("")}</div>
  <h3>PC 1280 × 800</h3>
  <div class="row">${pc
    .slice(0, 4)
    .map((shot) => figure(skin, shot, true))
    .join("")}</div>
  <div class="row">${pc
    .slice(4)
    .map((shot) => figure(skin, shot, true))
    .join("")}</div>
</section>`,
  )
  .join("\n")}
</body>
</html>
`;
mkdirSync(dirname(DOC_OUT), { recursive: true });
writeFileSync(DOC_OUT, doc);

/* ══ ② 캔버스 아트보드 ══════════════════════════════════════════════════ */
const forCanvas = renderAll(
  (path) =>
    ASSET_MAP[path] ??
    (ASSET_ROOT ? `${ASSET_ROOT}/${path}` : `../../../public/images/${path}`),
);
/**
 * 캔버스는 올린 그림의 주소를 인라인 스타일에 두지 못한다(머리의 <style> 규칙에만 둘 수 있다).
 * 그림 주소가 든 선언만 인라인 스타일에서 떼어 클래스 규칙으로 옮긴다. 남은 인라인 선언(border 줄임 속성 등)이
 * 떼어 낸 것을 지우지 않게 규칙에는 !important 를 붙인다.
 */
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
    // 이름은 선언의 지문이다 — 아트보드가 한 문서에 같이 실려도 다른 그림끼리 이름이 겹치지 않는다
    if (!rules.has(key))
      rules.set(
        key,
        `art-${createHash("sha1").update(key).digest("hex").slice(0, 8)}`,
      );
    return ` class="${rules.get(key)}"${keep.length ? ` style="${keep.join("; ")}"` : ""}`;
  });
  const css = [...rules]
    .map(
      ([decls, name]) =>
        `.${name}{${decls
          .split("; ")
          .map((d) => `${d} !important`)
          .join(";")}}`,
    )
    .join("\n");
  return { html: out, css };
};
/**
 * 아트보드의 바탕 규칙은 시안 문서의 전역 규칙과 같아야 한다 — 화면 조각이 상자 크기 · 문단 여백 · 단추 글꼴을
 * 이 셋에 기댄다. 빠지면 캔버스의 화면이 잰 시안과 달라진다(대조: 2026-12-11 80장 중 56장이 어긋났다).
 */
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
  { id: "hifi-phone", name: "Hi-fi 폰" },
  { id: "hifi-pc", name: "Hi-fi PC" },
];
const camel = (id) =>
  id.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
const boards = {};
const order = [];
const PHONE_COL = 470;
const PHONE_ROW = 1010;
const PC_COL = 1400;
const PC_ROW = 980;
forCanvas.forEach(({ skin, phone, pc }, row) => {
  phone.forEach((shot, col) => {
    const path = `Hf${skin.code}Phone${camel(shot.id)}.dc.html`;
    const title = `${skin.code} ${skin.name} · ${shot.title}`;
    writeFileSync(
      join(CANVAS_OUT, path),
      artboard(title, shot.html, 390, 844, ""),
    );
    boards[path] = {
      x: col * PHONE_COL,
      y: row * PHONE_ROW,
      w: 390,
      h: 844,
      title,
      page: "hifi-phone",
    };
    order.push(path);
  });
  pc.forEach((shot, col) => {
    const path = `Hf${skin.code}Pc${camel(shot.id)}.dc.html`;
    const title = `${skin.code} ${skin.name} · PC · ${shot.title}`;
    writeFileSync(
      join(CANVAS_OUT, path),
      artboard(title, shot.html, PC.w, PC.h, T.bg),
    );
    boards[path] = {
      x: col * PC_COL,
      y: row * PC_ROW,
      w: PC.w,
      h: PC.h,
      title,
      expand: "fill",
      page: "hifi-pc",
    };
    order.push(path);
  });
});

const plain = (html) => html.replace(/<[^>]+>/g, "");
const askText = `여쭐 것\n\n${ASK.map((a, i) => `${i + 1}. ${plain(a)}`).join("\n")}`;
const pickText = `추천\n\n${PICK.map((a) => plain(a)).join("\n\n")}`;
const checkedText = `재 본 것\n\n${CHECKED.map((a) => `· ${plain(a)}`).join("\n")}`;
const commonText =
  "어느 옷에서나 같은 것\n\n앱의 위 띠 · 아래 메뉴 · 글꼴 · 학습 색. 새 색 · 새 글꼴은 없습니다.\n\nE 다음 줄 고르기는 어느 옷에서나 칠판입니다(이미 확정된 단계별 풀이의 판).\n\n학원 테마는 «하늘섬», 길잡이는 «담비»로 그렸습니다 — 실제로는 학원과 학생이 고른 것이 들어갑니다.\n\n이름 · 기록 수치는 예시입니다.";
const artText = `그림 자리\n\n점선 틀로 비워 둔 곳입니다. 자연스러운 그림은 SVG · CSS 로 그리지 않고 이미지 생성으로 만듭니다.\n\n${ART_SLOTS.map((a) => `· ${plain(a)}`).join("\n")}`;
/** 쪽지는 폭의 4/3 까지 자란다 — 긴 쪽지는 폭 520(높이 693)으로 두고 첫 줄 위로 그만큼 비운다 */
const NOTE_W = 520;
const NOTE_STEP = 620;
const NOTE_Y = -860;
const notes = {};
for (const [page, colW, rowH, tag] of [
  ["hifi-phone", PHONE_COL, PHONE_ROW, "폰 390 × 844"],
  ["hifi-pc", PC_COL, PC_ROW, "PC 1280 × 800"],
]) {
  const key = page === "hifi-phone" ? "hfp" : "hfc";
  notes[`${key}Title`] = {
    page,
    x: 0,
    y: NOTE_Y - 340,
    kind: "title1",
    maxW: 3600,
    text: `수학 오락실 Hi-fi — 옷 다섯 벌 · ${tag}`,
  };
  notes[`${key}Common`] = {
    page,
    x: 0 * NOTE_STEP,
    y: NOTE_Y,
    w: NOTE_W,
    fill: "orange",
    text: commonText,
  };
  notes[`${key}Ask`] = {
    page,
    x: 1 * NOTE_STEP,
    y: NOTE_Y,
    w: NOTE_W,
    fill: "blue",
    text: askText,
  };
  notes[`${key}Art`] = {
    page,
    x: 2 * NOTE_STEP,
    y: NOTE_Y,
    w: NOTE_W,
    fill: "gray",
    text: artText,
  };
  notes[`${key}Pick`] = {
    page,
    x: 3 * NOTE_STEP,
    y: NOTE_Y,
    w: NOTE_W,
    fill: "green",
    text: pickText,
  };
  notes[`${key}Checked`] = {
    page,
    x: 4 * NOTE_STEP,
    y: NOTE_Y,
    w: NOTE_W,
    fill: "gray",
    text: checkedText,
  };
  SKINS.forEach((skin, row) => {
    notes[`${key}${skin.code}`] = {
      page,
      x: -600,
      y: row * rowH,
      w: 460,
      fill: "gray",
      text: `${skin.code} · ${skin.name}\n\n${plain(skin.line)}\n\n${skin.diff.map((d) => `· ${plain(d)}`).join("\n")}`,
    };
  });
  void colW;
}

let index = {
  v: 3,
  createdOnFiles: { v: 1, at: "2026-12-10T21:00:00Z" },
  title: "수학 오락실 Hi-fi — 옷 다섯 벌",
  launch: { view: "canvas" },
  pages: PAGES,
  boards,
  order,
  notes,
  designSystems: [],
};
if (MERGE) {
  // 살아 있는 색인이 이긴다 — 이미 있는 것의 자리 · 글은 그대로, 없는 것만 더한다
  const live = JSON.parse(readFileSync(MERGE, "utf8"));
  const livePages = live.pages ?? [];
  index = {
    ...index,
    ...live,
    pages: [
      ...livePages,
      ...PAGES.filter((p) => !livePages.some((l) => l.id === p.id)),
    ],
    boards: { ...boards, ...live.boards },
    notes: { ...notes, ...live.notes },
    order: [...live.order, ...order.filter((f) => !live.order.includes(f))],
    // 새로 더한 쪽에서 열린다(먼저 있던 쪽은 그대로 남는다)
    launch: { ...(live.launch ?? { view: "canvas" }), page: PAGES[0].id },
  };
}
writeFileSync(join(CANVAS_OUT, "canvas.json"), JSON.stringify(index, null, 1));
console.log(`시안 HTML: ${DOC_OUT}`);
console.log(
  `캔버스: ${CANVAS_OUT} — 아트보드 ${order.length}장 · 글꼴 ${FONT_URL || "Noto Sans KR(구글)"} · 올린 그림 ${Object.keys(ASSET_MAP).length}개${MERGE ? " · 살아 있는 색인에 더함" : ""}`,
);

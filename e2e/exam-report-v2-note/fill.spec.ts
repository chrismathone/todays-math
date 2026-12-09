import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  V2_NOTE_MAX_LINES,
  noteCharEm,
  v2NoteFits,
  v2NoteProblem,
} from "../../src/lib/examReport/v2Note";
import { noteGlyphFont } from "../../src/lib/examReport/v2NoteGlyphs";
import { V2_FULL_NOTE } from "../../src/lib/examReport/v2/fixtures";

/** 받는 글 기호 표본 — 그림 글자 성질이 있는 기본 평면 기호 + 흔한 글 기호. */
const SYMBOLS_SAMPLE = "♥♡✔✓☺★☆♪♬☀☁☂☎✿❀♠♣♦✗✘⇒↔⛴❤✂∠∴∵㉠㉡①②⑴⑵㈀⒜❶";

/** 그림 글자 성질이 있는데 받는 글자 전부 + 기호 글꼴(Report Symbols)이 찍는 글자 전부 + 흔한 글 기호 — 줄 높이 · 컬러 이모지 여부를 하나씩 잰다. */
function acceptedSymbols() {
  const out: string[] = [...SYMBOLS_SAMPLE];
  for (let cp = 0x20; cp <= 0x10ffff; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const ch = String.fromCodePoint(cp);
    if (
      (/\p{Extended_Pictographic}/u.test(ch) ||
        noteGlyphFont(cp) === "symbols") &&
      v2NoteProblem(ch) === null
    )
      out.push(ch);
  }
  return [...new Set(out)];
}

/** 판정이 허용하는 가장 긴 «한 글자만» 글 — 띄어쓰기 없이(낱말 하나가 글자로 끊김) · 띄어쓰기를 끼워서. */
function widest(ch: string, spaced: boolean) {
  const make = (n: number) =>
    spaced ? Array.from({ length: n }, () => ch).join(" ") : ch.repeat(n);
  let n = 1;
  while (v2NoteFits(make(n + 1))) n++;
  expect(v2NoteFits(make(n + 1))).toBe(false);
  return make(n);
}

/** 1쪽 한마디 칸에 실제로 그려진 줄 수 · 줄마다 칸 안쪽 폭을 얼마나 썼는지 · 칸 넘침. */
async function measure(page: Page, text: string) {
  await page.getByLabel("한마디 입력").fill(text);
  const note = page.locator('[data-exam-report-page="V2"] .v2-note').first();
  await expect(note).toHaveText(text.replace(/\s+$/, ""), {
    useInnerText: false,
  });
  return note.evaluate((el) => {
    const cs = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const scale = box.width / el.offsetWidth || 1;
    const left =
      box.left +
      (parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)) * scale;
    const inner =
      (el.clientWidth -
        parseFloat(cs.paddingLeft) -
        parseFloat(cs.paddingRight)) *
      scale;
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = new Map<number, number>();
    for (const r of range.getClientRects()) {
      if (!r.width) continue;
      const top = Math.round((r.top - box.top) / scale);
      lines.set(top, Math.max(lines.get(top) ?? 0, r.right - left));
    }
    const fills = [...lines.keys()]
      .sort((a, b) => a - b)
      .map((k) => +(lines.get(k)! / inner).toFixed(3));
    return {
      lines: fills.length,
      fills,
      overflow: el.scrollHeight > el.clientHeight + 1,
    };
  });
}

test("한마디 판정과 실제 조판 — 보통 문장은 칸 폭 90% 안팎까지, 허용된 가장 넓은 글도 4줄 안", async ({
  page,
}) => {
  await page.goto("/dev/exam-report-v2");
  await page.evaluate(() => document.fonts.ready);
  const rows: Record<string, unknown>[] = [];

  const full = await measure(page, V2_FULL_NOTE);
  rows.push({ case: "보통 문장 4줄", chars: V2_FULL_NOTE.length, ...full });
  expect(full.lines).toBe(V2_NOTE_MAX_LINES);
  expect(full.overflow).toBe(false);
  // 마지막 줄 말고는 칸 폭의 85% 넘게 쓴다(여유 4% + 낱말째 넘김).
  for (const fill of full.fills.slice(0, -1))
    expect(fill).toBeGreaterThan(0.85);
  expect(Math.max(...full.fills)).toBeGreaterThan(0.88);

  // 표 안 글자 · 표 밖 넓은 글자(2em · 3em 으로 세는 것) · 그림 성질이 있어도 받는 글 기호.
  for (const ch of [
    "가",
    "7",
    "％",
    "—",
    "W",
    "m",
    "か",
    "カ",
    "α",
    "я",
    "‱",
    "㎯",
    "㎒",
    "⟷",
    "↔",
    "©",
    "™",
    "∑",
    "─",
    // 글 기호(원장님 2026-12-09) — 1.5em 으로 센다.
    "♥",
    "✔",
    "☺",
    "★",
    "☀",
    "♬",
    "⛴",
    "❤",
    "∠",
    "㉠",
    "①",
    "②",
    "⑴",
    "㈀",
    "⒜",
    "❶",
  ])
    for (const spaced of [false, true]) {
      const text = widest(ch, spaced);
      const got = await measure(page, text);
      rows.push({
        case: `${ch}만${spaced ? " · 띄어쓰기" : ""}`,
        chars: text.length,
        ...got,
      });
      expect(got.lines, `${ch} ${spaced}`).toBeLessThanOrEqual(
        V2_NOTE_MAX_LINES,
      );
      expect(got.overflow, `${ch} ${spaced}`).toBe(false);
    }

  // 받는 글 기호로만 꽉 채운 4줄 — 띄어쓰기 섞어 판정이 허용하는 데까지.
  const SYMS = [...SYMBOLS_SAMPLE];
  let mixed = "";
  for (let i = 0; ; i++) {
    const next = mixed + (i % 3 === 2 ? " " : "") + SYMS[i % SYMS.length];
    if (!v2NoteFits(next)) break;
    mixed = next;
  }
  const mixedGot = await measure(page, mixed);
  rows.push({
    case: "글 기호만 · 판정이 허용하는 데까지",
    chars: mixed.length,
    ...mixedGot,
  });
  expect(mixedGot.lines).toBeLessThanOrEqual(V2_NOTE_MAX_LINES);
  expect(mixedGot.overflow).toBe(false);

  // 문단 첫머리의 긴 띄어쓰기 — 판정이 허용하는 데까지(문단 둘 · 각 띄어쓰기 줄 + 낱말).
  const lead = ["", ""].map(() => `${" ".repeat(200)}가나다`).join("\n");
  expect(v2NoteFits(lead)).toBe(true);
  expect(v2NoteFits(`${lead}\n${" ".repeat(200)}가나다`)).toBe(false);
  const leadGot = await measure(page, lead);
  rows.push({
    case: "앞 띄어쓰기 200칸 + 낱말 × 2",
    chars: lead.length,
    ...leadGot,
  });
  expect(leadGot.lines).toBeLessThanOrEqual(V2_NOTE_MAX_LINES);
  expect(leadGot.overflow).toBe(false);

  // \r 홀로 이은 글 — 판정은 줄로 센다(넷까지 받는다).
  const cr = Array.from({ length: 4 }, () => "가나다").join("\r");
  expect(v2NoteFits(cr)).toBe(true);
  expect(v2NoteFits(`${cr}\r가나다`)).toBe(false);
  const crGot = await measure(page, cr.replace(/\r/g, "\n"));
  rows.push({ case: "\\r 로 이은 4줄", chars: cr.length, ...crGot });
  expect(crGot.lines).toBe(4);

  const out = path.join(process.cwd(), "test-results", "exam-report-v2-note");
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, "fill.json"), JSON.stringify(rows, null, 1));
  console.log(
    rows
      .map(
        (r) =>
          `${r.case}\t${r.chars}자\t${r.lines}줄\t${(r.fills as number[]).join(" ")}`,
      )
      .join("\n"),
  );
});

test("받는 글자 전부(표 밖 포함)의 실제 폭이 판정의 폭 안이다", async ({
  page,
}) => {
  await page.goto("/dev/exam-report-v2");
  await page.evaluate(() => document.fonts.ready);
  const chars: string[] = [];
  for (let cp = 0x20; cp <= 0x10ffff; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const ch = String.fromCodePoint(cp);
    if (v2NoteProblem(ch) === null) chars.push(ch);
  }
  // 실은 글꼴(Pretendard ∪ Report Symbols)의 글리프 안만 받는다(2026-12-09) — 한자 등은 빠졌다.
  expect(chars.length).toBeGreaterThan(18_000);
  const widths = await page
    .locator('[data-exam-report-page="V2"] .v2-note')
    .first()
    .evaluate((note, list) => {
      const cs = getComputedStyle(note);
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
      const fs = parseFloat(cs.fontSize);
      return list.map((ch) => ctx.measureText(ch).width / fs);
    }, chars);
  const over = chars
    .map((ch, i) => ({
      ch,
      cp: ch.codePointAt(0)!.toString(16),
      em: widths[i],
      judged: noteCharEm(ch),
    }))
    .filter((r) => r.em > r.judged + 0.01);
  console.log(
    `받는 글자 ${chars.length}자 · 판정보다 넓은 글자 ${over.length}자`,
    over.slice(0, 20),
  );
  const groups: Record<string, { n: number; max: number; sample: string }> = {};
  for (const r of over) {
    const key = String(r.judged);
    const g = (groups[key] ??= { n: 0, max: 0, sample: "" });
    g.n++;
    g.max = Math.max(g.max, r.em);
    if (g.sample.length < 40) g.sample += r.ch;
  }
  console.log(JSON.stringify(groups));
  expect(over).toEqual([]);
});

test("받는 글 기호는 줄 높이를 키우지 않고 컬러 이모지로 찍히지 않는다", async ({
  page,
}) => {
  await page.goto("/dev/exam-report-v2");
  await page.evaluate(() => document.fonts.ready);
  const list = acceptedSymbols();
  expect(list.length).toBeGreaterThan(4_000);
  const res = await page
    .locator('[data-exam-report-page="V2"] .v2-note')
    .first()
    .evaluate((note, chars) => {
      const cs = getComputedStyle(note);
      const probe = document.createElement("div");
      probe.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;font-size:${cs.fontSize};line-height:${cs.lineHeight};font-family:${cs.fontFamily}`;
      note.parentElement!.appendChild(probe);
      probe.textContent = "가";
      const base = probe.getBoundingClientRect().height;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 60;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.font = `40px ${cs.fontFamily}`;
      ctx.textBaseline = "top";
      const rows = chars.map((ch) => {
        probe.textContent = `가${ch}가`;
        const grow = probe.getBoundingClientRect().height - base;
        ctx.clearRect(0, 0, 60, 60);
        ctx.fillStyle = "#000";
        ctx.fillText(ch, 2, 2);
        const px = ctx.getImageData(0, 0, 60, 60).data;
        let color = 0;
        for (let i = 0; i < px.length; i += 4)
          if (
            px[i + 3] > 50 &&
            (Math.abs(px[i] - px[i + 1]) > 30 ||
              Math.abs(px[i + 1] - px[i + 2]) > 30)
          )
            color++;
        return { ch, grow, color };
      });
      probe.remove();
      return rows;
    }, list);
  const bad = res.filter((r) => r.grow > 0.5 || r.color > 0);
  console.log(
    `글 기호 ${res.length}자 · 줄 높이를 키우거나 컬러로 찍힌 글자`,
    bad,
  );
  expect(bad).toEqual([]);
});

test("받는 글자는 모두 실은 글꼴(Pretendard · Report Symbols)로 찍힌다 — 시스템 대체 글꼴 0", async ({
  page,
}) => {
  await page.goto("/dev/exam-report-v2");
  await page.evaluate(() => document.fonts.ready);
  const chars: string[] = [];
  for (let cp = 0x21; cp <= 0x10ffff; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const ch = String.fromCodePoint(cp);
    if (v2NoteProblem(ch) === null) chars.push(ch);
  }
  // 한마디 칸과 같은 글꼴 차례의 칸에 받는 글자 전부를 싣고, Chromium 이 실제로 쓴 글꼴을 묻는다.
  await page
    .locator('[data-exam-report-page="V2"] .v2-note')
    .first()
    .evaluate((note, text) => {
      const cs = getComputedStyle(note);
      const probe = document.createElement("div");
      probe.id = "glyph-probe";
      probe.style.cssText = `font-family:${cs.fontFamily};font-size:${cs.fontSize};white-space:normal;width:600px`;
      probe.textContent = text;
      note.parentElement!.appendChild(probe);
    }, chars.join(" "));
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "#glyph-probe",
  });
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  console.log(`받는 글자 ${chars.length}자 · 쓴 글꼴`, fonts);
  expect(fonts.filter((f) => !f.isCustomFont)).toEqual([]);
  expect(fonts.map((f) => f.familyName).sort()).toEqual(
    ["Pretendard Variable", "Report Symbols"].sort(),
  );
});

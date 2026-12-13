// 강의 파일럿 재생기 — 시각 t 를 주면 그 순간의 판서를 똑같이 그린다(재생 · 프레임 렌더 공용).
// 입력: window.LESSON · window.TIMING · window.GLYPHS · window.STYLE (build.mjs 가 심는다)
(function () {
  "use strict";
  // 짝 맞는 닫는 괄호 — \f{\r{3}}{2} 처럼 겹쳐도
  function closeBrace(text, open) {
    let d = 0;
    for (let i = open; i < text.length; i++) {
      if (text[i] === "\\" && (text[i + 1] === "{" || text[i + 1] === "}")) {
        i++; // \{ \} 는 글자 그대로의 중괄호 — 짝을 세지 않는다
        continue;
      }
      if (text[i] === "{") d++;
      else if (text[i] === "}" && --d === 0) return i;
    }
    return text.length;
  }
  function parseRuns(text, group, offset = 0) {
    const out = [];
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === "\\" && (text[i + 1] === "{" || text[i + 1] === "}")) {
        // \{ \} — 판서에 쓰는 중괄호(혼합 계산의 { })
        out.push({ ch: text[i + 1], sup: false, start: offset + i, end: offset + i + 2 });
        i++;
        continue;
      }
      if (c === "\\" && text[i + 1] === "f" && text[i + 2] === "{") {
        // 분수 \f{분자}{분모} — 분자·분모는 그 안에서 다시 글(위첨자는 없음)
        const j = closeBrace(text, i + 2);
        const k = closeBrace(text, j + 1);
        out.push({ frac: [text.slice(i + 3, j), text.slice(j + 2, k)], offsets: [offset + i + 3, offset + j + 2], start: offset + i, end: offset + k + 1 });
        i = k;
        continue;
      }
      if (c === "\\" && "rodalh".includes(text[i + 1]) && text[i + 2] === "{") {
        // \r{..} 근호(√ 와 윗줄) · \o{AB} 윗줄(선분) · \a{AB} 반직선 · \l{AB} 직선 · \h{AB} 호(위로 굽은 줄) · \d{3} 글자 위 점(순환마디)
        const kind = text[i + 1];
        const j = closeBrace(text, i + 2);
        const gid = group(kind);
        if (kind === "r") out.push({ ch: "√", sup: false, radOf: gid, start: offset + i, end: offset + i + 3 });
        for (const r of parseRuns(text.slice(i + 3, j), group, offset + i + 3)) {
          out.push({ ...r, [kind === "d" ? "dot" : "over"]: gid, overStart: offset + i, overEnd: offset + j + 1 });
        }
        i = j;
        continue;
      }
      if (c === "^" || (c === "_" && text[i + 1] && text[i + 1] !== "_" && text[i - 1] !== "_")) {
        // ^ 위첨자 · _ 아래첨자(x_1) — 한 글자 또는 {..}. 밑줄 «__» 는 글자 그대로
        const key = c === "^" ? "sup" : "sub";
        if (text[i + 1] === "{") {
          const j = closeBrace(text, i + 1);
          for (let k = i + 2; k < j; k++) out.push({ ch: text[k], [key]: true, start: offset + k, end: offset + k + 1 });
          i = j;
        } else {
          out.push({ ch: text[i + 1], [key]: true, start: offset + i + 1, end: offset + i + 2 });
          i++;
        }
      } else out.push({ ch: c, sup: false, start: offset + i, end: offset + i + 1 });
    }
    return out;
  }

  // 판서와 검사기가 같은 글자 번호를 쓴다. 분수 가로줄 · 윗줄도 각 한 글자다.
  function boardGlyphText(text, from = 0, to = 99) {
    let sequence = 0;
    const group = () => ++sequence;
    function spans(source, offset) {
      const runs = parseRuns(source, group, offset);
      return runs.flatMap((r, index) => {
        const glyphs = r.frac ? [...spans(r.frac[0], r.offsets[0]), r, ...spans(r.frac[1], r.offsets[1])] : [r];
        if (r.over && runs[index + 1]?.over !== r.over) glyphs.push({ start: r.overStart, end: r.overEnd });
        return glyphs;
      });
    }
    const glyphs = spans(text, 0);
    const selected = glyphs.slice(from, to + 1);
    if (!selected.length) return "";
    if (selected.length === glyphs.length) return text;
    return text.slice(Math.min(...selected.map((g) => g.start)), Math.max(...selected.map((g) => g.end)))
      .replace(/^\\[rodalh]\{(?!.*\})/, "");
  }

  if (typeof module === "object" && typeof window === "undefined") {
    module.exports = { boardGlyphText };
    return;
  }

  const L = window.LESSON;
  const T = window.TIMING;
  const G = window.GLYPHS;
  const S = window.STYLE;
  const SVGNS = "http://www.w3.org/2000/svg";
  const W = 1920;
  const H = 1080;

  // ── 결정적 난수 ───────────────────────────────────────────
  let seed = S.seed || 7;
  function rnd() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }
  const jit = (a) => (rnd() * 2 - 1) * a;

  // ── 무대 ──────────────────────────────────────────────────
  const stage = document.getElementById("stage");
  const ink = document.getElementById("ink");
  const penEl = document.getElementById("pen");
  const caption = document.getElementById("caption");
  const world = document.getElementById("world");
  // 큰 칠판 위를 옮겨 다니는 화면 — {t0, t1, from, to} (판 좌표의 화면 왼쪽 위)
  const cams = [];

  function fit() {
    const k = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = `scale(${k})`;
    stage.dataset.k = k;
  }
  if (!window.__CAPTURE) {
    window.addEventListener("resize", fit);
    fit();
  }

  // ── 지면(인쇄된 교재) ─────────────────────────────────────
  function buildPage() {
    (L.pages || [L.page]).forEach((p, i) => buildOnePage(document.getElementById(i ? `page-${i}` : "page"), p, i));
  }
  function buildOnePage(page, p, i) {
    let html = `<div class="unit">${p.unit ?? L.unitLabel}</div>`;
    html += `<h1><span class="badge">${p.badge}</span><span id="${i ? `page-heading-${i}` : "page-heading"}">${p.heading}</span></h1>`;
    for (const b of p.blocks) {
      html += `<div class="blk ${b.kind}">${b.html}</div>`;
    }
    page.innerHTML = html;
    // $...$ → KaTeX
    page.querySelectorAll(".blk").forEach((el) => {
      el.innerHTML = el.innerHTML.replace(/\$([^$]+)\$/g, (_, tex) =>
        window.katex.renderToString(tex.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"), { throwOnError: false }),
      );
    });
  }

  function stageRect(el) {
    const r = el.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const k = s.width / W;
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  }

  // ── 손글씨 배치 ───────────────────────────────────────────
  // 글 «60=2^2×3» — ^ 뒤 한 글자(또는 ^{..})는 위첨자
  let groupSeq = 0;
  const overKind = {}; // 윗줄 묶음의 꼴 — o 선분 · a 반직선(오른쪽 화살) · l 직선(양쪽 화살)
  const OPS = new Set(["=", "+", "×", "−", "-"]);
  const BRACKETS = { "(": ")", "[": "]", "{": "}" };

  function groupGlyphs(glyphs, kind) {
    const group = { kind };
    for (const glyph of glyphs) (glyph.groups ??= []).push(group);
  }

  function groupBrackets(glyphs) {
    const opens = [];
    glyphs.forEach((glyph, i) => {
      if (BRACKETS[glyph.ch]) opens.push(i);
      const j = opens.at(-1);
      if (j !== undefined && BRACKETS[glyphs[j].ch] === glyph.ch) {
        opens.pop();
        groupGlyphs(glyphs.slice(j + 1, i), "brackets");
      }
    });
  }

  /** 글자들을 획(무대 좌표 폴리라인)으로. 글자마다 상자도 돌려준다. */
  function layoutText(text, x0, y0, size, spacing) {
    const runs = parseRuns(text, (kind) => {
      const id = ++groupSeq;
      overKind[id] = kind;
      return id;
    });
    let x = x0;
    const glyphs = [];
    const hand = S.hand || {};
    const rot = hand.rot ?? 3;
    const wob = hand.wobble ?? 0.02;
    let baseDrift = 0;
    // 묶음(근호 · 윗줄)이 끝나면 윗줄을 긋는다 — 근호면 √ 꼭대기에서 이어 긋는다
    function closeOver(gid) {
        const grp = glyphs.filter((q) => q.over === gid);
        const rad = glyphs.find((q) => q.radOf === gid);
        const x1 = Math.min(...grp.map((q) => q.box.x));
        const x2 = Math.max(...grp.map((q) => q.box.x + q.box.w));
        let pts;
        if (rad && grp.some((q) => q.box.y + q.box.h > rad.box.y + rad.box.h + size * 0.15)) {
          // 분수가 든 근호 — √ 를 위아래로 늘여 분모까지 덮는다
          const st0 = rad.strokes[0];
          const ys = st0.map((p) => p[1]);
          const t0 = Math.min(...ys);
          const b0 = Math.max(...ys);
          const t1 = Math.min(...grp.map((q) => q.box.y)) - size * 0.04;
          const b1 = Math.max(...grp.map((q) => q.box.y + q.box.h)) - size * 0.05;
          rad.strokes[0] = st0.map(([px, py]) => [px, t1 + ((py - t0) / (b0 - t0 || 1)) * (b1 - t1)]);
        }
        if (rad) {
          const st = rad.strokes[0];
          const end = st[st.length - 1];
          // 지수가 든 근호는 윗줄을 지수 위로 올린다
          const top = Math.min(...grp.map((q) => q.box.y)) - size * 0.02;
          pts = top < end[1] - 4 ? [end, [end[0] + 3, top], [x2 + size * 0.04, top + jit(2)]] : [end, [x2 + size * 0.04, end[1] + jit(2)]];
        } else {
          const y = Math.min(...grp.map((q) => q.box.y)) + size * 0.1;
          const k = overKind[gid];
          const ext = k === "a" || k === "l" ? size * 0.08 : 0;
          pts = [[x1 - (k === "l" ? ext : 0), y + jit(1.5)], [x2 + ext, y + jit(1.5)]];
          if (k === "h") {
            // 호 ⌒ — 양 끝은 글자 위, 가운데가 위로 솟는다
            const h = size * 0.13;
            pts = [];
            for (let i = 0; i <= 16; i++) {
              const t = i / 16;
              pts.push([x1 + (x2 - x1) * t, y + 2 - h * 4 * t * (1 - t)]);
            }
          }
        }
        const strokes = [wobblyLine(pts, 0.6)];
        const k = overKind[gid];
        if (!rad && (k === "a" || k === "l")) {
          // 화살촉 — 반직선은 오른쪽 끝에, 직선은 양쪽 끝에
          const h = size * 0.13;
          const [rx, ry] = pts[pts.length - 1];
          strokes.push([[rx - h, ry - h * 0.55], [rx, ry], [rx - h, ry + h * 0.55]]);
          if (k === "l") {
            const [lx, ly] = pts[0];
            strokes.push([[lx + h, ly - h * 0.55], [lx, ly], [lx + h, ly + h * 0.55]]);
          }
        }
        const topY = Math.min(...pts.map((p) => p[1]));
        const bar = { ch: "‾", strokes, box: { x: pts[0][0], y: topY - 4, w: pts[pts.length - 1][0] - pts[0][0], h: Math.max(8, pts[0][1] - topY + 8) } };
        if (rad) groupGlyphs(grp, "radical");
        glyphs.push(bar);
    }
    for (let ri = 0; ri < runs.length; ri++) {
      const r = runs[ri];
      const prevRun = runs[ri - 1];
      // 분수 안과 위아래첨자 앞, 근호나 윗줄 아래에는 틈을 넣지 않는다.
      if (spacing?.gaps.has(glyphs.length) && !r.sup && !r.sub && prevRun?.ch !== "√" &&
          (!r.over || (r.over !== prevRun?.over && r.over !== prevRun?.radOf))) x += spacing.amount;
      if (r.frac) {
        // 분자 · 가로줄 · 분모를 위아래로 — 폭은 둘 중 넓은 쪽
        const fs = size * 0.74;
        const widthOf = (t) => {
          const saved = seed;
          const pr = layoutText(t, 0, 0, fs);
          seed = saved;
          const l = pr[pr.length - 1];
          return l ? l.box.x + l.box.w : 0;
        };
        const wn = widthOf(r.frac[0]);
        const wd = widthOf(r.frac[1]);
        const w = Math.max(wn, wd) + size * 0.22;
        // 대분수 — 앞이 숫자면 자연수와 가로줄 사이를 띄운다
        x += /[0-9]/.test(runs[ri - 1]?.ch || "") && !runs[ri - 1].sup && !runs[ri - 1].sub ? size * 0.2 : size * 0.06;
        const barY = y0 - size * 0.3 + baseDrift;
        const num = layoutText(r.frac[0], x + (w - wn) / 2, barY - size * 0.1 - Math.max(0, size - 90) * 0.06, fs);
        const bar = { ch: "/", strokes: [wobblyLine([[x, barY + jit(1.5)], [x + w, barY + jit(1.5)]], 0.8)], box: { x, y: barY - 4, w, h: 8 } };
        const den = layoutText(r.frac[1], x + (w - wd) / 2, barY + fs * 0.98, fs);
        // 분자나 분모만 감쌀 때 분수선과 사이에 고리 한 획이 들어갈 틈을 만든다.
        const barIndex = glyphs.length + num.length;
        for (const [edge, group, direction] of [[barIndex, num, -1], [barIndex + 1, den, 1]]) {
          if (!spacing?.fractionGaps.has(edge)) continue;
          const dy = spacing.fractionGap * direction;
          for (const glyph of group) {
            glyph.box.y += dy;
            for (const stroke of glyph.strokes) for (const point of stroke) point[1] += dy;
          }
        }
        groupGlyphs(num, "fraction");
        groupGlyphs(den, "fraction");
        for (const q of [...num, bar, ...den]) q.over = r.over;
        glyphs.push(...num, bar, ...den);
        x += w + size * 0.1;
        if (r.over && runs[ri + 1]?.over !== r.over) closeOver(r.over);
        continue;
      }
      const g = (r.ch === "-" && G["−"]) || G[r.ch] || G["?"]; // 판서의 - 는 수학의 빼기 · 음의 부호 − 로 쓴다
      const s = (r.sup || r.sub ? size * 0.58 : size) * (1 + jit(0.04));
      const lift = r.sup ? -size * 0.42 : r.sub ? size * 0.16 : 0;
      if (OPS.has(r.ch)) x += size * 0.08;
      baseDrift += jit(size * 0.012);
      const by = y0 + lift + baseDrift + jit(size * 0.015);
      const ang = (jit(rot) * Math.PI) / 180;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const cx = x + (g.adv * s) / 2;
      const cy = by - s * 0.35;
      const strokes = g.strokes.map((st) =>
        st.map(([gx, gy]) => {
          const px = x + gx * s + jit(s * wob);
          const py = by + gy * s + jit(s * wob);
          const dx = px - cx;
          const dy = py - cy;
          return [cx + dx * ca - dy * sa, cy + dx * sa + dy * ca];
        }),
      );
      const top = by - s * 0.78;
      const gl = { ch: r.ch, strokes, box: { x, y: top, w: g.adv * s * 0.95, h: s * 0.9 }, over: r.over, radOf: r.radOf };
      glyphs.push(gl);
      if (r.dot) {
        const dx = x + (g.adv * s * 0.9) / 2;
        const dy = top + size * 0.07;
        gl.strokes.push([[dx - 2, dy], [dx + 2, dy - 2], [dx + 3, dy + 2], [dx - 1, dy + 1]]);
      }
      const prev = glyphs[glyphs.length - 2];
      if (r.over && runs[ri + 1]?.over !== r.over) closeOver(r.over);
      if (prev && prev.ch === "√" && !prev.radOf) {
        const st = prev.strokes[0];
        const end = st[st.length - 1];
        prev.strokes.push([end, [x + g.adv * s * 0.95, end[1] + jit(2)]]);
      }
      x += g.adv * s * (hand.tracking ?? 0.9);
      if (OPS.has(r.ch)) x += size * 0.08;
    }
    groupBrackets(glyphs);
    return glyphs;
  }

  // ── 손으로 그린 도형 ──────────────────────────────────────
  function wobblyLine(pts, amp) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const n = Math.max(2, Math.round(len / 40));
      const nx = -(y2 - y1) / (len || 1);
      const ny = (x2 - x1) / (len || 1);
      const bow = jit(amp * 1.5);
      for (let k = i === 0 ? 0 : 1; k <= n; k++) {
        const t = k / n;
        const b = Math.sin(Math.PI * t) * bow + jit(amp * 0.3);
        out.push([x1 + (x2 - x1) * t + nx * b, y1 + (y2 - y1) * t + ny * b]);
      }
    }
    return out;
  }

  function underlineStroke(box, style) {
    const y = box.y + box.h + 6 + jit(2);
    const x1 = box.x - 6 + jit(3);
    const x2 = box.x + box.w + 6 + jit(3);
    const slope = jit(3);
    if (style === "wave") {
      const pts = [];
      const n = Math.max(6, Math.round((x2 - x1) / 9));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        pts.push([x1 + (x2 - x1) * t, y + slope * t + Math.sin(t * Math.PI * ((x2 - x1) / 26)) * 4.5]);
      }
      return [pts];
    }
    return [wobblyLine([[x1, y], [x2, y + slope]], 1.4)];
  }

  function ellipseStroke(box, pad) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const rx = box.w / 2 + pad * 1.4;
    const ry = box.h / 2 + pad;
    const a0 = -Math.PI * (0.62 + jit(0.06));
    const sweep = Math.PI * 2 * (1.08 + jit(0.03));
    const pts = [];
    const n = 64;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = a0 + sweep * t;
      const grow = 1 + t * 0.06; // 끝이 바깥으로 살짝 빗나간다
      pts.push([cx + Math.cos(a) * rx * grow + jit(1), cy + Math.sin(a) * ry * grow + jit(1)]);
    }
    return pts;
  }

  const RING_CLEARANCE = 4;
  const DISK_DIRECTIONS = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);

  function fitAnswerOval({ box, points, glyphWidth, left, right }, pad, width) {
    const inset = (glyphWidth + width) / 2 + RING_CLEARANCE + 2;
    const sidePad = Math.max(pad + 6, inset + 13, box.h * 0.32, box.w * 0.13);
    const room = (gap, neighbor) => Math.min(sidePad, Math.max(
      gap / 2, gap - (width + neighbor.lineWidth) / 2 - RING_CLEARANCE - 1.2,
    ));
    const x1 = box.x - room(box.x - left.edge, left);
    const x2 = box.x + box.w + room(right.edge - box.x - box.w, right);
    const cx = (x1 + x2) / 2;
    const cy = box.y + box.h / 2;
    const rx = (x2 - x1) / 2;
    const minRY = box.h / 2 + Math.max(pad, inset + 3);
    const maxRY = box.h / 2 + Math.max(pad + 6, 25, box.h * 0.52);
    const outline = points.flatMap(([x, y]) => DISK_DIRECTIONS.map(([dx, dy]) => [
      Math.min(1 - 0.8 / rx, Math.abs(x + dx * inset - cx) / rx),
      Math.abs(y + dy * inset - cy),
    ]));
    let ry;
    let power = 2;
    // 먼저 타원을 맞춘다. 높이가 지나치게 커질 때만 옆을 조금씩 편다.
    for (; power <= 10; power += 0.5) {
      ry = minRY;
      for (const [x, y] of outline) {
        ry = Math.max(ry, y / (1 - x ** power) ** (1 / power));
        if (ry > maxRY) break;
      }
      if (ry <= maxRY) break;
    }
    return { x1, x2, cx, cy, rx, ry: Math.min(ry, maxRY), power: Math.min(power, 10) };
  }

  function answerRing(ink, pad, fitOval) {
    const { box, points, glyphWidth, left, right } = ink;
    const before = box.x - left.edge;
    const after = right.edge - box.x - box.w;
    // 글자 사이가 아주 좁을 때만 동그라미의 획을 가늘게 한다.
    const width = Math.max(1.5, Math.min(
      S.markWidth,
      before - (glyphWidth + left.lineWidth) / 2 - 1.6,
      after - (glyphWidth + right.lineWidth) / 2 - 1.6,
    ));
    const clearance = (width + glyphWidth) / 2;
    const sidePad = Math.max(pad, clearance + 6, box.h * 0.2);
    let x1 = box.x - Math.min(sidePad, before / 2);
    let x2 = box.x + box.w + Math.min(sidePad, after / 2);
    let cx = (x1 + x2) / 2;
    let rx = (x2 - x1) / 2;
    let cy = box.y + box.h / 2;
    let ry = box.h / 2 + Math.max(pad, clearance + 11);

    let power = 2;
    if (fitOval) {
      ({ x1, x2, cx, cy, rx, ry, power } = fitAnswerOval(ink, pad, width));
    } else {
      // 원래 글자 자리를 쓸 때는 두 글자의 중간까지만 허용한다.
      const inset = clearance + 2;
      const padded = points.map(([x, y]) => {
        const outerX = x < cx ? Math.max(x - inset, x1 + 0.8) : Math.min(x + inset, x2 - 0.8);
        return [Math.abs(outerX - cx) / rx, (Math.abs(y - cy) + inset) / ry];
      });
      while (power < 10 && padded.some(([x, y]) => x ** power + y ** power > 1)) power += 0.5;
    }

    const a0 = -Math.PI * (0.5 + jit(0.06));
    const sweep = Math.PI * 2 * (1.08 + jit(0.03));
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const a = a0 + (sweep * i) / 64;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const r = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power);
      // 끝이 윗변에서 조금 바깥으로 빗나가며, 좌우는 빈 틈 안에서만 떤다.
      const tail = Math.max(0, (a - a0 - Math.PI * 2) / (sweep - Math.PI * 2));
      pts.push([
        Math.min(x2, Math.max(x1, cx + c * rx * r + jit(0.7))),
        cy + s * ry * r + jit(0.7) - tail * 3,
      ]);
    }
    return { pts, width };
  }

  function loopStroke(box, pad) {
    // 세로로 긴 묶음 — 둥근 사각 고리
    const x1 = box.x - pad;
    const y1 = box.y - pad;
    const x2 = box.x + box.w + pad;
    const y2 = box.y + box.h + pad;
    const r = Math.min(30, (x2 - x1) / 2);
    const pts = [];
    const seg = (ax, ay, bx, by) => wobblyLine([[ax, ay], [bx, by]], 1.2).slice(1);
    const arc = (cx, cy, a0, a1) => {
      for (let i = 1; i <= 8; i++) {
        const a = a0 + ((a1 - a0) * i) / 8;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    };
    pts.push([x1 + r, y1]);
    pts.push(...seg(x1 + r, y1, x2 - r, y1));
    arc(x2 - r, y1 + r, -Math.PI / 2, 0);
    pts.push(...seg(x2, y1 + r, x2, y2 - r));
    arc(x2 - r, y2 - r, 0, Math.PI / 2);
    pts.push(...seg(x2 - r, y2, x1 + r, y2));
    arc(x1 + r, y2 - r, Math.PI / 2, Math.PI);
    pts.push(...seg(x1, y2 - r, x1, y1 + r));
    arc(x1 + r, y1 + r, Math.PI, Math.PI * 1.5);
    pts.push([x1 + r + 18, y1 - 3]);
    return [pts];
  }

  function fittedLoop(bounds, radius) {
    const { left, right, top, bottom } = bounds;
    const points = [];
    for (const [index, [x, y]] of [
      [right - radius, top + radius], [right - radius, bottom - radius],
      [left + radius, bottom - radius], [left + radius, top + radius],
    ].entries()) {
      for (let step = 0; step <= 6; step++) {
        const angle = (index - 1 + step / 6) * Math.PI / 2;
        points.push([x + radius * Math.cos(angle), y + radius * Math.sin(angle)]);
      }
    }
    points.unshift(points.at(-1));
    return points;
  }

  function union(boxes) {
    const x1 = Math.min(...boxes.map((b) => b.x));
    const y1 = Math.min(...boxes.map((b) => b.y));
    const x2 = Math.max(...boxes.map((b) => b.x + b.w));
    const y2 = Math.max(...boxes.map((b) => b.y + b.h));
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  // ── 동작 → 획 묶음 ────────────────────────────────────────
  const refs = {};
  const continuedWrites = new Map();
  const writeLog = []; // 판서(write)마다 글자 수 — 검사기가 대본 쪽 글자 세기(RF)와 견준다
  const writeLocations = [];
  let activeScreen = 0;
  const refKind = {};
  const tables = {};
  let autoId = 0;
  const axes = {};

  /** 가운데 맞춰 쓰기 — 한 번 배치해 폭을 재고, 그만큼 당겨서 다시 배치 */
  function writeCentered(a) {
    // align: "center"(x 가 가운데) · "right"(x 가 오른쪽 끝) · "eq"(x 에 첫 «=» 의 왼쪽 끝 — 여러 줄 식의 등호 맞추기)
    const saved = seed;
    const probe = layoutText(a.text, 0, a.y, a.size, a._ringSpacing);
    const last = probe[probe.length - 1];
    const width = last ? last.box.x + last.box.w : 0;
    seed = saved;
    let x = a.x - width / 2;
    if (a.align === "right") x = a.x - width;
    if (a.align === "eq") {
      const eq = probe.find((q) => q.ch === "=");
      x = eq ? a.x - eq.box.x : a.x;
    }
    return actionStrokes({ ...a, type: "write", _c: true, id: a.id || `w${++autoId}`, x });
  }
  // 지면 글의 줄마다 상자 — 여러 줄로 꺾인 글은 줄마다 밑줄, 분수처럼 아래로 내려간 글자는 그 아래로
  function pageLines(sel) {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`표적 없음: ${sel}`);
    const s = stage.getBoundingClientRect();
    const k = s.width / W;
    const conv = (r) => ({ x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k });
    const frags = [...el.getClientRects()].map(conv).filter((r) => r.w > 1);
    if (frags.length === 0) return [stageRect(el)];
    const lines = [];
    for (const f of frags) {
      const L = lines.find((l) => Math.abs(l.y + l.h / 2 - (f.y + f.h / 2)) < f.h * 0.6);
      if (L) Object.assign(L, union([L, f]));
      else lines.push({ ...f });
    }
    const inner = [...el.querySelectorAll("*")].flatMap((d) => [...d.getClientRects()].map(conv)).filter((r) => r.w > 1 && r.h > 1);
    // 안쪽 글자(분수의 분모 등)는 세로 가운데가 가장 가까운 줄에 붙인다 — 그 줄만 아래로 늘린다
    const base = lines.map((l) => ({ ...l }));
    for (const r of inner) {
      const cy = r.y + r.h / 2;
      let best = -1;
      let bd = Infinity;
      base.forEach((l, i) => {
        if (r.x + r.w <= l.x - 2 || r.x >= l.x + l.w + 2) return;
        const d = Math.abs(cy - (l.y + l.h / 2));
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best < 0 || bd > base[best].h) continue;
      const l = lines[best];
      l.h = Math.max(l.y + l.h, r.y + r.h) - l.y;
    }
    return lines;
  }

  function resolveTarget(target) {
    if (typeof target === "string") {
      const el = document.querySelector(target);
      if (!el) throw new Error(`표적 없음: ${target}`);
      return stageRect(el);
    }
    if (target.refs) return union(target.refs.map((r) => resolveTarget(typeof r === "string" ? { ref: r, from: 0, to: 99 } : r)));
    const g = targetGlyphs(target.ref);
    return union(g.slice(target.from, target.to + 1).map((x) => x.box));
  }

  function targetGlyphs(ref) {
    const glyphs = refs[ref];
    if (!glyphs) throw new Error(`판서 표적 없음: ${ref}`);
    return glyphs;
  }

  function circleRanges(target) {
    if (typeof target === "string") return [];
    return target.refs
      ? target.refs.map((ref) => typeof ref === "string" ? { ref, from: 0, to: 99 } : ref)
      : [target];
  }

  function glyphInkBox(glyph) {
    if (!glyph.paths?.length) return null;
    return glyph.inkBox ??= {
      ...union(glyph.paths.map((path) => {
        const { x, y, width, height } = path.getBBox();
        return { x, y, w: width, h: height };
      })),
      lineWidth: Number(glyph.paths[0].getAttribute("stroke-width")),
    };
  }

  function circleInk(target, pad) {
    if (typeof target === "string") return null;
    const selected = new Set();
    const siblings = new Set();
    for (const { ref, from, to } of circleRanges(target)) {
      const glyphs = targetGlyphs(ref);
      for (const glyph of glyphs.slice(from, to + 1)) selected.add(glyph);
      for (const id of continuedWrites.get(ref) ?? [ref]) {
        for (const glyph of refs[id]) siblings.add(glyph);
      }
    }

    // 획이 없는 공백은 빼고 실제 획의 상자를 쓴다. 도 기호 · 지수 · 분수의 높이도 이 상자에 들어간다.
    const boxes = [];
    const points = [];
    for (const glyph of selected) {
      const box = glyphInkBox(glyph);
      if (box) {
        boxes.push(box);
        for (const stroke of glyph.strokes) points.push(...stroke);
      } else if (!glyph.strokes) return null; // 도형 표적은 기존 상자로 감싼다.
    }
    if (!boxes.length) return null;
    const box = union(boxes);
    const glyphWidth = Math.max(...boxes.map((b) => b.lineWidth));
    const reachY = Math.max(pad, (S.markWidth + glyphWidth) / 2 + 11) + 4;
    let left = { edge: -Infinity, lineWidth: 0 };
    let right = { edge: Infinity, lineWidth: 0 };
    for (const glyph of siblings) {
      if (selected.has(glyph)) continue;
      const neighbor = glyphInkBox(glyph);
      if (!neighbor || neighbor.y > box.y + box.h + reachY || neighbor.y + neighbor.h < box.y - reachY) continue;
      const end = neighbor.x + neighbor.w;
      if (end <= box.x && end > left.edge) left = { edge: end, lineWidth: neighbor.lineWidth };
      if (neighbor.x >= box.x + box.w && neighbor.x < right.edge) right = { edge: neighbor.x, lineWidth: neighbor.lineWidth };
    }
    return { box, points, glyphWidth, left, right, selected };
  }

  // 팔레트가 있으면(칠판) 동작 종류마다 분필 색 — 판서는 흰색, 밑줄 노랑, 동그라미 분홍, 묶음 하늘색
  function colorFor(a, fallback) {
    const P = S.palette;
    if (!P) return fallback;
    if (a.color && P[a.color]) return P[a.color];
    const NAMED = { white: P.write, yellow: P.underline, pink: P.circle, blue: P.loop };
    if (a.color && NAMED[a.color]) return NAMED[a.color];
    if (a.color && a.color.startsWith("#")) return a.color;
    return P[a.type] || P.write;
  }

  function actionStrokes(a) {
    const W_ = S.inkWidth;
    switch (a.type) {
      case "write": {
        if (a.after && !a._a) {
          // 앞 판서(분수 등 폭을 미리 모르는 것) 바로 뒤에 이어 쓴다
          const g = refs[a.after];
          if (!g) throw new Error(`이어 쓸 판서 없음: ${a.after}`);
          const b = union(g.map((q) => q.box));
          const row = continuedWrites.get(a.after) ?? new Set([a.after]);
          row.add(a.id);
          continuedWrites.set(a.after, row);
          continuedWrites.set(a.id, row);
          const gap = (a.gap ?? a.size * 0.2) + (a._ringSpacing?.before ? a._ringSpacing.amount : 0);
          return actionStrokes({ ...a, _a: true, x: b.x + b.w + gap });
        }
        if (a.over && !a._o) {
          // 약분 수 — 글자 범위(over) 한가운데의 위(분자 · 자연수) 또는 아래(분모). 높이는 그 판서 전체에 맞춰 한 줄로
          const b = resolveTarget(a.over);
          let whole = b;
          if (a.over.ref) {
            const g = refs[a.over.ref];
            if (!g) throw new Error(`위에 쓸 판서 없음: ${a.over.ref}`);
            whole = union(g.map((q) => q.box));
          }
          if (a.place === "left" || a.place === "right") {
            // 옆 이름표 — 굽은 화살표 바깥에, 높이 가운데
            const yy = whole.y + whole.h / 2 + a.size * 0.35;
            if (a.place === "left") return writeCentered({ ...a, _o: true, _c: false, align: "right", x: whole.x - 10, y: yy });
            return actionStrokes({ ...a, _o: true, x: whole.x + whole.w + 10, y: yy });
          }
          const y = a.place === "below" ? whole.y + whole.h + 4 + a.size * 0.78 + (a.lift || 0) : whole.y - 6 - (a.lift || 0);
          return writeCentered({ ...a, _o: true, x: b.x + b.w / 2 + (a.dx || 0), y });
        }
        if ((a.align === "center" || a.align === "right" || a.align === "eq") && !a._c) return writeCentered({ ...a, _c: true });
        const glyphs = layoutText(a.text, a.x, a.y, a.size, a._ringSpacing);
        refs[a.id] = glyphs;
        writeLog.push({ id: a.id, text: a.text, n: glyphs.length });
        writeLocations.push({ ...union(glyphs.map((g) => g.box)), screen: activeScreen });
        const list = [];
        glyphs.forEach((g, gi) =>
          g.strokes.forEach((st, si) =>
            list.push({ pts: st, w: W_ * (a.size / 64), color: colorFor(a, S.ink), gap: si === 0 && gi > 0 ? 0.1 : 0.05, speed: S.writeSpeed, glyph: g }),
          ),
        );
        return list;
      }
      case "ladder": {
        const top = a.y - 66;
        const bot = a.y + 16;
        const pts = wobblyLine([[a.x + jit(2), top], [a.x, bot], [a.x + a.w, bot + jit(3)]], 1.2);
        const lid = a.id || `ladder${Math.round(a.x)}_${a.y}`;
        refs[lid] = [{ box: { x: a.x, y: top, w: a.w, h: bot - top } }];
        refKind[lid] = "shape";
        return [{ pts, w: S.inkWidth, color: colorFor(a, S.ink), gap: 0.08, speed: S.lineSpeed }];
      }
      case "underline": {
        const boxes = typeof a.target === "string" ? pageLines(a.target) : [resolveTarget(a.target)];
        const color = colorFor(a, typeof a.target === "string" ? S.pageMark || S.mark : S.mark);
        return boxes.flatMap((box) => underlineStroke(box, a.style)).map((pts) => ({ pts, w: S.markWidth, color, onPage: typeof a.target === "string", gap: 0.1, speed: S.lineSpeed, under: true }));
      }
      case "circle": {
        const pad = a.pad || 12;
        const targetInk = circleInk(a.target, pad);
        const box = targetInk?.box ?? resolveTarget(a.target);
        // 빈 글자 범위는 그릴 수 없다. 빈 상자를 넘기면 이후 모든 획의 시간이 깨진다.
        if (!Number.isFinite(box.x) || !Number.isFinite(box.y)) return [];
        const ring = targetInk ? answerRing(targetInk, pad, a._fitRing) : { pts: ellipseStroke(box, pad), width: S.markWidth };
        const color = colorFor(a, typeof a.target === "string" ? S.pageMark || S.mark : S.mark);
        return [{ pts: ring.pts, w: ring.width, color, gap: 0.1, speed: S.lineSpeed * 1.2, circle: targetInk }];
      }
      case "link": {
        // 판서 글자 둘을 잇는 선 — 같은 줄의 두 글자 범위(R) 위(또는 아래)로 꺾쇠, curve 면 둥근 호, arrow 면 끝에 화살촉.
        // 높이는 그 판서 전체의 위 · 아래 끝에서 lift 만큼(한 식의 선들이 한 줄에 선다). 이름표는 LINK 의 label 이 이 선 위에 쓴다
        const A = resolveTarget(a.a);
        const B = resolveTarget(a.b);
        if (a.place === "left" || a.place === "right") {
          // 줄이 다른 두 식을 옆에서 잇는 굽은 화살표(가감법 «①×3» · 위 식에서 아래 식으로) — 두 판서의 왼쪽(오른쪽) 끝 바깥으로
          const wa = a.a.ref && refs[a.a.ref] ? union(refs[a.a.ref].map((q) => q.box)) : A;
          const wb = a.b.ref && refs[a.b.ref] ? union(refs[a.b.ref].map((q) => q.box)) : B;
          const left = a.place === "left";
          const xa = left ? Math.min(wa.x, wb.x) - 14 : Math.max(wa.x + wa.w, wb.x + wb.w) + 14;
          const ya = A.y + A.h / 2;
          const yb = B.y + B.h / 2;
          const bulge = a.lift ?? Math.max(30, Math.abs(yb - ya) * 0.35);
          const X = left ? xa - bulge : xa + bulge;
          const cx = 2 * X - xa;
          const pts = [];
          for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            pts.push([(1 - t) * (1 - t) * xa + 2 * t * (1 - t) * cx + t * t * xa, (1 - t) * ya + t * yb]);
          }
          // 이름표 자리 — 굽은 선의 가장 바깥, 높이는 가운데
          if (a.id) refs[a.id] = [{ box: { x: X - 2, y: (ya + yb) / 2 - 2, w: 4, h: 4 } }];
          return actionStrokes({ type: "line", pts, arrow: a.arrow, color: a.color || "yellow", lw: a.lw });
        }
        const whole = (t, box) => (t && t.ref && refs[t.ref] ? union(refs[t.ref].map((q) => q.box)) : box);
        const wa = whole(a.a, A);
        const wb = whole(a.b, B);
        const up = a.place !== "below";
        const cxA = A.x + A.w / 2;
        const cxB = B.x + B.w / 2;
        const ya = up ? wa.y - 6 : wa.y + wa.h + 6;
        const yb = up ? wb.y - 6 : wb.y + wb.h + 6;
        const lift = a.lift ?? (a.curve ? Math.max(22, Math.abs(cxB - cxA) * 0.16) : 20);
        const Y = up ? Math.min(ya, yb) - lift : Math.max(ya, yb) + lift;
        let pts;
        if (a.curve) {
          // 이차 곡선 — 가운데 꼭대기가 Y 에 닿게
          const cx = (cxA + cxB) / 2;
          const cy = 2 * Y - (ya + yb) / 2;
          pts = [];
          for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            pts.push([(1 - t) * (1 - t) * cxA + 2 * t * (1 - t) * cx + t * t * cxB, (1 - t) * (1 - t) * ya + 2 * t * (1 - t) * cy + t * t * yb]);
          }
        } else pts = [[cxA, ya], [cxA, Y], [cxB, Y], [cxB, yb]];
        // 이름표 자리 — 선의 꼭대기(아래 선이면 밑바닥) 한 줄
        if (a.id) refs[a.id] = [{ box: { x: Math.min(cxA, cxB), y: Y - 2, w: Math.abs(cxB - cxA), h: 4 } }];
        return actionStrokes({ type: "line", pts, arrow: a.arrow, color: a.color || "yellow", lw: a.lw });
      }
      case "line": {
        // 꺾은선 · 다각형(closed) · 화살표(arrow) — pts 는 칸 기준 좌표
        const pts = a.closed ? [...a.pts, a.pts[0]] : a.pts;
        const list = [];
        const w = (a.lw || 1) * S.inkWidth * 0.85;
        const color = colorFor(a, S.ink);
        const segLens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
        if (a.dash && segLens.some((d) => d < 30)) {
          // 곡선(호 · 그래프) — 점이 촘촘하니 길이를 따라 끊는다
          const cum = [0];
          segLens.forEach((d) => cum.push(cum[cum.length - 1] + d));
          const tot = cum[cum.length - 1];
          const k = Math.max(2, Math.round(tot / 22));
          const at = (sv) => {
            let i = 1;
            while (i < cum.length - 1 && cum[i] < sv) i++;
            const f = (sv - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
            return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, i];
          };
          for (let j = 0; j < k; j++) {
            const s0 = (tot * j) / k;
            const s1 = (tot * (j + 0.55)) / k;
            const [x0, y0, i0] = at(s0);
            const [x1, y1, i1] = at(s1);
            const piece = [[x0, y0]];
            for (let m = i0; m < i1; m++) piece.push(pts[m]);
            piece.push([x1, y1]);
            list.push({ pts: piece, w, color, gap: 0.02, speed: S.lineSpeed * 1.6, minDur: 0.025 });
          }
        } else if (a.dash) {
          for (let i = 0; i < pts.length - 1; i++) {
            const [x1, y1] = pts[i];
            const [x2, y2] = pts[i + 1];
            const k = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 22));
            for (let j = 0; j < k; j++) {
              const t0 = j / k;
              const t1 = (j + 0.55) / k;
              list.push({ pts: [[x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0], [x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1]], w, color, gap: 0.02, speed: S.lineSpeed * 1.6, minDur: 0.025 });
            }
          }
        } else if (a.sides) {
          // 변마다 따로 긋는다(도형을 손으로 그리듯)
          for (let i = 0; i < pts.length - 1; i++) list.push({ pts: wobblyLine([pts[i], pts[i + 1]], 1.0), w, color, gap: 0.06, speed: S.lineSpeed * 1.2 });
        } else list.push({ pts: wobblyLine(pts, 1.0), w, color, gap: 0.08, speed: S.lineSpeed * 1.2 });
        if (a.arrow) {
          const [x2, y2] = pts[pts.length - 1];
          const [x1, y1] = pts[pts.length - 2];
          const L = Math.hypot(x2 - x1, y2 - y1) || 1;
          const dx = (x2 - x1) / L;
          const dy = (y2 - y1) / L;
          list.push({ pts: [[x2 - dx * 18 - dy * 10, y2 - dy * 18 + dx * 10], [x2, y2], [x2 - dx * 18 + dy * 10, y2 - dy * 18 - dx * 10]], w, color, gap: 0.04, speed: S.lineSpeed });
        }
        if (a.id) {
          refs[a.id] = [{ box: union(a.pts.map(([x, y]) => ({ x, y, w: 0, h: 0 }))) }];
          refKind[a.id] = "shape";
        }
        return list;
      }
      case "rect": {
        const { x, y, w, h } = a;
        return actionStrokes({ ...a, type: "line", closed: true, sides: true, pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });
      }
      case "arc": {
        // 원 · 호 — 각도는 수학 방향(0°=오른쪽, 반시계), 기본은 온 원
        const a0 = ((a.a0 ?? 0) * Math.PI) / 180;
        const a1 = ((a.a1 ?? 360) * Math.PI) / 180;
        const ry = a.ry ?? a.r;
        const n = Math.max(12, Math.round((Math.abs(a1 - a0) * a.r) / 10));
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const t = a0 + ((a1 - a0) * i) / n;
          pts.push([a.cx + Math.cos(t) * a.r + jit(0.8), a.cy - Math.sin(t) * ry + jit(0.8)]);
        }
        if (a.id) refs[a.id] = [{ box: { x: a.cx - a.r, y: a.cy - ry, w: a.r * 2, h: ry * 2 } }];
        if (a.dash) return actionStrokes({ ...a, type: "line", pts, dash: true, id: undefined });
        return [{ pts, w: (a.lw || 1) * S.inkWidth * 0.85, color: colorFor(a, S.ink), gap: 0.08, speed: S.lineSpeed * 1.1 }];
      }
      case "rightangle": {
        // 직각 표시 — 꼭짓점 (x,y), 두 변 방향 a1 · a2 (도), 크기 s
        const s_ = a.s || 22;
        const r1 = (a.a1 * Math.PI) / 180;
        const r2 = (a.a2 * Math.PI) / 180;
        const p1 = [a.x + Math.cos(r1) * s_, a.y - Math.sin(r1) * s_];
        const p2 = [a.x + Math.cos(r2) * s_, a.y - Math.sin(r2) * s_];
        const p3 = [p1[0] + Math.cos(r2) * s_, p1[1] - Math.sin(r2) * s_];
        return [{ pts: [p1, p3, p2], w: S.markWidth * 0.8, color: colorFor({ ...a, color: a.color || "yellow" }, S.mark), gap: 0.05, speed: S.lineSpeed }];
      }
      case "hatch": {
        // 빗금 칠하기 — 다각형 pts 안을 45° 줄로. 분수 막대 · 원 조각 색칠
        const P0 = a.pts;
        const gap = a.gap || 14;
        const ys = P0.map((p) => p[1] + p[0]);
        const lo = Math.min(...ys);
        const hi = Math.max(...ys);
        const list = [];
        const color = colorFor({ ...a, color: a.color || "yellow" }, S.mark);
        let flip = false;
        for (let c = lo + gap / 2; c < hi; c += gap) {
          // 직선 x + y = c 와 다각형 변의 교점
          const xs = [];
          for (let i = 0; i < P0.length; i++) {
            const [x1, y1] = P0[i];
            const [x2, y2] = P0[(i + 1) % P0.length];
            const d1 = x1 + y1 - c;
            const d2 = x2 + y2 - c;
            if ((d1 < 0) !== (d2 < 0)) {
              const t = d1 / (d1 - d2);
              xs.push(x1 + (x2 - x1) * t);
            }
          }
          xs.sort((p, q) => p - q);
          for (let i = 0; i + 1 < xs.length; i += 2) {
            const seg = [[xs[i] + 3, c - xs[i] - 3], [xs[i + 1] - 3, c - xs[i + 1] + 3]];
            if (Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) < 6) continue;
            list.push({ pts: flip ? [seg[1], seg[0]] : seg, w: S.markWidth * 0.55, color, gap: 0.015, speed: S.lineSpeed * 2.2, minDur: 0.02 });
            flip = !flip;
          }
        }
        return list;
      }
      case "pt": {
        // 속이 찬 점 — 바깥에서 가운데로 감아 들어간다(큰 점도 속이 비지 않게 바퀴 수를 늘린다)
        const pts = [];
        const R0 = a.r || 5.5;
        const turns = Math.max(1.2, R0 / 3.6);
        const n = Math.round(14 * turns / 1.2);
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * Math.PI * 2 * turns;
          const r = R0 - (i / n) * Math.max(2.5, R0 - 1);
          pts.push([a.x + Math.cos(t) * r, a.y + Math.sin(t) * r]);
        }
        if (a.id) refs[a.id] = [{ box: { x: a.x - Math.max(6, R0), y: a.y - Math.max(6, R0), w: Math.max(12, R0 * 2), h: Math.max(12, R0 * 2) } }];
        return [{ pts, w: 5, color: colorFor({ ...a, color: a.color || "pink" }, S.mark), gap: 0.08, speed: 260 }];
      }
      case "strike": {
        // 지우기 표시 — 글자 상자를 왼쪽 아래에서 오른쪽 위로 긋는 빗금
        const box = resolveTarget(a.target);
        const p1 = [box.x - 4 + jit(3), box.y + box.h * 0.92 + jit(3)];
        const p2 = [box.x + box.w + 4 + jit(3), box.y + box.h * 0.12 + jit(3)];
        return [{ pts: wobblyLine([p1, p2], 1.0), w: S.markWidth, color: colorFor(a, S.ink), gap: 0.06, speed: S.lineSpeed * 1.4 }];
      }
      case "loop": {
        // 판서 id 통째로, 또는 R(id, a, b) 로 글자 범위를
        const targets = circleRanges(a);
        // 같은 줄의 두 수를 한 고리로 감싸면 그 사이의 쉼표도 같이 둘러싼다.
        const across = new Map();
        for (const { ref, from, to } of targets) {
          const [first, last] = across.get(ref) ?? [from, to];
          across.set(ref, [Math.min(from, first), Math.max(to, last)]);
        }
        const selected = new Set([...across].flatMap(([ref, [from, to]]) => targetGlyphs(ref).slice(from, to + 1)));
        if (!selected.size) return [];
        const box = union([...selected].map((glyph) => glyph.box));
        const pad = a.pad || 14;
        return loopStroke(box, pad).map((pts) => ({ pts, w: S.markWidth, color: colorFor(a, S.mark), gap: 0.1,
          speed: S.lineSpeed * 1.3, loop: { selected, pad } }));
      }
      case "table": {
        // 증감표 틀: 가로줄(위·사이·아래) + 머리 칸 뒤 세로줄. 칸 자리는 refs 에 남긴다
        const { x, y, head, col, row, cols, rows } = a;
        const w = head + col * cols;
        const h = row * rows;
        tables[a.id] = a;
        refs[a.id] = [{ box: { x, y, w, h } }];
        refKind[a.id] = "shape";
        const list = [];
        for (let r = 0; r <= rows; r++)
          list.push({ pts: wobblyLine([[x - 4, y + r * row + jit(2)], [x + w + 4, y + r * row + jit(2)]], 1.0), w: S.inkWidth * 0.8, color: colorFor(a, S.ink), gap: 0.08, speed: S.lineSpeed * 1.4 });
        list.push({ pts: wobblyLine([[x + head, y - 4], [x + head + jit(2), y + h + 4]], 1.0), w: S.inkWidth * 0.8, color: colorFor(a, S.ink), gap: 0.08, speed: S.lineSpeed * 1.4 });
        if (a.grid)
          for (let c = 1; c < cols; c++)
            list.push({ pts: wobblyLine([[x + head + c * col, y - 4], [x + head + c * col + jit(2), y + h + 4]], 1.0), w: S.inkWidth * 0.6, color: colorFor(a, S.ink), gap: 0.06, speed: S.lineSpeed * 1.6 });
        return list;
      }
      case "cell": {
        const T = tables[a.table];
        const cx = T.x + (a.c === 0 ? T.head / 2 : T.head + (a.c - 0.5) * T.col);
        const cy = T.y + (a.r + 0.5) * T.row + (a.size || 44) * 0.36;
        return writeCentered({ ...a, x: cx, y: cy, size: a.size || 44 });
      }
      case "axes": {
        axes[a.id] = a;
        const X = (v) => a.ox + v * a.sx;
        const Y = (v) => a.oy - v * a.sy;
        const c = colorFor(a, S.ink);
        const arrow = (x, y, dx, dy) => [[x - dx * 16 - dy * 9, y - dy * 16 + dx * 9], [x, y], [x - dx * 16 + dy * 9, y - dy * 16 - dx * 9]];
        const list = [
          { pts: wobblyLine([[X(a.xmin), a.oy], [X(a.xmax), a.oy + jit(2)]], 1.2), w: S.inkWidth * 0.85, color: c, gap: 0.1, speed: S.lineSpeed * 1.5 },
          { pts: arrow(X(a.xmax), a.oy, 1, 0), w: S.inkWidth * 0.85, color: c, gap: 0.06, speed: S.lineSpeed },
          { pts: wobblyLine([[a.ox, Y(a.ymin)], [a.ox + jit(2), Y(a.ymax)]], 1.2), w: S.inkWidth * 0.85, color: c, gap: 0.1, speed: S.lineSpeed * 1.5 },
          { pts: arrow(a.ox, Y(a.ymax), 0, -1), w: S.inkWidth * 0.85, color: c, gap: 0.06, speed: S.lineSpeed },
        ];
        const lab = (text, x, y) => actionStrokes({ type: "write", id: `${a.id}-${text}`, text, x, y, size: 40, color: a.color });
        return [...list, ...lab(a.xl || "x", X(a.xmax) - 6, a.oy + 46), ...lab(a.yl || "y", a.ox + 16, Y(a.ymax) + 14), ...(a.o === false ? [] : lab("O", a.ox - 40 + (a.o?.[0] || 0), a.oy + 42 + (a.o?.[1] || 0)))];
      }
      case "plot": {
        const A = axes[a.axes];
        const f = new Function("x", `return ${a.fn};`);
        const pts = [];
        const n = 120;
        for (let i = 0; i <= n; i++) {
          const v = a.from + ((a.to - a.from) * i) / n;
          pts.push([A.ox + v * A.sx + jit(0.6), A.oy - f(v) * A.sy + jit(0.6)]);
        }
        if (a.dash) return actionStrokes({ type: "line", pts, dash: true, color: a.color, lw: a.lw });
        return [{ pts, w: S.inkWidth * (a.lw || 1), color: colorFor(a, S.ink), gap: 0.12, speed: S.lineSpeed * (a.speed || 1.0) }];
      }
      case "dot": {
        const A = axes[a.axes];
        const cx = A.ox + a.x * A.sx;
        const cy = A.oy - a.y * A.sy;
        const pts = [];
        for (let i = 0; i <= 14; i++) {
          const t = (i / 14) * Math.PI * 2.4;
          const r = 5.5 - (i / 14) * 2.5;
          pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
        }
        return [{ pts, w: 5, color: colorFor(a, S.mark), gap: 0.08, speed: 260 }];
      }
      case "dash": {
        const A = axes[a.axes];
        const [x1, y1] = [A.ox + a.from[0] * A.sx, A.oy - a.from[1] * A.sy];
        const [x2, y2] = [A.ox + a.to[0] * A.sx, A.oy - a.to[1] * A.sy];
        const len = Math.hypot(x2 - x1, y2 - y1);
        const k = Math.max(2, Math.round(len / 22));
        const list = [];
        for (let i = 0; i < k; i++) {
          const t0 = i / k;
          const t1 = (i + 0.55) / k;
          list.push({ pts: [[x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0], [x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1]], w: S.markWidth * 0.8, color: colorFor(a, S.mark), gap: 0.02, speed: S.lineSpeed * 1.6, minDur: 0.025 });
        }
        return list;
      }
      case "label": {
        const A = axes[a.axes];
        const x = A.ox + a.x * A.sx + (a.dx || 0);
        const y = A.oy - a.y * A.sy + (a.dy || 0);
        return writeCentered({ ...a, type: "write", x, y, size: a.size || 38 });
      }
      default:
        throw new Error(`모르는 동작: ${a.type}`);
    }
  }

  // ── 시간표 ────────────────────────────────────────────────
  function smoothPath(pts) {
    if (pts.length < 3) return `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L")}`;
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }

  const strokes = []; // {el, len, t0, t1}
  const ANSWER_HOLD = 1.2;
  const CAMERA_MIN_DURATION = 0.65;
  const CAMERA_SETTLE = 0.15;
  function rememberRingTargets(p, writes) {
    const ranges = circleRanges(p.a.type === "loop" ? p.a : p.a.target);
    if (!ranges.length) return;
    const spans = new Map();
    for (const { ref, from, to } of ranges) {
      const entry = writes.get(ref);
      if (!entry || entry.glyphs !== refs[ref]) return;
      const start = Math.max(0, from);
      const end = Math.min(entry.glyphs.length, to + 1);
      if (start >= end) continue;
      const span = spans.get(entry);
      spans.set(entry, span ? [Math.min(span[0], start), Math.max(span[1], end)] : [start, end]);
    }
    if (spans.size) p.ringTargets = spans;
  }

  function planRingSpacing(plan) {
    for (const { ringTargets } of plan) {
      if (!ringTargets) continue;
      for (const [entry, [start, end]] of ringTargets) {
        entry.fractionGaps.add(start);
        entry.fractionGaps.add(end);
        if (start > 0) entry.gaps.add(start);
        else if (entry.previousWrite && !ringTargets.has(entry.previousWrite)) entry.beforeRing = true;
        if (end < entry.glyphs.length) entry.gaps.add(end);
        else for (const next of entry.followingWrites) {
          if (!ringTargets.has(next)) next.beforeRing = true;
        }
      }
    }
  }

  function plannedStrokes(plan, action = plan.a) {
    if (!plan.readingParts) return actionStrokes(action);
    return plan.readingParts.flatMap(({ a, marker }) => actionStrokes(a)
      .map((stroke) => ({ ...stroke, marker, id: typeof a.target === "string" ? a.target : "" })));
  }

  function replacementGeometry(plan, scales) {
    groupSeq = 0;
    autoId = 0;
    for (const state of [refs, refKind, tables, axes, overKind]) {
      for (const key of Object.keys(state)) delete state[key];
    }
    writeLog.length = 0;
    writeLocations.length = 0;
    continuedWrites.clear();
    for (const p of plan) {
      if (p.a.type === "camera") continue;
      activeScreen = p.screen;
      seed = p.seed;
      const scale = scales.get(p.screen) ?? 1;
      const a = p.ringTargets && p.a.type === "circle" ? { ...p.a, _fitRing: scale > 0 } : p.a;
      const size = a.size ?? 38;
      const list = plannedStrokes(p, scale && (p.gaps?.size || p.beforeRing) ? {
        ...a, _ringSpacing: { gaps: p.gaps, fractionGaps: p.fractionGaps, before: p.beforeRing,
          amount: size * 0.38 * scale, fractionGap: size * 0.21 * scale },
      } : a);
      if (list.length !== p.strokeCount) return new Set([p.screen]);
      list.forEach((st, i) => {
        const s = strokes[p.firstStroke + i];
        s.el.setAttribute("d", smoothPath(st.pts));
        s.el.setAttribute("stroke-width", st.w.toFixed(2));
        if (st.glyph) (st.glyph.paths ??= []).push(s.el);
        s.glyph = st.glyph;
        s.loop = st.loop;
        s.circle = st.circle;
        s.len = s.el.getTotalLength();
        s.a = st.pts[0];
        s.b = st.pts[st.pts.length - 1];
        s.el.style.strokeDasharray = `${s.len} ${s.len}`;
      });
    }
    return null;
  }

  function overlappingArea(a, b) {
    return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
      Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  }

  function crowdedScreens(original, pages) {
    const crowded = new Set();
    for (const [i, box] of writeLocations.entries()) {
      const old = original[i];
      if (!(box.w > 0 && old.w > 0)) continue;
      const start = box.screen * W + 30;
      const end = start + W - 60;
      if (box.x < Math.min(start, old.x) - 0.01 ||
          box.x + box.w > Math.max(end, old.x + old.w) + 0.01) crowded.add(box.screen);
      for (const page of pages) {
        if (overlappingArea(box, page) > overlappingArea(old, page) + 0.5) crowded.add(box.screen);
      }
      for (let j = 0; j < i; j++) {
        const other = writeLocations[j];
        if (!(other.w > 0)) continue;
        const limit = Math.max(overlappingArea(old, original[j]), 0.12 * Math.min(box.w * box.h, other.w * other.h));
        if (overlappingArea(box, other) > limit + 0.5) {
          crowded.add(box.screen);
          crowded.add(other.screen);
        }
      }
    }
    return crowded;
  }

  function placeRings(plan, pages) {
    if (!plan.some((p) => p.ringTargets)) return;
    planRingSpacing(plan);
    const original = writeLocations.slice();
    const scales = new Map();
    // 판서끼리 새로 겹치거나 칠판을 넘으면 해당 칸의 여백만 먼저 줄인다.
    for (let attempt = 0; attempt < 4; attempt++) {
      const crowded = replacementGeometry(plan, scales) ?? crowdedScreens(original, pages);
      if (!crowded.size) return;
      for (const screen of crowded) scales.set(screen, scales.has(screen) ? 0 : 0.5);
    }
    replacementGeometry(plan, new Map(plan.map(({ screen }) => [screen, 0])));
  }

  const LOOP_GAP = 1.3;
  function inkBounds(glyph) {
    const box = glyphInkBox(glyph);
    const pad = (box?.lineWidth ?? 0) / 2;
    const { x, y, w, h } = box ?? glyph.box;
    return { x: x - pad, y: y - pad, w: w + 2 * pad, h: h + 2 * pad };
  }

  function loopBounds(box, neighbors, screen, pad, width) {
    const gap = width / 2 + LOOP_GAP;
    const base = { left: box.x, right: box.x + box.w, top: box.y, bottom: box.y + box.h };
    const bounds = { left: Math.max(screen * W + gap, base.left - pad), right: Math.min((screen + 1) * W - gap, base.right + pad),
      top: Math.max(gap, base.top - pad), bottom: Math.min(H - gap, base.bottom + pad) };
    for (const { box: neighbor } of neighbors) {
      if (neighbor.x + neighbor.w < bounds.left - gap || neighbor.x > bounds.right + gap ||
          neighbor.y + neighbor.h < bounds.top - gap || neighbor.y > bounds.bottom + gap) continue;
      const edges = { left: base.left - neighbor.x - neighbor.w, right: neighbor.x - base.right,
        top: base.top - neighbor.y - neighbor.h, bottom: neighbor.y - base.bottom };
      const side = Object.keys(edges).reduce((a, b) => edges[a] >= edges[b] ? a : b);
      if (edges[side] <= 0) continue;
      const direction = side === "left" || side === "top" ? -1 : 1;
      const available = Math.max(gap, edges[side] - gap);
      if (Math.abs(bounds[side] - base[side]) > available) bounds[side] = base[side] + direction * available;
    }
    return { bounds, gap: Math.min(base.left - bounds.left, bounds.right - base.right, base.top - bounds.top, bounds.bottom - base.bottom) };
  }

  function fitLoops() {
    const loops = strokes.filter((stroke) => stroke.loop);
    if (!loops.length) return;
    const byScreen = ringInkByScreen(loops);
    for (const stroke of loops) {
      const { selected, pad } = stroke.loop;
      const target = [...selected].filter((g) => !g.strokes || g.paths?.length).map(inkBounds);
      if (!target.length) continue;
      const box = union(target);
      const neighbors = [...(byScreen.get(stroke.screen)?.values() ?? [])].filter(({ glyph }) => !selected.has(glyph));
      const width = Number(stroke.el.getAttribute("stroke-width"));
      const { bounds, gap } = loopBounds(box, neighbors, stroke.screen, Math.max(pad, width / 2 + LOOP_GAP), width);
      const radius = Math.max(0, Math.min(24, gap * 1.6, (bounds.right - bounds.left) / 2, (bounds.bottom - bounds.top) / 2));
      const pts = fittedLoop(bounds, radius);
      replaceRingPath(stroke, pts);
      Object.assign(stroke.loop, { neighbors, bounds, box, pts, width });
    }
  }

  function distanceToSegment([x, y], [ax, ay], [bx, by]) {
    const dx = bx - ax;
    const dy = by - ay;
    const ratio = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - ratio * dx, y - ay - ratio * dy);
  }

  function commonGroups(selected) {
    const glyphs = [...selected].filter((glyph) => glyph.paths?.length);
    return (glyphs[0]?.groups ?? []).filter((group) => glyphs.every((glyph) => glyph.groups?.includes(group)));
  }

  function sampleInk(path) {
    const length = path.getTotalLength();
    const steps = Math.max(1, Math.ceil(length / 1.5));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const { x, y } = path.getPointAtLength(length * i / steps);
      return [x, y];
    });
  }

  function crossesInk(pts, width, glyph, margin) {
    return (glyph.paths ?? []).some((path) => {
      const clearance = (width + Number(path.getAttribute("stroke-width"))) / 2 + margin;
      return sampleInk(path).some((point) => {
        for (let i = 1; i < pts.length; i++) {
          if (distanceToSegment(point, pts[i - 1], pts[i]) < clearance) return true;
        }
        return false;
      });
    });
  }

  function pathBounds(path, width) {
    const { x, y, width: w, height: h } = path.getBBox();
    const pad = width / 2;
    return { x: x - pad, y: y - pad, w: w + 2 * pad, h: h + 2 * pad };
  }

  function withinBoard(box, screen) {
    return box.x >= screen * W && box.x + box.w <= (screen + 1) * W && box.y >= 0 && box.y + box.h <= H;
  }

  function nearbyInk(glyphs, box, margin) {
    return glyphs.filter(({ box: ink }) => ink.x <= box.x + box.w + margin && ink.x + ink.w >= box.x - margin &&
      ink.y <= box.y + box.h + margin && ink.y + ink.h >= box.y - margin);
  }

  function ringInkByScreen(rings) {
    const screens = new Set(rings.map(({ screen }) => screen));
    const byScreen = new Map();
    for (const { screen, glyph, id } of strokes) {
      if (!screens.has(screen) || !glyph?.paths?.length) continue;
      if (!byScreen.has(screen)) byScreen.set(screen, new Map());
      const glyphs = byScreen.get(screen);
      if (!glyphs.has(glyph)) glyphs.set(glyph, { id, glyph, box: inkBounds(glyph) });
    }
    return byScreen;
  }

  function formulaRings() {
    return strokes.filter(({ circle, loop }) => circle || loop).flatMap((stroke) => {
      const groups = commonGroups((stroke.circle ?? stroke.loop).selected);
      return groups.length ? [{ stroke, groups }] : [];
    });
  }

  function replaceRingPath(stroke, pts) {
    stroke.el.setAttribute("d", `M${pts.map((point) => point.map((n) => n.toFixed(2)).join(" ")).join(" L")}`);
    stroke.len = stroke.el.getTotalLength();
    stroke.a = pts[0];
    stroke.b = pts.at(-1);
    stroke.el.style.strokeDasharray = `${stroke.len} ${stroke.len}`;
  }

  function fitFormulaCircles() {
    const candidates = formulaRings().filter(({ stroke }) => stroke.circle);
    if (!candidates.length) return;
    const byScreen = ringInkByScreen(candidates.map(({ stroke }) => stroke));
    for (const { stroke, groups } of candidates) {
      const { selected, box, glyphWidth } = stroke.circle;
      const width = Number(stroke.el.getAttribute("stroke-width"));
      const ink = [...byScreen.get(stroke.screen).values()];
      const oval = sampleInk(stroke.el);
      const area = pathBounds(stroke.el, width);
      const crosses = (pts, bounds, markWidth) => nearbyInk(ink, bounds, 0.9).some(({ glyph }) => crossesInk(pts, markWidth, glyph, 0.9));
      if (withinBoard(area, stroke.screen) && !crosses(oval, area, width)) continue;

      const target = union([...selected].filter((glyph) => glyph.paths?.length).map(inkBounds));
      const neighbors = ink.filter(({ glyph }) => !selected.has(glyph));
      const { bounds, gap } = loopBounds(target, neighbors, stroke.screen, 10, width);
      const radius = Math.max(0, Math.min(24, gap * 1.6, (bounds.right - bounds.left) / 2, (bounds.bottom - bounds.top) / 2));
      const compact = fittedLoop(bounds, radius);
      const outer = { x: bounds.left - width / 2, y: bounds.top - width / 2,
        w: bounds.right - bounds.left + width, h: bounds.bottom - bounds.top + width };
      if (gap >= width / 2 + LOOP_GAP && withinBoard(outer, stroke.screen) && !crosses(compact, outer, width)) {
        replaceRingPath(stroke, compact);
        continue;
      }

      // 근호 지붕이나 분수선과 표적 사이에 닫힌 획이 들어갈 틈이 없으면,
      // 표적 가까이에서 글자가 닿지 않는 쪽에 같은 색으로 짧게 긋는다.
      // 짧은 획은 글자 사이를 지나지 않으므로 타원에 쓰던 가는 굵기를 물려받지 않는다.
      const x1 = box.x;
      const x2 = box.x + box.w;
      const markWidth = S.markWidth;
      const clearance = (markWidth + glyphWidth) / 2;
      const positions = [3, 6, 9].map((extra) => box.y + box.h + clearance + extra);
      if (!groups.some((group) => group.kind === "radical")) positions.push(box.y - clearance - 3);
      for (const y of positions) {
        const pts = [[x1, y], [x2, y]];
        const area = { x: x1 - markWidth / 2, y: y - markWidth / 2, w: box.w + markWidth, h: markWidth };
        if (!withinBoard(area, stroke.screen) || crosses(pts, area, markWidth)) continue;
        stroke.el.setAttribute("stroke-width", markWidth.toFixed(2));
        replaceRingPath(stroke, pts);
        stroke.circle.shortMark = y > box.y ? "below" : "above";
        break;
      }
    }
  }

  function checkFormulaRings() {
    const counts = { radical: 0, fraction: 0, brackets: 0 };
    const findings = [];
    let count = 0;
    let underlined = 0;
    let overlined = 0;
    const rings = formulaRings();
    const byScreen = ringInkByScreen(rings.filter(({ stroke }) => stroke.circle).map(({ stroke }) => stroke));
    for (const { stroke: { marker, screen, el, loop, circle }, groups } of rings) {
      count++;
      for (const kind of new Set(groups.map((group) => group.kind))) counts[kind]++;
      if (loop) continue; // 일반 고리 검사가 이미 이 획과 이웃을 검사한다.
      if (circle.shortMark === "below") underlined++;
      if (circle.shortMark === "above") overlined++;
      const width = Number(el.getAttribute("stroke-width"));
      const bounds = pathBounds(el, width);
      const where = `칸 ${screen + 1} [[${marker}]]`;
      if (!withinBoard(bounds, screen)) findings.push(`수식 강조 넘침: ${where}`);
      const pts = sampleInk(el);
      const ink = [...byScreen.get(screen).values()];
      for (const { glyph, id } of nearbyInk(ink, bounds, 0.9)) {
        if (crossesInk(pts, width, glyph, 0.9)) findings.push(`수식 강조 겹침: ${where} ${id} «${glyph.ch}»`);
      }
    }
    return { count, counts, underlined, overlined, findings };
  }

  function checkLoops() {
    const findings = [];
    let count = 0;
    for (const { marker, screen, loop } of strokes) {
      if (!loop) continue;
      count++;
      const { pts, width, bounds, box, selected, neighbors } = loop;
      const where = `칸 ${screen + 1} [[${marker}]]`;
      if (!pts || bounds.left - width / 2 < screen * W || bounds.right + width / 2 > (screen + 1) * W ||
          bounds.top - width / 2 < 0 || bounds.bottom + width / 2 > H || box.x < screen * W ||
          box.x + box.w > (screen + 1) * W || box.y < 0 || box.y + box.h > H) {
        findings.push(`고리 넘침: ${where}`);
        if (!pts) continue;
      }
      const inkOverlap = (glyph, contained = false) => {
        for (const path of glyph.paths ?? []) {
          const length = path.getTotalLength();
          const steps = Math.max(1, Math.ceil(length / 1.5));
          // 두 획 두께에 표본 간격의 절반을 더해 표본 사이에서 스치는 경우도 센다.
          const clearance = (width + Number(path.getAttribute("stroke-width"))) / 2 + 0.75;
          for (let i = 0; i <= steps; i++) {
            const { x, y } = path.getPointAtLength(length * i / steps);
            let inside = false;
            for (let j = 1; j < pts.length; j++) {
              const a = pts[j - 1];
              const b = pts[j];
              if (distanceToSegment([x, y], a, b) < clearance) return true;
              if ((a[1] > y) !== (b[1] > y) && a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) > x) inside = !inside;
            }
            if (contained && !inside) return true;
          }
        }
        return false;
      };
      for (const glyph of selected) {
        if (inkOverlap(glyph, true)) findings.push(`고리 표적 겹침: ${where} «${glyph.ch}»`);
      }
      const edge = width / 2 + 0.75;
      for (const { id, glyph, box } of neighbors) {
        if (box.x > bounds.right + edge || box.x + box.w < bounds.left - edge ||
            box.y > bounds.bottom + edge || box.y + box.h < bounds.top - edge) continue;
        if (inkOverlap(glyph)) findings.push(`고리 이웃 겹침: ${where} ${id} «${glyph.ch}» (${box.x.toFixed(1)}, ${box.y.toFixed(1)})`);
      }
    }
    return { count, findings };
  }

  function firstStrokesByMarker(group) {
    const seen = new Set();
    return group.filter((s) => {
      const key = s.at.toFixed(2);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function holdBeforeCamera() {
    for (let i = 0; i < cams.length; i++) {
      const cam = cams[i];
      const previous = cams[i - 1];
      if (cam.from.every((v, axis) => v === cam.to[axis]) || cam.index === (previous?.index ?? 0)) continue;
      const last = strokes[cam.index - 1];
      const following = strokes.slice(cam.index, cams[i + 1]?.index ?? strokes.length);
      const oldEnd = cam.t1;
      const duration = cam.t1 - cam.t0;
      const missing = last.t1 + ANSWER_HOLD - cam.t0;
      if (missing <= 1e-8) continue;

      // 화면을 조금 더 빨리 옮겨 머물 틈을 먼저 만든다. 남는 지연은 다음 판서의 쉼에서만 쓴다.
      const recover = Math.min(missing, Math.max(0, duration - CAMERA_MIN_DURATION));
      const markers = firstStrokesByMarker(following);
      const allowable = (extra) => {
        // 첫 획부터 차례로 여유를 소진한다. 이미 늦었던 표지는 더 늦추지 않는다.
        let delay = extra;
        let end = oldEnd + CAMERA_SETTLE;
        let marker = 0;
        for (const s of following) {
          delay = Math.max(0, delay - Math.max(0, s.t0 - end - s.travel));
          if (s.explicitReading && delay > 1e-8) return false;
          if (s === markers[marker]) {
            const limit = s.problemReading ? 1 : ["write", "cell", "label"].includes(s.kind) ? 1.5 : 2.5;
            // 실제 검사 경계에서 부동소수점 오차로 늦음이 생기지 않게 여유를 둔다.
            if (delay > Math.max(0, limit - (s.t0 - s.at) - 0.005)) return false;
            marker++;
          }
          end = s.t1;
        }
        const next = cams[i + 1];
        return !next || end + delay <= next.t0 + 1e-8;
      };
      let extra = missing - recover;
      if (!allowable(extra)) {
        let lo = 0;
        let hi = extra;
        for (let j = 0; j < 16; j++) {
          const mid = (lo + hi) / 2;
          if (allowable(mid)) lo = mid;
          else hi = mid;
        }
        extra = lo;
      }
      cam.t0 += recover + extra;
      cam.t1 += extra;
      let delay = extra;
      let end = oldEnd + CAMERA_SETTLE;
      for (const s of following) {
        delay = Math.max(0, delay - Math.max(0, s.t0 - end - s.travel));
        end = s.t1;
        s.t0 += delay;
        s.t1 += delay;
      }
    }
  }

  function buildTimeline(pages) {
    const plan = [];
    // 화면(screen) — 넓은 칠판을 1920 폭 칸으로 나눈 자리. 마디가 다른 칸으로 가면 화면을 옮긴다.
    // 마디 안 동작의 x 는 그 칸 기준이다(칸 번호 × 1920 을 더한다).
    let curScreen = 0;
    const shift = (a, dx) => {
      if (!dx) return a;
      const b = { ...a };
      if (b.type === "axes") b.ox += dx;
      else if (b.pts) b.pts = b.pts.map(([x, y]) => [x + dx, y]);
      else if (typeof b.cx === "number") b.cx += dx;
      else if (typeof b.x === "number" && b.type !== "dot" && b.type !== "label" && b.type !== "cell") b.x += dx;
      return b;
    };
    L.segments.forEach((seg, si) => {
      const sc = seg.screen ?? curScreen;
      if (sc !== curScreen) {
        const st = T.segments[si] ? T.segments[si].start : 0;
        plan.push({ at: st - 0.9, order: plan.length, a: { type: "camera", x: sc * 1920, y: 0, dur: 1.2 } });
        curScreen = sc;
      }
      const actions = Object.entries(seg.actions || {});
      const markerGroup = (marker) => marker.replace(/(?:-s\d+)+$/, "");
      const problemStarts = new Map();
      const readingBlocks = new Map();
      const lastReadingInBlock = new Map();
      const readings = new Map();
      const readingFor = (marker, action, index) => {
        const reading = T.emphasis?.[marker]?.[index]?.reading;
        if (action.type !== "underline" || action.until === undefined) return reading;
        const start = reading?.start ?? T.markers[marker];
        const end = reading?.end ?? T.markers[action.until];
        if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
          throw new Error(`밑줄 끝 표지 시각 오류: [[${marker}]] → [[${action.until}]]`);
        }
        return { ...reading, start, end, until: action.until };
      };
      for (const [marker, acts] of actions) {
        for (const [index, action] of acts.entries()) {
          const reading = readingFor(marker, action, index);
          if (!reading) continue;
          if (reading.until) {
            const key = `${reading.start}:${reading.end}`;
            if (!readings.has(key)) readings.set(key, { reading, parts: [] });
            readings.get(key).parts.push({ a: shift(action, sc * 1920), marker });
          }
          for (const group of new Set([markerGroup(marker), markerGroup(reading.atMarker ?? marker)])) {
            problemStarts.set(group, Math.min(problemStarts.get(group) ?? Infinity, reading.start));
            if (reading.block) readingBlocks.set(group, reading.block);
          }
          if (reading.block) lastReadingInBlock.set(reading.block, Math.max(lastReadingInBlock.get(reading.block) ?? -Infinity, reading.start));
        }
      }
      const windows = [...readings.values()].sort((a, b) => a.reading.start - b.reading.start);
      for (const { reading, parts } of windows) {
        const [{ a, marker }] = parts;
        plan.push({ at: reading.start, order: plan.length, screen: sc, marker, a, reading, readingParts: parts });
      }
      for (const [mk, acts] of actions) {
        const at = T.markers[mk];
        if (at === undefined) throw new Error(`시각 없는 표지: ${mk}`);
        acts.forEach((a, index) => {
          const emphasis = T.emphasis?.[mk]?.[index];
          const reading = emphasis?.reading;
          if (a.type === "underline" && a.until !== undefined) return;
          // 읽는 표지를 따로 붙인 -s 번호도 원래 표지와 펜을 나눠 쓴다.
          const group = markerGroup(mk);
          const problemStart = problemStarts.get(group);
          // 한 지문의 여러 조건을 이어 읽을 때 그 문제의 그림과 풀이가 중간에 펜을 빼앗지 않게 한다.
          const lastCondition = emphasis ? undefined : lastReadingInBlock.get(readingBlocks.get(group));
          const scheduled = reading?.start ?? Math.max(at + (S.lead ?? -0.15), problemStart ?? -Infinity, lastCondition ?? -Infinity);
          plan.push({ at: scheduled, order: plan.length, screen: sc, marker: mk, a: shift(a, sc * 1920), emphasis, reading });
        });
      }
    });
    // 낭독 사이에 들어갈 그림과 풀이는 같은 분필을 쓴다. 다음 마디도 같은 칸이면 한 줄로 기다린다.
    const explicitReadings = plan.filter(({ readingParts }) => readingParts).sort((a, b) => a.at - b.at);
    for (const p of plan) {
      if (p.reading || p.a.type === "camera") continue;
      for (const { screen, reading } of explicitReadings) {
        if (screen === p.screen && p.at >= reading.start && p.at < reading.end) p.at = reading.end;
      }
    }
    plan.sort((p, q) => p.at - q.at || Number(Boolean(q.reading)) - Number(Boolean(p.reading)) || p.order - q.order);
    // 같은 시각의 강조는 다음 표지까지의 틈을 나눠 쓴다. 같은 표지에 이어 쓸 판서가 있으면 기존 획 시간을 넘기지 않는다.
    for (let i = plan.length - 1; i >= 0; i--) {
      const p = plan[i];
      const next = plan[i + 1];
      const simultaneous = next?.at === p.at;
      // 다음 획으로 옮겨 가는 최대 시간을 남겨 두어 판서 시작이 밀리지 않게 한다.
      p.deadline = simultaneous ? next.deadline : next ? next.at - (next.a.type === "camera" ? 0 : 0.35) : T.duration;
      p.slots = 1 + (simultaneous && next.emphasis ? next.slots : 0);
      p.followedByWriting = simultaneous && (!next.emphasis || next.followedByWriting);
      p.problemSlots = 1 + (simultaneous && next.reading ? next.problemSlots : 0);
      p.problemDeadline = !next ? T.duration : next.a.type === "camera" || (next.reading && !simultaneous) ? next.at : next.problemDeadline;
    }
    let penFree = 0;
    let lastPt = null;
    const writes = new Map();
    for (const p of plan) {
      if (p.a.type === "camera") {
        // 화면 옮기기 — 긋던 획이 끝난 뒤 출발, 다 옮긴 뒤 다음 획
        const t0 = Math.max(p.at, penFree);
        const from = cams.length ? cams[cams.length - 1].to : [0, 0];
        const to = [p.a.x ?? from[0], p.a.y ?? from[1]];
        const t1 = t0 + (p.a.dur ?? 1.3);
        cams.push({ t0, t1, from, to, index: strokes.length });
        penFree = t1 + CAMERA_SETTLE;
        continue;
      }
      activeScreen = p.screen;
      p.seed = seed;
      p.firstStroke = strokes.length;
      const list = plannedStrokes(p);
      p.strokeCount = list.length;
      if ((p.a.type === "write" || p.a.type === "label") && p.a.id) {
        p.glyphs = refs[p.a.id];
        p.gaps = new Set();
        p.fractionGaps = new Set();
        p.followingWrites = [];
        const previous = writes.get(p.a.after);
        if (previous?.screen === p.screen && Math.abs(previous.a.y - p.a.y) <= p.a.size / 2) {
          p.previousWrite = previous;
          previous.followingWrites.push(p);
        }
        writes.set(p.a.id, p);
      }
      if (p.a.type === "circle" || p.a.type === "loop") rememberRingTargets(p, writes);
      let t = Math.max(p.at, penFree);
      // 말보다 뒤처지면 그만큼 빨리 쓴다(최대 2.2배) — 말한 것을 한참 뒤에 쓰지 않게
      const lag = t - p.at;
      const hurry = lag > 0.4 ? Math.min(2.2, 1 + (lag - 0.4) / 1.5) : 1;
      const measures = list.map((st) => {
        const path = document.createElementNS(SVGNS, "path");
        path.setAttribute("d", smoothPath(st.pts));
        path.setAttribute("stroke", st.color);
        path.setAttribute("stroke-width", st.w.toFixed(2));
        path.setAttribute("fill", "none");
        path.setAttribute("stroke-linecap", "round");
        path.setAttribute("stroke-linejoin", "round");
        if (S.inkFilter && (S.board || !st.onPage)) path.setAttribute("filter", "url(#chalk)");
        ink.appendChild(path);
        if (st.glyph) (st.glyph.paths ??= []).push(path);
        const len = path.getTotalLength();
        // 펜을 옮기는 시간: 거리에 비례
        let travel = 0;
        if (lastPt) {
          const d = Math.hypot(st.pts[0][0] - lastPt[0], st.pts[0][1] - lastPt[1]);
          travel = Math.max(st.gap, Math.min(0.35, d / 2600)) / hurry;
        }
        const dur = Math.max(st.minDur ?? 0.06, len / (st.speed * hurry));
        lastPt = st.pts[st.pts.length - 1];
        return { st, path, len, travel, dur };
      });
      let markScale = 1;
      let lengthScale;
      if (p.readingParts && measures.length) {
        t = Math.max(penFree, p.at - measures[0].travel);
        const movement = measures.reduce((sum, s) => sum + s.travel, 0);
        const length = measures.reduce((sum, s) => sum + s.len, 0);
        // 같은 낭독의 줄은 분필 이동을 뺀 시간을 실제 획 길이대로 나누어 긋는다.
        lengthScale = Math.max(0, p.reading.end - t - movement) / (length || 1);
      } else if (p.reading && measures.length) {
        // 읽기 시작 전에 펜을 옮길 수 있으면 옮기고, 마지막 획은 읽기가 끝날 때 맞춘다.
        t = Math.max(penFree, p.at - measures[0].travel);
        const movement = measures.reduce((sum, s) => sum + s.travel, 0);
        const natural = measures.reduce((sum, s) => sum + s.dur, 0);
        const budget = (Math.min(p.reading.end, p.problemDeadline) - t) / p.problemSlots - movement;
        markScale = Math.max(0.001, budget / natural);
      } else if (p.emphasis && measures.length) {
        const movement = measures.reduce((sum, s) => sum + s.travel, 0);
        const natural = measures.reduce((sum, s) => sum + s.dur, 0);
        const reading = Math.max(0.5, Math.min(p.emphasis.problem ? Infinity : 2.5, p.emphasis.duration));
        const available = Math.max(0, (p.deadline - t) / p.slots - movement);
        // 짧은 틈에서는 획을 압축한다. 이미 앞 동작이 밀린 경우에도 획의 순서는 지킨다.
        const budget = Math.min(reading, available, p.followedByWriting ? natural : Infinity);
        markScale = Math.max(0.001, budget / natural);
      }
      for (const { st, path, len, travel, dur } of measures) {
        t += travel;
        const draw = lengthScale === undefined ? dur * markScale : Math.max(1e-6, len * lengthScale);
        path.style.strokeDasharray = `${len} ${len}`;
        path.style.strokeDashoffset = `${len}`;
        strokes.push({ el: path, len, t0: t, t1: t + draw, travel, a: st.pts[0], b: st.pts[st.pts.length - 1], color: st.color, kind: p.a.type, at: p.at,
          id: st.id ?? (p.a.id || (typeof p.a.target === "string" ? p.a.target : "")), glyph: st.glyph, loop: st.loop, circle: st.circle, screen: p.screen,
          marker: st.marker ?? p.marker, problemReading: Boolean(p.reading), explicitReading: Boolean(p.readingParts) });
        t += draw;
      }
      penFree = t;
    }
    // 위에서 정한 획마다의 시작·종료 시각과 화면 이동은 그대로 두고 자리만 다시 그린다.
    placeRings(plan, pages.map((page) => ({ ...page, h: page.bottom - page.y })));
    fitLoops();
    fitFormulaCircles();
    holdBeforeCamera();
  }

  // ── 그리기 ────────────────────────────────────────────────
  const ease = (u) => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u) * 0.35 + u * 0.65);
  const REST = { dx: 70, dy: 110 };
  const REST_AFTER = 1;
  const REST_GLIDE = 0.4;
  const PEN_LIFT = 6;
  const PEN_CLEARANCE = 5;

  function boxesTouch(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function parkPen(pages) {
    if (!penEl || S.pen === "none") return;
    const pen = penEl.getBBox();
    if (!(pen.width > 0 && pen.height > 0)) return;
    const printed = pages.map((p) => ({ ...p, h: p.bottom - p.y }));
    const drawn = [];
    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      const b = s.el.getBBox();
      const margin = Number(s.el.getAttribute("stroke-width")) / 2 + PEN_CLEARANCE;
      drawn.push({ x: b.x - margin, y: b.y - margin, w: b.width + 2 * margin, h: b.height + 2 * margin });
      if ((strokes[i + 1]?.t0 ?? Infinity) - s.t1 < REST_AFTER) continue;
      const [x, y] = s.b;
      const [viewX, viewY] = camAt(s.t1);
      const minX = viewX + 32 - pen.x;
      const maxX = viewX + W - 32 - pen.x - pen.width;
      const minY = viewY + 32 - pen.y + PEN_LIFT;
      const maxY = viewY + H - 45 - pen.y + PEN_LIFT - pen.height;
      const preferred = { x: x + REST.dx * 0.6, y: y + REST.dy * 0.6 };
      for (let r = 0; r <= 160 && !s.rest; r += 16) {
        for (let angle = 0; angle < 8 && !s.rest; angle++) {
          const dx = Math.cos(angle * Math.PI / 4) * r;
          const dy = Math.sin(angle * Math.PI / 4) * r;
          const px = Math.min(maxX, Math.max(minX, preferred.x + dx));
          const py = Math.min(maxY, Math.max(minY, preferred.y + dy));
          const box = { x: px + pen.x, y: py + pen.y - PEN_LIFT, w: pen.width, h: pen.height };
          if (!drawn.some((inkBox) => boxesTouch(inkBox, box)) && !printed.some((page) => boxesTouch(page, box))) s.rest = { x: px, y: py };
        }
      }
      // 가까운 빈자리가 없으면 아래로 내려가며 사라진다.
      s.rest ??= { x: preferred.x, y: preferred.y, opacity: 0 };
    }
  }

  function penAt(t) {
    if (!strokes.length || t < strokes[0].t0 - 0.6) return null;
    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      if (t >= s.t0 && t <= s.t1) {
        const p = s.el.getPointAtLength(s.len * ease((t - s.t0) / (s.t1 - s.t0)));
        return { x: p.x, y: p.y, down: true };
      }
      if (t < s.t0) {
        const prev = strokes[i - 1];
        const from = prev ? { x: prev.b[0], y: prev.b[1] } : { x: s.a[0] + REST.dx, y: s.a[1] + REST.dy };
        const gap = s.t0 - (prev ? prev.t1 : s.t0 - 0.6);
        const to = { x: s.a[0], y: s.a[1] };
        if (gap >= REST_AFTER && prev?.rest) {
          // 쉬는 동안 손을 살짝 내려놓았다가 다음 자리로
          const rest = prev.rest;
          const since = t - prev.t1;
          const until = s.t0 - t;
          if (since < REST_GLIDE) return mix(from, rest, ease(since / REST_GLIDE));
          if (until < REST_GLIDE) return mix(rest, to, ease(1 - until / REST_GLIDE));
          return { ...rest, down: false };
        }
        const u = gap > 0 ? 1 - (s.t0 - t) / gap : 1;
        return mix(from, to, ease(u));
      }
    }
    const last = strokes[strokes.length - 1];
    const since = t - last.t1;
    const from = { x: last.b[0], y: last.b[1] };
    return mix(from, last.rest ?? from, ease(since / REST_GLIDE));
  }
  function mix(a, b, u) {
    const alpha = a.opacity ?? 1;
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, down: false, opacity: alpha + ((b.opacity ?? 1) - alpha) * u };
  }

  function camAt(t) {
    let pos = [0, 0];
    for (const c of cams) {
      if (t >= c.t1) pos = c.to;
      else if (t > c.t0) {
        const u = (t - c.t0) / (c.t1 - c.t0);
        const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        pos = [c.from[0] + (c.to[0] - c.from[0]) * e, c.from[1] + (c.to[1] - c.from[1]) * e];
        break;
      } else break;
    }
    return pos;
  }

  function render(t) {
    if (world && cams.length) {
      const [cx, cy] = camAt(t);
      world.style.transform = `translate(${(-cx).toFixed(1)}px, ${(-cy).toFixed(1)}px)`;
    }
    for (const s of strokes) {
      const u = (t - s.t0) / (s.t1 - s.t0);
      const off = u <= 0 ? s.len : u >= 1 ? 0 : s.len * (1 - ease(u));
      s.el.style.strokeDashoffset = off;
      s.el.style.visibility = u <= 0 ? "hidden" : "visible";
    }
    const p = penAt(t);
    if (penEl && S.palette) {
      // 손에 든 분필 색 = 지금 긋는(또는 곧 그을) 선의 색
      // 긋는 동안 · 쉬는 동안은 방금 그은 색, 다음 획 0.25초 전에 그 색 분필로 바꿔 든다
      const i = strokes.findIndex((s) => t <= s.t1);
      let cur;
      if (i < 0) cur = strokes[strokes.length - 1];
      else if (t >= strokes[i].t0 || i === 0 || strokes[i].t0 - t < 0.25) cur = strokes[i];
      else cur = strokes[i - 1];
      if (cur) penEl.style.color = cur.color;
    } else if (penEl) penEl.style.color = S.ink;
    if (penEl) {
      if (!p || S.pen === "none") penEl.style.opacity = 0;
      else {
        penEl.style.opacity = p.opacity ?? 1;
        const lift = p.down ? 0 : PEN_LIFT;
        penEl.setAttribute("transform", `translate(${p.x.toFixed(1)} ${(p.y - lift).toFixed(1)})`);
      }
    }
    if (caption && S.captions) {
      const seg = T.segments.find((s) => t >= s.start - 0.1 && t <= s.end + 0.4);
      caption.textContent = seg ? seg.text : "";
      caption.style.opacity = seg ? 1 : 0;
    }
  }

  // ── 시작 ──────────────────────────────────────────────────
  window.__ready = (async () => {
    buildPage();
    await document.fonts.ready;
    const pages = [...document.querySelectorAll(".page")].map((el) => {
      const blks = [...el.querySelectorAll(".blk")];
      const r = stageRect(el);
      const h1 = el.querySelector("h1");
      const last = blks.length ? stageRect(blks[blks.length - 1]) : h1 ? stageRect(h1) : { y: r.y, h: 0 };
      return { id: el.id, x: r.x, y: r.y, w: r.w, bottom: last.y + last.h, h1: h1 ? stageRect(h1).h : 0 };
    });
    buildTimeline(pages);
    parkPen(pages);
    render(0);
    window.__duration = Math.max(T.duration, strokes.length ? strokes[strokes.length - 1].t1 : 0) + 1.2;
    window.__seek = (t) => render(t);
    window.__cams = cams.map((c) => ({ t0: c.t0, t1: c.t1, from: c.from[0], to: c.to[0] }));
    window.__strokes = strokes.map((s) => ({ t0: s.t0, t1: s.t1, len: s.len, kind: s.kind, at: s.at, x: s.a ? s.a[0] : 0, id: s.id, marker: s.marker }));
    window.__writes = writeLog;
    window.__checkLoops = checkLoops;
    window.__checkFormulaRings = checkFormulaRings;
    window.__boxes = Object.entries(refs).map(([id, g]) => {
      const b = union(g.map((x) => x.box));
      return { id, x: b.x, y: b.y, w: b.w, h: b.h, kind: refKind[id] || "write" };
    });
    window.__pages = pages;
  })().catch((e) => {
    document.body.insertAdjacentHTML("beforeend", `<pre class="err">${e.stack || e}</pre>`);
    throw e;
  });

  if (!window.__CAPTURE) {
    const audio = document.getElementById("audio");
    const btn = document.getElementById("play");
    const bar = document.getElementById("bar");
    // 음성 파일이 없으면(예상 시각 판) 재생기 자체 시계로 돈다
    const silent = !audio.getAttribute("src");
    let clockT = 0;
    let running = false;
    let last = 0;
    const dur = () => window.__duration || T.duration;
    const now = () => (silent ? clockT : audio.currentTime);
    btn.addEventListener("click", () => {
      if (silent) {
        if (clockT >= dur()) clockT = 0;
        running = !running;
        btn.textContent = running ? "멈춤" : "재생";
      } else audio.paused ? audio.play() : audio.pause();
    });
    audio.addEventListener("play", () => (btn.textContent = "멈춤"));
    audio.addEventListener("pause", () => (btn.textContent = "재생"));
    bar.addEventListener("input", () => {
      const t = (bar.value / 1000) * dur();
      if (silent) clockT = t;
      else audio.currentTime = t;
    });
    const loop = (ts) => {
      if (silent && running) {
        clockT += Math.min(0.1, (ts - last) / 1000);
        if (clockT >= dur()) {
          clockT = dur();
          running = false;
          btn.textContent = "재생";
        }
      }
      last = ts;
      if (window.__seek) {
        render(now());
        bar.value = Math.round((now() / dur()) * 1000);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();

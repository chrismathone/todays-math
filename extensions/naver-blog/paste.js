/* global chrome */
/**
 * 네이버 블로그 글쓰기 창(스마트에디터 ONE) 안에서 제목 · 본문을 붙여넣는다. 🔴 발행은 누르지 않는다.
 *
 * 글쓰기 창은 틀(주소창의 페이지) 안에 편집기 프레임(mainFrame)을 품기도, 바로 편집기이기도 하다 —
 * 모든 프레임에 들어가 편집기가 있는 곳에서만 일한다.
 * 붙여넣기는 차례로 해 보고, 붙었는지 편집기 내용으로 확인한다:
 *   ① 붙여넣기 이벤트에 글을 실어 보낸다 → ② 브라우저의 실제 붙여넣기(클립보드 — 오늘 수학이 이미 넣어 두었다)
 *   → ③ 안 되면 «본문 자리를 누르고 붙여넣으세요» 안내만 띄운다(복사는 되어 있다).
 * 작성 중이던 글 알림 같은 창이 떠 있으면 원장님이 답할 때까지 기다린다(대신 누르지 않는다).
 */
(async () => {
  if (window.__todaysMathNaverPaste) return;
  window.__todaysMathNaverPaste = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };

  // ── 편집기가 이 프레임에 있는가(최대 60초) ──
  const BODY_SEL = ".se-component.se-text:not(.se-documentTitle) .se-text-paragraph";
  let found = false;
  for (let i = 0; i < 120; i++) {
    if ($(".se-documentTitle") && $(".se-component.se-text:not(.se-documentTitle)")) {
      found = true;
      break;
    }
    await sleep(500);
  }
  if (!found) return;

  const payload = await chrome.runtime.sendMessage({ kind: "naver-blog-payload" });
  if (!payload || !payload.html) return;

  // ── 안내 띠 ──
  let banner = null;
  const say = (text, tone = "info", hideAfterMs = 0) => {
    if (!banner) {
      banner = document.createElement("div");
      banner.setAttribute("role", "status");
      banner.style.cssText =
        "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;" +
        "padding:10px 16px;border-radius:8px;font:14px/1.5 sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.18);" +
        "max-width:560px;";
      document.body.appendChild(banner);
    }
    banner.textContent = `오늘 수학 · ${text}`;
    banner.style.background = tone === "warn" ? "#fff4e5" : "#eef6ff";
    banner.style.color = tone === "warn" ? "#8a4b00" : "#123a66";
    banner.style.border = `1px solid ${tone === "warn" ? "#f3c27a" : "#b5d3f5"}`;
    if (hideAfterMs) {
      const mine = banner;
      setTimeout(() => {
        mine.remove();
        if (banner === mine) banner = null;
      }, hideAfterMs);
    }
  };

  // ── 편집기가 자리 잡을 때까지 기다린다(1.0.4) — 막 생긴 편집기에 붙이면, 편집기가 초기화하며
  //    붙인 것을 지운다(원장님 2026-12-14 «미리 탭부터 이동해 붙여넣기하는듯»). 2초 넘게 지나고,
  //    편집기 내용이 1.5초 동안 그대로일 때 붙인다(최대 15초).
  say("편집기가 준비되면 붙여넣습니다…");
  {
    const quiet = () =>
      `${$$(".se-component").length}|${(document.querySelector(".se-content")?.textContent || "").length}|${$$(".se-popup-dim, .se-popup").some(visible)}`;
    const started = Date.now();
    let last = quiet();
    let stableSince = Date.now();
    while (Date.now() - started < 15000) {
      await sleep(250);
      const now = quiet();
      if (now !== last) {
        last = now;
        stableSince = Date.now();
      }
      if (Date.now() - started >= 2000 && Date.now() - stableSince >= 1500) break;
    }
  }

  // ── 떠 있는 알림 창(작성 중이던 글 등)은 원장님이 답할 때까지 기다린다(최대 5분) ──
  const blocking = () => $$(".se-popup-dim, .se-popup").some(visible);
  if (blocking()) {
    say("열려 있는 알림 창에 답하시면 제목과 본문을 붙여넣습니다.");
    for (let i = 0; i < 600 && blocking(); i++) await sleep(500);
    if (blocking()) {
      say("알림 창이 닫히지 않아 붙여넣지 않았습니다. 복사는 되어 있으니 본문을 누르고 붙여넣으세요.", "warn");
      return;
    }
  }
  // 도움말 판은 닫아도 잃는 것이 없다
  const help = $(".se-help-panel-close-button");
  if (visible(help)) help.click();

  // ── 자리 잡기 · 붙여넣기 ──
  const focusAt = (el) => {
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    const at = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: r.left + Math.min(r.width - 2, 8),
      clientY: r.top + r.height / 2,
      button: 0,
    };
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
      const E = type.startsWith("pointer") ? PointerEvent : MouseEvent;
      el.dispatchEvent(new E(type, at));
    }
    const editable = el.closest("[contenteditable='true']");
    if (editable && document.activeElement !== editable) editable.focus();
    const sel = window.getSelection();
    if (sel) {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };

  const syntheticPaste = (data) => {
    const dt = new DataTransfer();
    for (const [type, value] of Object.entries(data)) if (value) dt.setData(type, value);
    const target = document.activeElement || document.body;
    target.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }),
    );
  };

  /** 맨 위 창 기준 좌표 — 편집기가 프레임(mainFrame) 안이면 프레임 자리를 더한다 */
  const topPoint = (el) => {
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    let x = r.left + Math.min(r.width - 2, 8);
    let y = r.top + r.height / 2;
    let w = window;
    while (w !== w.top) {
      let fe = null;
      try {
        fe = w.frameElement;
      } catch {
        break;
      }
      if (!fe) break;
      const fr = fe.getBoundingClientRect();
      x += fr.left + fe.clientLeft;
      y += fr.top + fe.clientTop;
      w = w.parent;
    }
    return { x, y };
  };
  /**
   * 브라우저가 «사람의 동작»으로 받는 클릭 · 붙여넣기 · 글 넣기(1.0.5) — 스크립트가 만든 이벤트는
   * 네이버 편집기가 받지 않는다(2026-12-14 «본문을 자동으로 붙이지 못했습니다»). 확장 뒤쪽이 이 탭에
   * 잠깐 붙어(디버거) 보내고 바로 뗀다. 붙여넣기는 오늘 수학이 넣어 둔 클립보드를 그대로 쓴다.
   */
  const trusted = (action, el, text) =>
    chrome.runtime
      .sendMessage({ kind: "naver-blog-trusted", action, ...topPoint(el), text })
      .catch(() => ({ ok: false }));

  /** 붙였는지는 편집기가 바뀌었는가로 본다 — 편집기가 처리할 틈을 준다 */
  const waitChange = async (read, before, ms = 3000) => {
    for (let t = 0; t < ms; t += 250) {
      await sleep(250);
      if (read() !== before) return true;
    }
    return false;
  };

  // 빈 칸에도 폭 없는 공백(\u200B)이 들어 있다 — 그것을 제목으로 읽으면 «이미 있음»으로 건너뛴다(1.0.6)
  //    회색 안내 글(«제목» 자리 표시)도 제목이 아니다 — 글 칸(paragraph)을 먼저 보고, 자리 표시는 빼고 읽는다
  const titleEl = () =>
    $(".se-documentTitle .se-text-paragraph") || $(".se-documentTitle .se-title-text");
  const titleText = () => {
    const el = titleEl();
    if (!el) return "";
    const copy = el.cloneNode(true);
    for (const ph of copy.querySelectorAll(".se-placeholder, [class*='placeholder']")) ph.remove();
    return (copy.textContent || "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  };
  const bodyState = () => {
    const comps = $$(".se-component:not(.se-documentTitle)");
    const imgs = $$(".se-component.se-image, .se-component:not(.se-documentTitle) img").length;
    const text = comps.map((c) => c.textContent || "").join("").length;
    return `${comps.length}|${imgs}|${text}`;
  };

  // 제목 — 비어 있을 때만
  let titleOk = !payload.title || titleText().length > 0;
  if (!titleOk) {
    const el = titleEl();
    if (el) {
      focusAt(el);
      const before = titleText();
      syntheticPaste({ "text/plain": payload.title });
      titleOk = await waitChange(titleText, before, 750);
      if (!titleOk) {
        document.execCommand("insertText", false, payload.title);
        titleOk = await waitChange(titleText, before, 750);
      }
      if (!titleOk) {
        await trusted("insert", el, payload.title);
        titleOk = await waitChange(titleText, before, 2000);
      }
    }
  }

  // 본문 — 마지막 글 칸 끝에
  const bodyEls = $$(BODY_SEL);
  const bodyEl = bodyEls[bodyEls.length - 1];
  let bodyOk = false;
  const bodyBefore = bodyState();
  if (bodyEl) {
    focusAt(bodyEl);
    const before = bodyBefore;
    syntheticPaste({ "text/html": payload.html, "text/plain": payload.plain || "" });
    bodyOk = await waitChange(bodyState, before, 1000);
    if (!bodyOk) {
      focusAt(bodyEl);
      try {
        document.execCommand("paste");
      } catch {
        /* 권한 없음 */
      }
      bodyOk = await waitChange(bodyState, before, 1000);
    }
    if (!bodyOk) {
      say("본문을 붙여넣는 중…");
      await trusted("paste", $$(BODY_SEL).pop() || bodyEl);
      // 그림을 네이버로 옮겨 싣느라 늦게 바뀐다
      bodyOk = await waitChange(bodyState, before, 8000);
    }
  }

  // 붙인 뒤 편집기가 지우지 않았나 — 지워졌으면 한 번 더 붙인다
  if (bodyOk) {
    const pasted = bodyState();
    await sleep(2000);
    if (bodyState() !== pasted && bodyState() === bodyBefore) {
      const again = $$(BODY_SEL).pop();
      if (again) {
        focusAt(again);
        syntheticPaste({ "text/html": payload.html, "text/plain": payload.plain || "" });
        bodyOk = await waitChange(bodyState, bodyBefore);
        if (!bodyOk) {
          await trusted("paste", again);
          bodyOk = await waitChange(bodyState, bodyBefore, 8000);
        }
      } else bodyOk = false;
    }
  }

  chrome.runtime.sendMessage({ kind: "naver-blog-done" });
  if (bodyOk && titleOk)
    say("제목과 본문을 붙여넣었습니다. 내용을 확인한 뒤 발행하세요.", "info", 10000);
  else if (bodyOk)
    say("본문을 붙여넣었습니다. 제목을 적고 확인한 뒤 발행하세요.", "info", 10000);
  else {
    if (bodyEl) focusAt(bodyEl);
    say("본문을 자동으로 붙이지 못했습니다. 복사는 되어 있으니 본문을 누르고 ⌘V(Ctrl+V)로 붙여넣으세요.", "warn");
  }
})();

/* global chrome */
/**
 * 확장 뒤쪽 — 받은 제목 · 본문을 들고 네이버 블로그 글쓰기 창을 새 탭으로 열고,
 * 그 탭이 다 열리면 붙여넣는 스크립트(paste.js)를 넣는다. 발행은 하지 않는다.
 */
const WRITE_URL = "https://blog.naver.com/GoBlogWrite.naver";
const ALLOWED_ORIGINS = ["https://today.aywa.co.kr", "http://localhost:3000"];
const key = (tabId) => `pending:${tabId}`;

chrome.runtime.onMessage.addListener((message, sender) => {
  if (!message || message.kind !== "paste-to-naver-blog") return;
  const origin = sender.origin || (sender.url ? new URL(sender.url).origin : "");
  if (sender.id !== chrome.runtime.id || !ALLOWED_ORIGINS.includes(origin)) return;
  const payload = {
    title: String(message.title || ""),
    html: String(message.html || ""),
    plain: String(message.plain || ""),
    at: Date.now(),
  };
  chrome.tabs.create({ url: WRITE_URL, index: (sender.tab?.index ?? -1) + 1 }, (tab) => {
    if (tab?.id != null) chrome.storage.session.set({ [key(tab.id)]: payload });
  });
});

// 글쓰기 창은 주소를 몇 번 바꿔 가며 열린다 — 다 열릴 때마다 넣고, 붙여넣은 탭은 표를 지운다
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.status !== "complete" || !tab.url?.startsWith("https://blog.naver.com/")) return;
  const stored = await chrome.storage.session.get(key(tabId));
  const payload = stored[key(tabId)];
  if (!payload) return;
  if (Date.now() - payload.at > 10 * 60 * 1000) {
    await chrome.storage.session.remove(key(tabId));
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ["paste.js"],
    });
  } catch {
    /* 아직 프레임이 없다 — 다음 complete 에서 다시 */
  }
});

// 붙여넣기 스크립트가 끝났다고 알리면 표를 지운다(한 번만 붙여넣는다)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || sender.id !== chrome.runtime.id || sender.tab?.id == null) return;
  const tabId = sender.tab.id;
  if (message.kind === "naver-blog-payload") {
    chrome.storage.session.get(key(tabId)).then((s) => sendResponse(s[key(tabId)] || null));
    return true;
  }
  if (message.kind === "naver-blog-done") {
    chrome.storage.session.remove(key(tabId));
  }
});

chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(key(tabId)));

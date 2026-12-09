// 시험 프로세스에서 서버 전용 모듈을 부르려고 `server-only` 표지만 빈 모듈로 바꾼다(vitest 와 같은 처리).
const Module = require("node:module");
const id = require.resolve("server-only");
const stub = new Module(id);
stub.loaded = true;
stub.exports = {};
require.cache[id] = stub;
// CSS 모듈은 클래스 이름만 돌려준다 — 성적표 지면의 CSS 는 문자열(EXAM_REPORT_PAPER_CSS)로 실린다.
require.extensions[".css"] = (mod) => {
  mod.exports = new Proxy(
    {},
    { get: (_, key) => (key === "__esModule" ? false : String(key)) },
  );
};

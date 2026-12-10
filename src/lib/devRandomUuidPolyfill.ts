/**
 * 개발 서버를 HTTP 로 다른 PC(LAN · 테일스케일 IP)에서 열 때 `crypto.randomUUID` 를 채운다.
 *
 * 브라우저는 `crypto.randomUUID` 를 **안전한 출처**(HTTPS · localhost)에만 준다. 그래서
 * `http://100.x.x.x:3000` 으로 열면 화면 스물 남짓 곳이 «crypto.randomUUID is not a function» 으로
 * 죽는다(2026-12-11 — 루트의 `ActivityReporter` 가 맨 먼저). `getRandomValues` 는 안전하지 않은
 * 출처에서도 있으므로 그것으로 RFC 4122 v4 를 만든다.
 *
 * 🔴 개발 서버에서만 싣는다(`src/app/layout.tsx`). 운영은 HTTPS 라 필요 없다.
 * 문자열로 둔 까닭: 묶음 JS 보다 먼저 — HTML 을 읽는 그 자리에서 — 돌아야 한다.
 */
export const DEV_RANDOM_UUID_POLYFILL = `(function(){var c=globalThis.crypto;if(!c||typeof c.randomUUID==="function"||typeof c.getRandomValues!=="function")return;c.randomUUID=function(){var b=c.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var h=[];for(var i=0;i<16;i++)h.push((b[i]+256).toString(16).slice(1));return h.slice(0,4).join("")+"-"+h.slice(4,6).join("")+"-"+h.slice(6,8).join("")+"-"+h.slice(8,10).join("")+"-"+h.slice(10).join("");};})();`;

/**
 * 성적표 v2 — Hi-fi H1-a(docs/design/mockups/exam-report-v2-hifi-20261209.html) 의 지면 CSS 를 치수 · 색 · 글꼴 그대로 옮겼다.
 * 화면과 서버 PDF 가 `EXAM_REPORT_PAPER_CSS` 를 거쳐 같은 문자열을 쓴다.
 * 흑백 인쇄(배경 꺼짐)에서도 뜻이 글자로 남게 — 정오는 ○ · ✕, 오르내림은 ▲ · ▼, 띠 안팎은 문장으로 적는다.
 */
const P = `[data-exam-report-page="V2"]`;
export const REPORT_V2_CSS = `
${P} {
  --v2-ink: #0E0E10;
  --v2-ink70: #3A3A40;
  --v2-ink50: #6B6B72;
  --v2-ink30: #A0A0A8;
  --v2-ink15: #D4D4D8;
  --v2-ink08: #E8E8EB;
  --v2-ink04: #F4F4F6;
  --v2-brick: #a62d1b;
  --v2-up: #1d7550;
  --v2-tone: var(--v2-ink);
  --v2-sans: Pretendard, "Report Symbols", "Apple SD Gothic Neo", sans-serif;
  --v2-serif: "Noto Serif KR", "AppleMyungjo", serif;
}
${P} .v2-sheet {
  box-sizing: border-box;
  width: 210mm;
  height: 297mm;
  padding: 14mm 15mm 10mm;
  position: relative;
  overflow: hidden;
  background: #fff;
  box-shadow: none;
  font-family: var(--v2-sans);
  color: var(--v2-ink);
  font-size: 10pt;
  line-height: 1.6;
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
  overflow-wrap: break-word;
  display: flex;
  flex-direction: column;
  gap: 4.2mm;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
${P} .v2-sheet * { box-sizing: border-box; }
${P} .v2-sheet > * { flex-shrink: 0; }
${P} .v2-sheet :is(p, h2, h3, h4, ul, ol, table) { margin: 0; }
${P} .v2-foot {
  position: absolute; left: 15mm; right: 15mm; bottom: 7mm;
  border-top: 1px solid var(--v2-ink15); padding-top: 1.6mm;
  color: var(--v2-ink50); font-size: 7.5pt;
  display: flex; justify-content: space-between;
}
${P} .v2-ph { border-top: 2px solid var(--v2-tone); padding-top: 3.4mm; }
${P} .v2-ph .v2-brand { font-weight: 700; font-size: 10.5pt; }
${P} .v2-ph .v2-brand span { padding-left: 3mm; font-size: 8.5pt; font-weight: 400; color: var(--v2-ink50); }
${P} .v2-ph .v2-row { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 3mm; gap: 6mm; }
${P} .v2-ph .v2-row > div { min-width: 0; }
${P} .v2-ph .v2-name { font-family: var(--v2-serif); font-size: 22pt; font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; }
${P} .v2-ph .v2-sub { font-size: 8.8pt; color: var(--v2-ink70); overflow-wrap: anywhere; }
${P} .v2-ph .v2-exam { text-align: right; max-width: 90mm; }
${P} .v2-ph .v2-exam b { display: block; font-size: 12pt; white-space: pre-line; overflow-wrap: anywhere; }
${P} .v2-ph.v2-small .v2-name { font-size: 14pt; }
${P} .v2-sh { font-size: 10.5pt; font-weight: 700; margin-bottom: 1.8mm !important; display: flex; align-items: baseline; gap: 2.4mm; }
${P} .v2-sh small { font-size: 7.8pt; font-weight: 400; color: var(--v2-ink50); }
${P} .v2-fact { font-size: 10.5pt; line-height: 1.75; }
${P} .v2-fact b { font-weight: 700; }
${P} .v2-nums { display: flex; border-top: 1px solid var(--v2-ink15); border-bottom: 1px solid var(--v2-ink15); padding: 3.6mm 0; }
${P} .v2-nums > div { flex: 1; }
${P} .v2-nums .v2-k { font-size: 8.5pt; color: var(--v2-ink70); }
${P} .v2-nums .v2-v { font-size: 24pt; font-weight: 750; line-height: 1.3; }
${P} .v2-nums .v2-v small { font-size: 9pt; font-weight: 400; color: var(--v2-ink70); padding-left: 1.4mm; }
${P} .v2-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; }
/* 1쪽 (가) 오른쪽 긴 열 — 왼쪽 58mm 에 난이도 막대 · «반 안에서» 띠, 오른쪽에 소단원 막대(이름 한 줄 · 41자까지). */
${P} .v2-split { display: grid; grid-template-columns: 58mm minmax(0, 1fr); column-gap: 6mm; align-items: start; }
${P} .v2-left { display: flex; flex-direction: column; gap: 4.2mm; min-width: 0; }
${P} .v2-left .v2-sh { flex-wrap: wrap; column-gap: 2.4mm; row-gap: 0; }
${P} .v2-left .v2-band { margin: 1mm 2mm 0; }
${P} .v2-units .v2-sh { flex-wrap: wrap; column-gap: 2.4mm; row-gap: 0; }
${P} .v2-bars .v2-r { display: grid; grid-template-columns: 24mm 1fr 13mm; gap: 2.4mm; align-items: center; margin: 1.4mm 0; font-size: 9.2pt; }
${P} .v2-bars .v2-r > span:first-child { overflow-wrap: anywhere; line-height: 1.3; }
${P} .v2-bars .v2-t { height: 3.2mm; background: var(--v2-ink08); position: relative; }
${P} .v2-bars .v2-f { position: absolute; inset: 0 auto 0 0; background: var(--v2-tone); }
${P} .v2-bars .v2-n { text-align: right; font-weight: 650; }
${P} .v2-bars .v2-n small { font-weight: 400; color: var(--v2-ink50); }
${P} .v2-units .v2-r { grid-template-columns: minmax(0, 1fr) 17mm 12mm; }
/* 묶음 이름은 «첫 소단원» / «~ 끝 소단원» 두 줄 고정 — 줄마다 블록(이름 칸 82mm 에 «~ » + 41자까지 한 줄). */
${P} .v2-units .v2-rl { display: block; }
/* 막대가 많으면 줄 사이만 정해진 두 단계로 좁힌다(7줄 · 11줄부터 — \`v2UnitBarsPlan\`). 글자 크기는 그대로. */
${P} .v2-units[data-v2-dense="1"] .v2-r { margin: .6mm 0; }
${P} .v2-units[data-v2-dense="1"] .v2-r > span { line-height: 1.25; }
${P} .v2-units[data-v2-dense="2"] .v2-r { margin: .2mm 0; }
${P} .v2-units[data-v2-dense="2"] .v2-r > span { line-height: 1.18; }
${P} .v2-units[data-v2-dense="2"] .v2-t { height: 2.6mm; }
/* 촘촘하면 반 평균 눈금이 이웃 막대의 눈금과 이어져 막대 밖 금처럼 보인다 — 돌출을 줄 사이 안으로. */
${P} .v2-units[data-v2-dense="1"] .v2-t .v2-avg { top: -.5mm; bottom: -.5mm; }
${P} .v2-units[data-v2-dense="2"] .v2-t .v2-avg { top: -.3mm; bottom: -.3mm; }
${P} .v2-bars .v2-t .v2-avg { position: absolute; top: -.9mm; bottom: -.9mm; width: .5mm; background: var(--v2-brick); transform: translateX(-50%); }
${P} .v2-lg { font-size: 7.6pt; color: var(--v2-ink50); margin-top: 1mm !important; }
${P} .v2-lg .v2-avg { display: inline-block; width: .5mm; height: 2.6mm; background: var(--v2-brick); vertical-align: -.4mm; margin-right: 1mm; }
${P} .v2-lg .v2-sw { display: inline-block; width: 5mm; height: .6mm; vertical-align: .6mm; margin: 0 1mm 0 0; background: var(--v2-tone); }
${P} .v2-lg .v2-sw.v2-dash { background: repeating-linear-gradient(90deg, #A0A0A8 0 1.4mm, transparent 1.4mm 2.4mm); }
${P} ul.v2-next { padding-left: 4.4mm; font-size: 9.6pt; line-height: 1.75; }
${P} ul.v2-next .v2-muted { color: var(--v2-ink50); }
/* 원장님 한마디는 고정 칸 — 4줄(10pt · 줄간 1.75) 높이, 글 길이와 상관없이 같다(원장님 2026-12-09). 넘친 글은 숨기지 않아 넘침 검사가 잡는다. */
${P} .v2-note { font-family: Pretendard, "Report Symbols", sans-serif; border: 1px solid var(--v2-ink15); padding: 3mm 3.6mm; height: calc(4 * 1.75 * 10pt + 6mm + 2px); font-size: 10pt; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
${P} .v2-note-space { visibility: hidden; }
${P} table.v2-table { border-collapse: collapse; width: 100%; font-size: 8.8pt; table-layout: fixed; }
${P} .v2-table :is(th, td) { border-bottom: 1px solid var(--v2-ink08); padding: 1.25mm 1.6mm; text-align: left; line-height: 1.45; overflow-wrap: anywhere; vertical-align: top; }
${P} .v2-table th { font-weight: 600; color: var(--v2-ink70); font-size: 8pt; border-bottom: 1px solid var(--v2-tone); }
${P} .v2-table tr { break-inside: avoid; }
${P} .v2-c { text-align: center !important; }
${P} .v2-rt { text-align: right !important; }
${P} .v2-ok { color: var(--v2-ink); }
${P} .v2-x { color: var(--v2-brick); font-weight: 750; }
${P} tr.v2-w td { background: #fbf2f0; }
${P} svg.v2-ch { width: 100%; height: 38mm; display: block; }
${P} .v2-delta { display: grid; grid-template-columns: repeat(5, 1fr); border-top: 1px solid var(--v2-ink15); border-bottom: 1px solid var(--v2-ink15); }
${P} .v2-delta > div { padding: 2.4mm 2.6mm; }
${P} .v2-delta > div + div { border-left: 1px solid var(--v2-ink08); }
${P} .v2-delta .v2-k { font-size: 8pt; color: var(--v2-ink70); }
${P} .v2-delta .v2-v { font-size: 16pt; font-weight: 750; line-height: 1.3; }
${P} .v2-delta .v2-v small { font-size: 8pt; font-weight: 400; color: var(--v2-ink50); padding-left: .8mm; }
${P} .v2-delta .v2-d { font-size: 8.6pt; font-weight: 650; color: var(--v2-ink70); }
${P} .v2-delta .v2-d span { font-weight: 400; color: var(--v2-ink50); padding-left: 1mm; }
${P} .v2-up { color: var(--v2-up); }
${P} .v2-dn { color: var(--v2-brick); }
${P} .v2-delta .v2-d.v2-up { color: var(--v2-up); }
${P} .v2-delta .v2-d.v2-dn { color: var(--v2-brick); }
${P} .v2-mini { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; }
${P} .v2-mini svg { width: 100%; height: 24mm; display: block; }
${P} .v2-mini .v2-mk { font-size: 8.8pt; font-weight: 650; }
${P} .v2-mini .v2-mk b { font-size: 12pt; padding-left: 1mm; }
${P} .v2-mini .v2-mk span { font-weight: 400; color: var(--v2-ink50); font-size: 7.8pt; padding-left: 1.6mm; }
${P} .v2-sem td { white-space: nowrap; }
${P} .v2-sem td:first-child { white-space: normal; }
${P} .v2-sem .v2-sb { display: inline-block; width: 16mm; height: 2.6mm; background: var(--v2-ink08); vertical-align: -.3mm; margin-right: 1.6mm; position: relative; }
${P} .v2-sem .v2-sb i { position: absolute; inset: 0 auto 0 0; background: var(--v2-tone); }
${P} .v2-na { color: var(--v2-ink50); font-size: 8pt; }
${P} .v2-q { border-top: 1px solid var(--v2-ink15); padding-top: 3mm; }
${P} .v2-q .v2-qh { display: flex; justify-content: space-between; font-size: 8.6pt; color: var(--v2-ink70); margin-bottom: 1.6mm; }
${P} .v2-q .v2-qh b { color: var(--v2-ink); font-size: 10.5pt; }
${P} .v2-q .v2-qb { font-size: 10pt; line-height: 1.75; }
${P} .v2-q .v2-qb img, ${P} .v2-q .v2-qb svg { max-width: 100%; height: auto; }
${P} .v2-q .v2-ans { font-size: 9.2pt; line-height: 1.7; color: var(--v2-ink70); margin-top: 2.4mm; }
${P} .v2-q .v2-ans b { color: var(--v2-brick); }
${P} .v2-lv { display: grid; grid-template-columns: repeat(5, 1fr); gap: 1.2mm; }
${P} .v2-lv > div { border: 1px solid var(--v2-ink15); padding: 1.6mm 2mm; display: flex; flex-direction: column; gap: .2mm; }
${P} .v2-lv b { font-size: 12pt; line-height: 1.2; color: var(--v2-ink50); }
${P} .v2-lv span { font-size: 8.6pt; font-weight: 650; color: var(--v2-ink70); }
${P} .v2-lv small { font-size: 7.2pt; color: var(--v2-ink50); }
${P} .v2-lv .v2-past { background: var(--v2-ink04); }
${P} .v2-lv .v2-on { border: 1.6px solid var(--v2-ink); background: var(--v2-ink04); }
${P} .v2-lv .v2-on b, ${P} .v2-lv .v2-on span { color: var(--v2-ink); }
${P} .v2-lvnext { font-size: 9.2pt; margin-top: 1.6mm !important; }
${P} .v2-band { position: relative; height: 13mm; margin: 1mm 3mm 0; }
${P} .v2-band .v2-axis { position: absolute; left: 0; right: 0; top: 5mm; height: 1px; background: var(--v2-ink30); }
${P} .v2-band .v2-mid { position: absolute; top: 3.4mm; height: 3.4mm; background: var(--v2-ink15); }
${P} .v2-band .v2-me { position: absolute; top: 2.6mm; transform: translateX(-50%); text-align: center; }
${P} .v2-band .v2-me i { display: block; width: 5mm; height: 5mm; border-radius: 50%; background: var(--v2-ink); margin: 0 auto; transform: translateY(-.8mm); }
${P} .v2-band .v2-me span { font-size: 8.4pt; font-weight: 700; white-space: nowrap; }
${P} .v2-band em { position: absolute; bottom: 0; transform: translateX(-50%); font-style: normal; font-size: 7.4pt; color: var(--v2-ink50); }
${P} .v2-bandnote { font-size: 8.8pt; color: var(--v2-ink70); margin-top: 1mm !important; }
`;

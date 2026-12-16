/** 확정 시안의 세 지면 폭(1248에서 좌우 24와 두 간격 16을 뺀 값)을 인쇄 폭으로 환산한다. */
export const LECTURE_CHECK_CSS = `
.tb-lecture-box,.tb-lecture-general{--lecture-unit:calc(210mm * 3 / 1168);--lecture-gutter:calc(21 * var(--lecture-unit));color:#293936;font-weight:400}
.tb-lecture-box{border-inline:1px solid #437a6b;border-top:1px solid #edf1ee;background:white;border-radius:0;line-height:1.28;font-size:calc(10.4 * var(--lecture-unit))}
.tb-lecture-box.tb-lecture-start{border-top:2px solid #437a6b}
.tb-lecture-box.tb-lecture-single{--lecture-gutter:0mm}
.tb-block:not(:has(+ .tb-block .tb-lecture-box)) .tb-lecture-box{box-shadow:inset 0 -1px #437a6b}
.tb-lecture-box .tb-lecture-head{display:flex;align-items:center;justify-content:space-between;gap:calc(9 * var(--lecture-unit));padding:calc(3 * var(--lecture-unit)) calc(7 * var(--lecture-unit));background:#edf5f0;border-bottom:1px solid #77968a}
.tb-lecture-head>div:first-child{display:grid;gap:calc(2 * var(--lecture-unit));min-width:0}
.tb-lecture-box .tb-lecture-head h4{margin:0;color:#073f3b;font-weight:700;font-size:calc(13.2 * var(--lecture-unit));line-height:1.25;letter-spacing:-.025em}
.tb-lecture-box .tb-lecture-head p{font-size:calc(9 * var(--lecture-unit));line-height:1.36;margin:0}
.tb-lecture-box .tb-lecture-head p:last-child{font-size:calc(8.25 * var(--lecture-unit));color:#50665e}
.tb-lecture-box .tb-lecture-head .tb-qr,.tb-lecture-box .tb-lecture-head .tb-qr img,.tb-lecture-preview{margin:0;flex:none;width:24mm;height:24mm;align-self:center;box-shadow:0 0 0 2px white;background:white}
.tb-lecture-preview{display:grid;place-items:center;color:#073f3b;font-size:9pt}
.tb-lecture-box .tb-lecture-continued{background:white}
.tb-lecture-continued small{border:1px solid #77968a;padding:1px 5px;color:#073f3b;font-weight:700;font-size:calc(8.5 * var(--lecture-unit))}
.tb-lecture-question,.tb-lecture-material{padding:calc(3 * var(--lecture-unit)) calc(7 * var(--lecture-unit)) calc(4 * var(--lecture-unit))}
.tb-lecture-start .tb-lecture-question{padding-top:calc(2 * var(--lecture-unit))}
.tb-lecture-prompt{display:flex;align-items:flex-start}
.tb-lecture-number{color:#086c61;font-weight:700;font-size:calc(11.7 * var(--lecture-unit));line-height:1.45;width:var(--lecture-gutter);flex:none;white-space:nowrap}
.tb-lecture-stem{display:flex;gap:calc(5 * var(--lecture-unit));align-items:center;flex:1;min-width:0}
.tb-lecture-stem>div{min-width:0;flex:1}
.tb-lecture-stem figure{position:relative;margin:0;flex:none}
.tb-lecture-stem .tb-lecture-overlay{position:absolute;inset:0}
.tb-lecture-choices{display:flex;flex-wrap:wrap;gap:calc(5 * var(--lecture-unit));margin:calc(3 * var(--lecture-unit)) 0 0 var(--lecture-gutter)}
.tb-lecture-choices>[data-lecture-choice]{display:flex;align-items:center;gap:var(--lecture-unit)}
.tb-lecture-choice-box{min-width:0;margin:calc(3 * var(--lecture-unit)) 0 0 var(--lecture-gutter);padding:calc(3 * var(--lecture-unit));border:1px solid currentColor}
.tb-lecture-choice-box legend{padding:0 calc(2 * var(--lecture-unit))}
.tb-lecture-choice-box .tb-lecture-choices{margin:0}
.tb-lecture-box .katex{font-size:1.07em}
.tb-lecture-work{display:grid;position:relative;margin:var(--lecture-unit) 0 0 var(--lecture-gutter);grid-auto-rows:1fr}
.tb-lecture-work-line{min-height:calc(10.5 * var(--lecture-unit));border-bottom:1px solid #b5c6c1}
.tb-lecture-work>.tb-teacher-answer{color:#8A3B12;font-size:calc(9 * var(--lecture-unit));line-height:1.1}
.tb-lecture-complete{display:block;background:#8A3B12;mask-position:center;mask-repeat:no-repeat;mask-size:contain}
.tb-lecture-material{font-size:calc(9 * var(--lecture-unit));text-align:center}
.tb-lecture-material img{margin-inline:auto}
.tb-lecture-material table{width:min(100%,calc(232 * var(--lecture-unit)));margin-inline:auto;border-collapse:collapse;font-size:calc(8.6 * var(--lecture-unit));line-height:1.35}
.tb-lecture-material table :is(th,td){border:none;border-bottom:1px solid #d6e4df;text-align:center;padding:var(--lecture-unit) calc(5 * var(--lecture-unit))}
.tb-lecture-material table th{background:#edf5f0;color:#086c61;font-weight:700}
.tb-lecture-material table :is(th,td)+:is(th,td){border-left:1px solid #d6e4df}
.tb-lecture-material :is(sup,sub){font-size:.73em;line-height:1}
.tb-recovery .tb-lecture-general{margin:0;border-bottom:1px solid #e1dced;padding-bottom:calc(3 * var(--lecture-unit));font-size:calc(11.5 * var(--lecture-unit));line-height:1.25;color:#6250a0}
.tb-recovery h2.tb-lecture-lesson{margin:0;padding:0 0 3mm;border-bottom:1px solid #d6e4df;font-size:21pt;line-height:1.23;letter-spacing:-.055em;color:#073f3b}
.tb-after-lecture .tb-problem:not(.tb-problem-answer-beside){display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 2mm;align-items:start;padding-top:0}
.tb-after-lecture .tb-problem-head{margin-bottom:0;flex-direction:column}
.tb-after-lecture .tb-problem-head strong{color:#6250a0}
.tb-after-lecture .tb-work-area{grid-column:2;align-self:end}
`;

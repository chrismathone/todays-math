/** 확정한 H2 지면. 화면 미리보기와 발행 PDF가 같은 치수와 글꼴을 사용한다. */
export const TEXTBOOK_SOLUTIONS_CSS = `
.tb-solutions{--solution-left:13mm;--solution-right:17mm;--tb-accent:#086c61;--tb-dark:#073f3b;--tb-light:#d6e4df;--tb-signal:#d6ed75;color:#293936;font-size:8.7pt;line-height:1.62}
.tb-solutions.tb-page-odd{--solution-left:17mm;--solution-right:13mm}
.tb-solutions .tb-header,.tb-solutions .tb-footer,.tb-solutions-content{left:var(--solution-left);right:var(--solution-right)}
.tb-solutions .tb-header>span{font-size:7pt}
.tb-solutions-content{position:absolute;top:28mm;bottom:20mm}
.tb-solutions-heading{display:flow-root}
.tb-solutions-heading h2{color:#073f3b;font-size:24pt;line-height:1.24;margin-bottom:4mm}
.tb-solutions-heading .tb-kicker{margin-bottom:2mm}
.tb-solutions-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8mm}
.tb-solutions-columns>div{min-width:0}
.tb-solutions-columns>div+div{position:relative}
.tb-solutions-columns>div+div:before{content:'';position:absolute;left:-4mm;top:0;bottom:0;border-left:.5pt solid #d6e4df}
.tb-solutions .tb-solutions-table{table-layout:fixed;font-size:8.4pt;margin:0 0 3mm}
.tb-solutions-table caption{padding:1.6mm 2.6mm;text-align:left;background:#073f3b;color:white;font-weight:700}
.tb-solutions .tb-solutions-table td,.tb-solutions-table th{border:0;border-bottom:.5pt solid #d6e4df;padding:.9mm 1.7mm;text-align:left;vertical-align:baseline}
.tb-solutions-table th{color:#50665e;font-size:7.2pt}
.tb-solutions-table th:nth-child(1){width:36%}.tb-solutions-table th:nth-child(2){width:19%}.tb-solutions-table th:nth-child(3){width:45%}
.tb-solutions-table tbody tr:nth-child(even){background:#edf5f0}
.tb-solutions-table td:last-child{font-weight:700;color:#342752}
.tb-solutions .tb-solutions-lecture{table-layout:auto}
.tb-solutions-lecture thead th:nth-child(n){width:auto;background:#edf5f0;color:#073f3b}
.tb-solutions-lecture tbody td:not(:first-child){font-weight:700}
.tb-solutions .tb-solutions-lecture-figure img{max-height:none}
.tb-solutions-problem{padding:2mm 0;border-top:.5pt solid #d6e4df}
.tb-solutions-problem h3{display:flex;gap:1.7mm;align-items:baseline;margin:0 0 1mm;color:#342752;font-size:8pt;line-height:1.35}
.tb-solutions-problem h3 strong{color:#6250a0;font-size:13pt}
.tb-solutions-problem h3 small,.tb-solutions-concept h3 small{margin-left:auto;color:#50665e;font-size:7.1pt;font-weight:400;white-space:nowrap}
.tb-solutions-answer{display:flex;gap:2mm;align-items:baseline;padding:.6mm 1.5mm;background:#e1dced;color:#342752;font-size:11pt;font-weight:700}
.tb-solutions-answer b{color:#6250a0;font-size:7.4pt;flex:none}
.tb-solutions .tb-solutions-answer p,.tb-solutions .tb-solutions-explanation p{margin:0}
.tb-solutions-explanation{margin-top:1.1mm;line-height:1.62}
.tb-solutions-explanation p+p{margin-top:.75mm}
.tb-solutions-wide{margin-top:2mm;padding:0 3mm;border-top:1.45pt solid #6250a0;background:#faf8fc;display:flow-root}
.tb-solutions-wide .tb-solutions-problem{border:0}
.tb-solutions-figures{display:flex;gap:3mm;flex-wrap:wrap;align-items:flex-end;margin-top:2mm}
.tb-solutions-figures figure{margin:0;max-width:100%}
.tb-solutions-figures img{max-height:42mm;max-width:100%;object-fit:contain}
.tb-solutions-figures figcaption{font-size:7pt;color:#50665e}
.tb-solutions-concept{padding-bottom:2mm}
.tb-solutions .tb-solutions-concept h3{display:flex;align-items:baseline;gap:2mm;background:#fbf6e9;color:#5c4727;font-size:8.5pt;margin:0;padding:1mm 2.6mm}
.tb-solutions .tb-solutions-concept ol{display:grid;grid-template-columns:1fr 1fr;column-gap:3mm;list-style:none;padding:1mm 0;margin:0}
.tb-solutions-concept li b,.tb-solutions-concept-example b{color:#765519}
.tb-solutions .tb-solutions-concept p{margin:0}
.tb-solutions .tb-solutions-concept-example b+p{display:inline}
.tb-solutions-concept-example{padding-top:.8mm}
.tb-solutions-cover{padding:17mm 18mm 19mm}
.tb-solutions-cover .tb-cover-title h1{--tb-cover-title-size:47pt}
.tb-solutions-cover .tb-cover-code{--tb-cover-code-size:27pt}
.tb-solutions-measure{height:auto;overflow:visible}
.tb-solutions-measure>[data-solution-measure]{display:flow-root}
`;

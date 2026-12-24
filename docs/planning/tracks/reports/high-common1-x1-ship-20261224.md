# 공통수학1 늘린 판(x1) 25차시 · 첫 공개 두 차시 — 올리는 길 (2026-12-24 밤)

가지 `chrismathone/bank-high-common1-x1-path-20261224` · 일감 task_b64d130c9273.
**운영 DB 에는 쓰지도 읽지도 않았다**(단원 ID 확인은 총괄이 했다 — msg_b742f28f498f). main 에 올리지 않았다.

## 0. 한 줄

통과 표(총괄 passlist.md · 4,451)의 차시 파일만 그 커밋에서 옮겨 와 늘린 판 명부(73묶음 · 4,451행)를 만들고 25차시를
모두 얼렸다. 처음 공개하는 HC10216(7992221cc) · HC10222(e9fe9c04d) 300행은 공개한 판 명부 맨 뒤에 붙였다
(앞 144묶음은 운영의 교체 명부 4b3f061… 과 바이트까지 같다). 합 4,751.
🔴 **정답과 해설 별책에서 풀이 한 항목이 한 쪽을 넘는 83문항은 이번 공개에서 뺐다**(아래 1.1 — 늘린 판 59 · 첫 공개 24).
**운영에 넣을 행은 4,668**(늘린 판 4,392 · 첫 공개 276).

| 명부 | 지문 | 묶음 · 행 |
|---|---|---|
| 공개한 판(새) | `2459a9a08c3877282e816ccd19d515ad664e7ca7ef17da4c249941bfd4bb1902` | 150 · 7,476 (앞 144 = 4b3f061… · 새 6 · 276) |
| 늘린 판 x1 | `f2ca0977ccf7cd050ada357342b0d39e9c553b7587e8842c9166f561abccf583` | 73 · 4,392 |

## 1. 차시마다 센 수 — 표와 같다

| 차시 | 표 | 우리 | 커밋 | 덤프 | 발문 · 정답 · 보기 다름 | 해설 · 채점 기준만 다름 |
|---|---:|---:|---|---|---:|---|
| HC10101 | 368 | 368 | 이 가지 x01 | HC10101x | 0 | 0 |
| HC10102 | 319 | 319 | 이 가지 x02 | HC10102x | 0 | 0 |
| HC10103 | 270 | 270 | 이 가지 x03 | HC10103z | 0 | 0 |
| HC10104 | 198 | 198 | 483901bdb + a285c604d | HC10104p3 | 0 | 6 — a285 |
| HC10105 | 201 | 201 | 483901bdb | HC10105p3 | 0 | 18 — bc310ec19 |
| HC10106 | 131 | 131 | 4138865e5 | HC10106w | 0 | 5 — bc310ec19 |
| HC10107 | 350 | 350 | c1fed7d5e | HC10107v | 0 | 0 |
| HC10108 | 393 | 393 | c1fed7d5e | HC10108w | 0 | 0 |
| HC10110 | 258 | 258 | abf2b2d23 | HC10110p | 0 | 0 |
| HC10111 | 123 | 123 | abf2b2d23 | HC10111p | 0 | 0 |
| HC10112 | 76 | 76 | 88c2f3026 | HC10112z | 0 | 0 |
| HC10113 | 162 | 162 | c4b62ed90 | HC10113z | 0 | 0 |
| HC10201 | 163 | 163 | 090b7087c | HC10201w | 0 | 0 |
| HC10202 | 198 | 198 | 090b7087c | HC10202w | 0 | 0 |
| HC10203 | 128 | 128 | 090b7087c | HC10203w | 0 | 0 |
| HC10204 | 148 | 148 | cab10c11d | HC10204z | 0 | 5 — 덤프 뒤 마지막 글 고침 |
| HC10205 | 111 | 111 | 8fe63898a | HC10205z(119) | 0 | 14 — 덤프 뒤 마지막 글 고침 · 덤프에만 8(뒤에 뺀 것) |
| HC10206 | 117 | 117 | 47a2fc041 | HC10206z | 0 | 0 |
| HC10207 | 49 | 49 | 47a2fc041 | HC10207z(53) | 0 | 0 · 덤프에만 4(뒤에 뺀 것) |
| HC10208 | 20 | 20 | 47a2fc041 | HC10208z | 0 | 0 |
| HC10218 | 156 | 156 | 014011a9b | HC10218y | 0 | 20 — 덤프 뒤 마지막 글 고침 |
| HC10219 | 139 | 139 | 68afeb6a6 | HC10219w | 0 | 0 |
| HC10220 | 119 | 119 | 68afeb6a6(= d78113dbd 의 x20 · x20extra · x20keep · xkit 바이트 같음) | HC10220w | 0 | 0 |
| HC10301 | 156 | 156 | 5897a2cb3(앞 묶음 — xk01more 뺌) | HC10301y | **1** — 아래 | 0 |
| HC10401 | 98 | 98 | 80596067b | HC10401y | 0 | 0 |
| **합** | **4,451** | **4,451** | | | | |
| HC10216(첫 공개) | 150 | 150 | 7992221cc(c16 만) | HC10216c | 모든 칸 0 | 0 |
| HC10222(첫 공개) | 150 | 150 | e9fe9c04d | HC10222d | 모든 칸 0 | 0 |

- 짝짓는 열쇠는 «유형 ID · 조건값»(`generation.familyId` · `parameters`)이다. 도구: `scripts/qa/high-items/adoption/against-dumps.ts`
  (늘린 판) · `first-against-dumps.ts`(첫 공개 — 덤프 행의 **모든 칸**을 견준다. 외부 ID · 형식 지문 · 메타데이터까지 같다.
  `grade` · `chapter` · `section` 은 우리 행에 없고 묶음에 있다).
- HC10301 grid-avoid 3×4 한 문항: 덤프(16:16)가 5897a2cb3(19:09)의 «끊긴 자리를 (1,1)–(2,1)로 · 답 16 → 15» 앞의 것이다.
  총괄이 15 를 쓰기로 했다(35 − 8 = 27, P 를 지나는 길 12 — 직접 계산, msg_b742f28f498f).
- HC10104 의 6: 모두 a285 의 꼴(빈 앞 기준이 «선행 기준 없음»으로 찍힌다). fix-the-solution-for-square-gap 5 · box-diagonal 1.
  a285 가 적은 cube-gap-both-orders · equal-values-give-product 10 은 덤프도 이미 같은 꼴이라 다르지 않다.
  fix-the-solution-for-square-gap 은 a285 가 잰 뒤에 483901bdb 에서 더한 유형이라 그 목록에 없다.
- 글이 다른 문항의 전후는 모두 한 파일에 모았다: `/private/tmp/claude-501/s/623165623516/scratchpad/against2/글-다름.md`(69문항).


### 1.1 정답과 해설 별책의 풀이 높이 — 넘는 83문항은 뺐다 (총괄 msg_afaad724dde2)

- 잰 도구 `scripts/qa/high-items/adoption/solution-heights.ts`: **운영 조판기 그대로** — `renderSolutionsPdf({ previewOnly: true })` 가
  스스로 여는 쪽(제품 글꼴 · 자원)에서 `[data-solution-measure]` 를 잰 값을 엿들어 받는다. 넘는지는 `paginateSolutions` 의 규칙
  (넓은 줄의 높이 + 0.15 가 새 쪽의 자리 249 − 계속 머리를 넘으면 멈춤 · 한도 228.6mm)으로 가른다. PDF 는 만들지 않는다.
  학생용 쪽은 조판하지 않고 구획마다 블록을 운영의 폭 · 위 자리에 놓은 참조를 준다(별책 글의 «○쪽 ○번» 숫자만 실제와 다르다).
- 먼저 본 것: 제품 글꼴 `TextbookPretendard` · `KaTeX_Main` · `KaTeX_Math` 가 실렸고 실패 0, 계산된 글꼴 «TextbookPretendard».
  첫 서술형의 해설을 여덟 번 이은 문항은 1,634.9mm 로 «넘음», 조판기도 «별책 풀이 한 항목이 본문 한 쪽을 넘습니다»로 멈췄다.
  기록이 있는 공개 판 HC10219 · HC10220 · HC10221 로 견줬다 — 221.6 · 226.0 · 217.6mm(보고서 high-common1-systems 의 221.4 ·
  225.6~225.9 · 217.4mm, 넘음 0 과 같다).
- 이미 잰 차시의 기록(BIGSHOL/bank-high-common1-counting-20261223 의 보고서 셋)은 **공개할 판과 커밋이 달라 쓰지 않았다** —
  모두 이 판으로 다시 쟀다.
- 재는 차례: 서술형은 모두. 객관식 · 단답형은 해설이 긴 차례로 40문항씩, 한 묶음의 가장 긴 것이 한도의 절반(114mm) 아래인 것이
  두 번 이어지면 멈췄다 — **재지 않은 것 1,078문항**(모두 객관식 · 단답형). 4,751 가운데 3,673 을 쟀다. 한 차시 2~43초.
- 넘는 문항은 글을 줄이지 않고 **이번 공개에서 뺐다**: `scripts/qa/high-items/adoption/withheld.json`(외부 ID · 높이).
  명부의 생성 요청(`recipes[].withheld`)에는 남고 행만 없다 — 다시 만들 때 건너뛴다(`replayBatch`). 남은 행은 외부 ID · 행 지문
  · 차례까지 그대로다(뺀 전 명부와 견줌: 공개 판 앞 144묶음 바이트 같음, 늘린 판 73묶음 남은 행 0 어긋남). 교체 도구
  (`swap.ts` 의 자리 짝)도 뺀 자리를 센다. 시험 `highWithheld.test.ts`.

| 차시 | 판 | 행 | 잼 | 안 잼 | 남는 것의 가장 긴 높이(mm) | 뺌 | 공개 |
|---|---|---:|---:|---:|---:|---:|---:|
| HC10101 | 늘린 판 | 368 | 194 | 174 | 209.3 | 0 | 368 |
| HC10102 | 늘린 판 | 319 | 191 | 128 | 212.4 | 0 | 319 |
| HC10103 | 늘린 판 | 270 | 172 | 98 | 211.9 | 0 | 270 |
| HC10104 | 늘린 판 | 198 | 152 | 46 | 203.3 | 5 | 193 |
| HC10105 | 늘린 판 | 201 | 152 | 49 | 213.1 | 0 | 201 |
| HC10106 | 늘린 판 | 131 | 120 | 11 | 222.1 | 0 | 131 |
| HC10107 | 늘린 판 | 350 | 198 | 152 | 213.9 | 0 | 350 |
| HC10108 | 늘린 판 | 393 | 212 | 181 | 217.6 | 0 | 393 |
| HC10110 | 늘린 판 | 258 | 158 | 100 | 226.9 | 0 | 258 |
| HC10111 | 늘린 판 | 123 | 123 | 0 | 221.9 | 5 | 118 |
| HC10112 | 늘린 판 | 76 | 76 | 0 | 188.1 | 0 | 76 |
| HC10113 | 늘린 판 | 162 | 162 | 0 | 223.3 | 7 | 155 |
| HC10201 | 늘린 판 | 163 | 137 | 26 | 213.9 | 0 | 163 |
| HC10202 | 늘린 판 | 198 | 185 | 13 | 227.6 | 7 | 191 |
| HC10203 | 늘린 판 | 128 | 116 | 12 | 214.8 | 0 | 128 |
| HC10204 | 늘린 판 | 148 | 123 | 25 | 223.3 | 0 | 148 |
| HC10205 | 늘린 판 | 111 | 111 | 0 | 209.3 | 0 | 111 |
| HC10206 | 늘린 판 | 117 | 117 | 0 | 213.5 | 0 | 117 |
| HC10207 | 늘린 판 | 49 | 49 | 0 | 198.8 | 0 | 49 |
| HC10208 | 늘린 판 | 20 | 20 | 0 | 85.6 | 0 | 20 |
| HC10216 | 첫 공개 | 150 | 150 | 0 | 227.5 | 18 | 132 |
| HC10218 | 늘린 판 | 156 | 125 | 31 | 212.8 | 5 | 151 |
| HC10219 | 늘린 판 | 139 | 139 | 0 | 221.6 | 8 | 131 |
| HC10220 | 늘린 판 | 119 | 119 | 0 | 226.0 | 21 | 98 |
| HC10222 | 첫 공개 | 150 | 150 | 0 | 223.2 | 6 | 144 |
| HC10301 | 늘린 판 | 156 | 124 | 32 | 225.2 | 1 | 155 |
| HC10401 | 늘린 판 | 98 | 98 | 0 | 206.9 | 0 | 98 |
| **합** | | **4,751** | **3,673** | **1,078** | | **83** | **4,668** |

🔴 **모든 문항이 빠져 이번 공개에 행이 하나도 없는 유형 11**(경우 전부가 한 쪽을 넘었다 — 원장 결정이 필요하면 다음 고침 묶음에서
글을 다시 짜거나 풀이를 두 항목으로 나눈다). 그래서 승인 목록의 묶음도 2,372 → 2,361 이다.

| 차시 | 판 | 난도 | 유형 | 뺀 수 |
|---|---|---|---|---:|
| HC10104 | 늘린 판 | 응용 | reciprocal-square-gap-both-signs | 5 |
| HC10111 | 늘린 판 | 심화상 | integer-pairs-with-a-cube-sum | 5 |
| HC10113 | 늘린 판 | 응용 | rational-zero-of-a-cubic~2 | 5 |
| HC10218 | 늘린 판 | 심화중 | count-of-exponents-making-minus-one-quadratic-zero~2 | 5 |
| HC10219 | 늘린 판 | 심화중 | slope-from-product-of-pair | 4 |
| HC10220 | 늘린 판 | 심화상 | common-roots-of-two-factored-equations-with-constant~2 | 5 |
| HC10220 | 늘린 판 | 응용 | pairs-from-shifted-homogeneous-factor | 4 |
| HC10216 | 첫 공개 | 심화상 | parameter-values-where-fewer-k-give-two-distinct-real-roots | 5 |
| HC10216 | 첫 공개 | 심화상 | sum-of-k-when-imaginary-roots-have-integer-parts-and-real-part-below-the-real-root | 5 |
| HC10216 | 첫 공개 | 심화중 | constant-when-three-roots-are-equally-spaced | 5 |
| HC10222 | 첫 공개 | 심화상 | right-triangles-whose-area-is-a-multiple-of-perimeter | 5 |

뺀 83문항(높이 mm — 한도 228.6). 모두 서술형이다.

| 차시 | 유형 | 외부 ID | 높이 |
|---|---|---|---:|
| HC10104 | `reasoning-h1-0104-reciprocal-square-gap-both-signs` | `reasoning:af6651a224459ccce4fa23cc8008acb0024749468be4013312d0514119081b7f` | 309.3 |
| HC10104 | `reasoning-h1-0104-reciprocal-square-gap-both-signs` | `reasoning:2f5418233a6b321b69903e86a5c5414e621d4b5acc15afeade343ee3ad8a0698` | 309.3 |
| HC10104 | `reasoning-h1-0104-reciprocal-square-gap-both-signs` | `reasoning:55458872ee5494e0a26ef06255abd36444bc2068269f5647387c6e7c9885bee7` | 309.3 |
| HC10104 | `reasoning-h1-0104-reciprocal-square-gap-both-signs` | `reasoning:4d6048fe9e6d01dd8515892f174ee09852f570a1329e6c94fed0a157e78ed0ca` | 299.9 |
| HC10104 | `reasoning-h1-0104-reciprocal-square-gap-both-signs` | `reasoning:d112c3283ebba65871e9db8bbf9af0295ab90b25ca0f8fd91101f220b5da8863` | 299.9 |
| HC10111 | `reasoning-h1-0111-integer-pairs-with-a-cube-sum` | `reasoning:bd430765080dcacccd0f16885320f2bd3f22ccde4cc1806d74945fcd13a1ec4b` | 350 |
| HC10111 | `reasoning-h1-0111-integer-pairs-with-a-cube-sum` | `reasoning:3e209374630e975104ab7709e335778001f16741fba24eef3cb4d9553156722d` | 317.7 |
| HC10111 | `reasoning-h1-0111-integer-pairs-with-a-cube-sum` | `reasoning:8ce4b76e3a62340c59a582d7267ee77b2f5967b80694f718ae574bbe15965c87` | 308.1 |
| HC10111 | `reasoning-h1-0111-integer-pairs-with-a-cube-sum` | `reasoning:be571ff963bb7cdf773901730ff9e514e3ce88dd8ceed8cccd594a1e07f593c7` | 302.9 |
| HC10111 | `reasoning-h1-0111-integer-pairs-with-a-cube-sum` | `reasoning:8e9c9a628854e8fc37d2f11df1ba33a445ef220ea01e5933d18ae975d6676e62` | 298.7 |
| HC10113 | `reasoning-h1-0113-prove-cubic-has-no-integer-factor` | `reasoning:d791abcdb00e591b44e77ea26118cf6a417af04c215291062474df3d2c3171fd` | 239.2 |
| HC10113 | `reasoning-h1-0113-prove-cubic-has-no-integer-factor` | `reasoning:983d44c6ffa501a8ae74180c6c8356679678ef64f6c23fc2f82455d1619a90e3` | 238.6 |
| HC10113 | `reasoning-h1-0113-rational-zero-of-a-cubic` | `reasoning:abc2699bbe082314d23fb025acc3da23a2028d5bca124f8998967c00dcabf313` | 251.1 |
| HC10113 | `reasoning-h1-0113-rational-zero-of-a-cubic` | `reasoning:e3bd09ac852072c8ece23e95def0583484ec450f12c2333f7067ca31ddb692e2` | 251.1 |
| HC10113 | `reasoning-h1-0113-rational-zero-of-a-cubic` | `reasoning:215d7c068337ae54eb579e5b5f03c76e49c0f84ad7e76851f482d93fe9679072` | 244.4 |
| HC10113 | `reasoning-h1-0113-rational-zero-of-a-cubic` | `reasoning:83e8a433ad9d974ea030a4ad7d84f31debcdaac71c0e8b90c3339ba1bb3fea9f` | 244.2 |
| HC10113 | `reasoning-h1-0113-rational-zero-of-a-cubic` | `reasoning:f1af0760cc27a5dcafde3f35b2839c4488fbf409dac6dfdd44c9b75f4097e678` | 239.2 |
| HC10202 | `reasoning-h1-0202-repeated-rule-returns` | `reasoning:637245881329c974dc96f334710e95bf9e3a0412ce69c658b0ad0d218b7924f6` | 260.9 |
| HC10202 | `reasoning-h1-0202-repeated-rule-returns` | `reasoning:704ecfb2e48f3ace9c09cdb6b1cb892dec126dfe15226633fb1960cc9bb0f03f` | 260.9 |
| HC10202 | `reasoning-h1-0202-repeated-rule-returns` | `reasoning:5cf0703e9f71a9d3cf80f1780aaec0b956e2a2d35a7dd45d42ae8896646dafa7` | 260.9 |
| HC10202 | `reasoning-h1-0202-repeated-rule-returns` | `reasoning:fb641a237ff123ac0a99cf50730f9e56841b880f3102fdd2a0b2512b157acb23` | 230.2 |
| HC10202 | `reasoning-h1-0202-repeated-rule-returns` | `reasoning:e6f1aa72f5fc719c0b4f175fecd9a2cc3658e781a84761abaae96bdd1d543685` | 230.2 |
| HC10202 | `reasoning-h1-0202-repeated-rule-returns` | `reasoning:d67d9dc7c353e2c752df5f3ac0b619b07be6ef3dd1b8e843df2d62c9897b21ac` | 230.2 |
| HC10202 | `reasoning-h1-0202-repeated-rule-returns` | `reasoning:8d2345b71d2a00c9b3e1c3ac824c780c601d24685602951e011936bb57f055d0` | 230.2 |
| HC10216 | `reasoning-h1-0216-all-k-for-double-root-when-linear-root-is-the-constant` | `reasoning:961c1b4ceab6df1047024eb0d2dcc56dee2e8cff2b5157b0d9c4ee738196ceb3` | 235.5 |
| HC10216 | `reasoning-h1-0216-constant-when-three-roots-are-equally-spaced` | `reasoning:1ee0cc5eae399e77520859e62df0589f5c0a953ecfaa5c35ba80b205b8db1825` | 344.4 |
| HC10216 | `reasoning-h1-0216-constant-when-three-roots-are-equally-spaced` | `reasoning:26815718f6bf0c646b458049a03a213e2c4c28d89b5e7268b5d37248c02316b2` | 333.9 |
| HC10216 | `reasoning-h1-0216-constant-when-three-roots-are-equally-spaced` | `reasoning:83d7960191337078366773aa20ff9edd0925008b3e2ced62175a2f8219a38590` | 325 |
| HC10216 | `reasoning-h1-0216-constant-when-three-roots-are-equally-spaced` | `reasoning:5f36a3f2dbe99ca2d23eff885c76eaf4f1a06d5b23b1629a1edf969d042205cb` | 314.8 |
| HC10216 | `reasoning-h1-0216-constant-when-three-roots-are-equally-spaced` | `reasoning:117a7c9604bb13bdc0aec2edfabef1cd2562e953e7f72c814962559672e65cf8` | 270 |
| HC10216 | `reasoning-h1-0216-least-k-for-only-one-distinct-real-root-with-triple-root-boundary` | `reasoning:4efa88fd9622360b40076e136c4e074eac5b7b06cd5d083fd9176e3b9ccb30da` | 278.8 |
| HC10216 | `reasoning-h1-0216-least-k-for-only-one-distinct-real-root-with-triple-root-boundary` | `reasoning:30d8aed02d078b72c3a027a00a413c44f1a010c98806f8a9e790c8cbb129cd90` | 273.7 |
| HC10216 | `reasoning-h1-0216-parameter-values-where-fewer-k-give-two-distinct-real-roots` | `reasoning:3781bdf881a811e2abfdee48dcc9da6cd54dc41d60ed5c7467a87bbd958a70c7` | 377.9 |
| HC10216 | `reasoning-h1-0216-parameter-values-where-fewer-k-give-two-distinct-real-roots` | `reasoning:9456055bf4a9fbc62a4a50520c10c937a4339bf0a24086bcbf958789a0714028` | 377.9 |
| HC10216 | `reasoning-h1-0216-parameter-values-where-fewer-k-give-two-distinct-real-roots` | `reasoning:75252eef8d43db743a0398561e624a63bade3111d46f2553df6041c911a1a7d5` | 377.9 |
| HC10216 | `reasoning-h1-0216-parameter-values-where-fewer-k-give-two-distinct-real-roots` | `reasoning:cdcac7c16ad0614c3ba5baa341f17cbbd7aff1c7987d8565a016a39b2f1e3e41` | 377.9 |
| HC10216 | `reasoning-h1-0216-parameter-values-where-fewer-k-give-two-distinct-real-roots` | `reasoning:6ff65e453c98214391fc47253354cda1fe409ae02844d539efdfd9177a5987c0` | 376.7 |
| HC10216 | `reasoning-h1-0216-sum-of-k-when-imaginary-roots-have-integer-parts-and-real-part-below-the-real-root` | `reasoning:2b7dcfbe15d41ac756867081e7228edcd1490e7d793ea79c8adaad534cef43dd` | 273.3 |
| HC10216 | `reasoning-h1-0216-sum-of-k-when-imaginary-roots-have-integer-parts-and-real-part-below-the-real-root` | `reasoning:9aaac69e34db6baecdae4070fc8408ff6be21e6e86348f3f205cb77ef4c65495` | 268.8 |
| HC10216 | `reasoning-h1-0216-sum-of-k-when-imaginary-roots-have-integer-parts-and-real-part-below-the-real-root` | `reasoning:6008e962ed659eaf33091ac653c252bc2d84f914c362b471b5ef528c112448b6` | 263.4 |
| HC10216 | `reasoning-h1-0216-sum-of-k-when-imaginary-roots-have-integer-parts-and-real-part-below-the-real-root` | `reasoning:85f79f2b798d544f457ed7b918d771cf25dcbae7ecd061f01047dd2f39692d1c` | 258.2 |
| HC10216 | `reasoning-h1-0216-sum-of-k-when-imaginary-roots-have-integer-parts-and-real-part-below-the-real-root` | `reasoning:d5b6c781a2a260617016f8c65f2a36400bd545339493082e6075355b32a80f56` | 253.2 |
| HC10218 | `reasoning-h1-0218-count-of-exponents-making-minus-one-quadratic-zero` | `reasoning:88db58ded17e7fd4a9a91833c14d1f2e66fd797789d90200ee30b27ac77c12d0` | 309.3 |
| HC10218 | `reasoning-h1-0218-count-of-exponents-making-minus-one-quadratic-zero` | `reasoning:4f2c149a89f5758bd1218ada79379356641662fc3caeede8e389f4251e48c4ed` | 309.3 |
| HC10218 | `reasoning-h1-0218-count-of-exponents-making-minus-one-quadratic-zero` | `reasoning:dd210e17a0801689871f7af757436566c256bf72162dd3ca84ef1862e2512035` | 309.3 |
| HC10218 | `reasoning-h1-0218-count-of-exponents-making-minus-one-quadratic-zero` | `reasoning:3273d8f99d8cd9af1535640955ce6046cdd9a1b709309159a3ea02782342d6a6` | 309.3 |
| HC10218 | `reasoning-h1-0218-count-of-exponents-making-minus-one-quadratic-zero` | `reasoning:640312143fdb72996c9a86f5790122ee4b7f3c3ae67a82561bff92953f9e6cf0` | 309.3 |
| HC10219 | `reasoning-h1-0219-pairs-by-fraction-substitution` | `reasoning:7713fe44ffdfdb93d3a03fd2046cdb7bc963b47bedf598655949ceff91bc9bde` | 234.4 |
| HC10219 | `reasoning-h1-0219-pairs-by-fraction-substitution` | `reasoning:bf81fe94888834316bedf8ef1e71e305bd45eb008f5a4d01fba944b2bde019f6` | 230.2 |
| HC10219 | `reasoning-h1-0219-slope-from-product-of-pair` | `reasoning:b865dcb62655b8361d2be1c0196527763e9719ef6fc9d168a4ae07fb432b370a` | 246.4 |
| HC10219 | `reasoning-h1-0219-slope-from-product-of-pair` | `reasoning:9df3565b3559daf64c30596a3fbd10af57ea23dbc0a56e7e29e48ebeb09ff562` | 246.1 |
| HC10219 | `reasoning-h1-0219-slope-from-product-of-pair` | `reasoning:f3a56c185e8ce60ab7d083be443f2da2c3b3582fd2ce090d246cac4b20ff7516` | 243.1 |
| HC10219 | `reasoning-h1-0219-slope-from-product-of-pair` | `reasoning:f115f80a3da93f6a63fb36608bf3c413a370d4d9b5a3cad8c96a8c2a6f1ad627` | 237.3 |
| HC10219 | `reasoning-h1-0219-speeds-from-meeting-and-time-gap` | `reasoning:88a7829551e8dc39a0e06fe957bb5ce1fce5a2dbfea822a51b6a97db89d4ca17` | 250.9 |
| HC10219 | `reasoning-h1-0219-speeds-from-meeting-and-time-gap` | `reasoning:74bdc478a1edb582e6551220cff9e8bc48521d1a05d921d8d2a5bf41529a8abf` | 246 |
| HC10220 | `reasoning-h1-0220-common-roots-of-two-factored-equations-with-constant` | `reasoning:23b78b5e3f1b9b0994c5233256c1e90b84a436b8cdd5ed1bb7423256ae4f9787` | 245.2 |
| HC10220 | `reasoning-h1-0220-common-roots-of-two-factored-equations-with-constant` | `reasoning:261a0a271330877e7a05034b5b2636ed74cdf6e317e7793c565be101e1fa696a` | 244.7 |
| HC10220 | `reasoning-h1-0220-common-roots-of-two-factored-equations-with-constant` | `reasoning:eab2714dcdb4eda3b1aa3310e59a0077f3645b5fd985d5918970639cf6e6dacf` | 241 |
| HC10220 | `reasoning-h1-0220-common-roots-of-two-factored-equations-with-constant` | `reasoning:3ab09154e3548dd4ec3b3bcce308deffcb3cf6ee528263730f671b6199d101f9` | 235.3 |
| HC10220 | `reasoning-h1-0220-common-roots-of-two-factored-equations-with-constant` | `reasoning:45cf8a1e917158086669307d4ea8dfd45a28fade4dac9ec86d6f617eabc894a4` | 235.3 |
| HC10220 | `reasoning-h1-0220-constant-and-pair-for-exactly-one-solution` | `reasoning:3f5f84070c2b7648112d5b08aac138613c43d359b892cf976af826b54afc6186` | 230.4 |
| HC10220 | `reasoning-h1-0220-four-pairs-from-square-of-difference` | `reasoning:b0ebc3391e48b1f6870effce5c9b4993b743932d79863b361f24e9f8eca6ccea` | 247.7 |
| HC10220 | `reasoning-h1-0220-four-pairs-from-square-of-difference` | `reasoning:f44fd66604b7a42b1162e5d674f9dec7989904768328c096534b4db867d38c1f` | 229.8 |
| HC10220 | `reasoning-h1-0220-four-pairs-from-square-of-difference` | `reasoning:188126654f0e1135b39b4e824da1b387ba14cdd6550808aa00824ec6d8dbab67` | 229.5 |
| HC10220 | `reasoning-h1-0220-pairs-from-shifted-homogeneous-factor` | `reasoning:13500bf1e7484055f43559d7bd8d74e136d68d82792bbf731a0ba077eca810c1` | 231.6 |
| HC10220 | `reasoning-h1-0220-pairs-from-shifted-homogeneous-factor` | `reasoning:ad4f9a0a45a527d75b5adcaa475e3a54f657dac1f82f226e02b7b476cb5a3c33` | 231.6 |
| HC10220 | `reasoning-h1-0220-pairs-from-shifted-homogeneous-factor` | `reasoning:93a1ed167430cb1eb3d0586a301854c1117e081e0dfbb8f47841727139aa9c09` | 231.6 |
| HC10220 | `reasoning-h1-0220-pairs-from-shifted-homogeneous-factor` | `reasoning:639f49a5cd747b288c876dbf78d0218bb47cee881aa8d7920abbb4f71fb24c3d` | 231.6 |
| HC10220 | `reasoning-h1-0220-range-of-constant-for-exactly-two-pairs-on-shifted-line` | `reasoning:3821cd98b63d4c92ceba440578d5ed6c4e3b9dfcdf4f6bcf63b74403ba7ece4c` | 262.1 |
| HC10220 | `reasoning-h1-0220-range-of-constant-for-exactly-two-pairs-on-shifted-line` | `reasoning:ec13f4f0c6098662a929c5feeda17a728bdf586ce2349808747b6f79320197f0` | 262.1 |
| HC10220 | `reasoning-h1-0220-range-of-constant-for-exactly-two-pairs-on-shifted-line` | `reasoning:0c7aa6d6488d34e2520886549a155b885bc76651fb3132db7ed214809eb689eb` | 257.1 |
| HC10220 | `reasoning-h1-0220-rectangle-sides-from-diagonal-and-area` | `reasoning:7b00b10c3e454514fb9b03d52bc4151a446886d03435cc60e9839e1067b27040` | 230.2 |
| HC10220 | `reasoning-h1-0220-rectangle-sides-from-diagonal-and-area` | `reasoning:efd4a96a1c55f5444d91119ac46c893ca73f40f71c827a4e0d13e6bf013798e5` | 230.2 |
| HC10220 | `reasoning-h1-0220-rectangle-sides-from-diagonal-and-area` | `reasoning:81bc7b69c5a83d6261220f73e689e7f6d0bf9af2b9b1ddda81005ff18ac788dc` | 230.2 |
| HC10220 | `reasoning-h1-0220-three-solutions-with-a-shared-pair` | `reasoning:4bcd5ec9f82ecbbeb1dbef9e18bedeabb2e1e85cb76acb364202d647571b5c49` | 240.8 |
| HC10220 | `reasoning-h1-0220-three-solutions-with-a-shared-pair` | `reasoning:2252d7f77666d81e2a962e9d85af7357feb805c36caa76914ca68d193d338324` | 239.6 |
| HC10222 | `reasoning-h1-0222-real-pair-and-constant-by-discriminant` | `reasoning:1be089cb14bd1449a74b7f731d34c8d834ef58ccc14cc4a576f49d03f58b390f` | 232.2 |
| HC10222 | `reasoning-h1-0222-right-triangles-whose-area-is-a-multiple-of-perimeter` | `reasoning:dcd03394f7f9ffa4e08bd81800b6085994f5ec07b18cfe1d5d6c5bc4a0c0e6e1` | 277 |
| HC10222 | `reasoning-h1-0222-right-triangles-whose-area-is-a-multiple-of-perimeter` | `reasoning:174b43247fd5c2c00facc3bb99276c67c0156c734a639a31091b5a6f19f945ba` | 261.4 |
| HC10222 | `reasoning-h1-0222-right-triangles-whose-area-is-a-multiple-of-perimeter` | `reasoning:1ded0bdbe46f5b4023ea1c3f9b9c50eba033ba0e78b081e1de7624b13596edc7` | 242.4 |
| HC10222 | `reasoning-h1-0222-right-triangles-whose-area-is-a-multiple-of-perimeter` | `reasoning:04cf16daf6be90b74326608f1cc9900892bcc2d40455934058e29c9d12d4c90b` | 241.6 |
| HC10222 | `reasoning-h1-0222-right-triangles-whose-area-is-a-multiple-of-perimeter` | `reasoning:29b3536a24851255f11909b6690ffdacc946b72b581dbc5760cfad910d78527e` | 237.4 |
| HC10301 | `reasoning-h1-0301-grid-avoid-point-with-missing-street` | `reasoning:a0edeb8d331289e105d7ac000e5d76046236ec67dcd28970e0682928f54cd7b4` | 230.2 |

## 2. 옮긴 것

차시 파일과 등록 줄만 표의 커밋에서 가져왔다(가지째 병합하지 않았다).

- 공용 파일: `more.ts` — 둘째 고르기(`second`)가 쓰는 `recheck` · 고르는 상한 `max(1, floor(total/3))` · «빈 묶음» 규칙에서
  `{}_` 를 뺀 것(HC10302 리드 승인 — 5897a2cb3). `spec.ts` — `second` · `recheck` 칸(483901bdb 와 세 갈래 병합). `index.ts` —
  `second` 를 앞 차시 다음에 고르는 차례 · 등록 줄. `counting/kit.ts` — 5897a2cb3 의 `ROW_VALUES` · `final`(글은 그대로).
  그 밖의 공용 파일은 각 커밋의 것과 바이트까지 같다.
- `x05.ts`: 483901bdb 위에 이 가지의 글 고침을 세 갈래 병합으로 다시 얹었다(충돌 0 · 문항 수 그대로).
- `x06.ts`: **통과 판(4138865e5) 그대로**. 충돌 일곱 곳에서 이 가지의 둘째 검토 고침 다섯 곳이 빠졌다(늘린 판 HC10106 에만 —
  총괄 결정: 다음 교체 묶음 pub2 에 적는다).
- 🔴 **`x06published.ts` (새 파일)**: 공개한 판의 글 고침(`fixes.ts` 의 `fromExpansion(x06)`)이 HC10106 의 고침을 x06 의 `patch` ·
  `wrong` 에서 읽는다. x06 을 통과 판으로 바꾸자 공개한 HC10106 세 묶음이 명부(곧 운영에 낸 교체 행)와 달라졌다.
  그래서 들이기 전의 이 가지 `x06.ts` 를 그대로 `x06published.ts` 로 얼리고 `fixes.ts` 만 그것을 읽는다. 늘린 판에는 등록하지
  않는다. 고치면 공개한 HC10106 의 글이 바뀐다 — 그때는 교체로만.
- HC10216: `cuberoots/` 의 c16a~e · check · kit · kit17 · overlap 과 HC10216 만 든 `index.ts`. **HC10217(c17)은 올리지 않는다**
  (단원 표의 «삼차방정식의 근과 계수의 관계»는 `review` 그대로). 시험 `highCubicRootItems` 는 HC10216 만 본다.
- HC10222: `indeterminate/` 전부 · 단원 표 `INDETERMINATE` 확장 범위 · 핵심 개념. 시험 `highIndeterminateItems`.
- 공개한 판의 차례: 두 차시를 `HIGH_LESSON_SPECS` **맨 뒤**에 두어 앞 묶음의 차례가 그대로다.

## 3. 명부 · 목록 · 얼림

- `build.ts --offline`: 공개한 판은 저장된 차시에 첫 공개 단원(`FIRST_UNITS`)을 더해 만든다.
- 공개한 판 `2459a9a0…` 을 `published/` 에 보관하고 새 60유형을 얼렸다(`pin.ts --add`). **운영의 교체 명부 4b3f061… 도 보관했다**
  (얼린 판 목록에 «유형 0»으로) — 교체 시험 셋이 «새 명부»로 그 판을 읽는다(지금 명부는 첫 공개 차시가 붙어 `fresh` 가 생긴다). 처음 지은 `e3a8ff96…`(뺀 문항 전 · 7,500)은 운영에 낸 적이 없어 보관 · 지문 목록에서 이것으로 바꿨다.
- 늘린 판: `build.ts --edition x1 --offline --write` → `pin-x1.ts --lessons <25차시> --write` → 같음 확인.
- `entries.ts --with x1 --write`: 공개한 판 7,476 + 고쳐 바꾼 옛 행 143 + 늘린 판 얼린 묶음 4,392.
- `OPEN_MANIFESTS`: 두 지문을 더했다(운영에 쓴 옛 것은 지우지 않았다 · 낸 적 없는 e3a8 · db6d 는 이 커밋 안에서 바꿨다).
- `/dev/print-check`: «공통수학1 늘린 판 · 삼차방정식의 근의 조건 · 부정방정식» 항목(대기).

## 4. 운영 차례 (총괄이 한다 — 🔴 DB 먼저 · 코드 나중이 아니라, 이 명부는 **저장(검수 대기) → 배포 → 공개** 차례)

`T="npx tsx --conditions=react-server --env-file=<운영 .env> scripts/qa/high-items/adoption/run.ts"` ·
교체 원장 `S=/Users/bagsoseon/todays-math-swap/20261224` · 새 원장 폴더 `<W>`(늘 같은 폴더).
차시마다 묶음을 나누어 쓴다 — 뒤에 차시가 더해져도 앞 차시의 행과 묶음은 그대로다.

1. 첫 공개 두 차시(공개한 판):
   `ALLOW_SHARED_IMPORT=1 $T write --out <W> --manifest-sha 2459a9a08c3877282e816ccd19d515ad664e7ca7ef17da4c249941bfd4bb1902 --swap-out $S --apply --batches HC10216/객관식,HC10216/단답형,HC10216/서술형`
   다음 HC10222 셋도 같이.
2. 늘린 판(차시마다): `ALLOW_SHARED_IMPORT=1 $T write --edition x1 --out <W> --manifest-sha f2ca0977ccf7cd050ada357342b0d39e9c553b7587e8842c9166f561abccf583 --swap-out $S --apply --batches <그 차시의 묶음>`
   차시마다 `--batches` 에 줄 값(25차시 73묶음 — 모두 얼렸다 · 얼린 판 834유형):

| 차시 | `--batches` | 묶음(행) |
|---|---|---|
| HC10101 | `HC10101/객관식,HC10101/단답형,HC10101/서술형` | HC10101/객관식(114) · HC10101/단답형(140) · HC10101/서술형(114) |
| HC10102 | `HC10102/객관식,HC10102/단답형,HC10102/서술형` | HC10102/객관식(86) · HC10102/단답형(122) · HC10102/서술형(111) |
| HC10103 | `HC10103/객관식,HC10103/단답형,HC10103/서술형` | HC10103/객관식(87) · HC10103/단답형(91) · HC10103/서술형(92) |
| HC10104 | `HC10104/객관식,HC10104/단답형,HC10104/서술형` | HC10104/객관식(57) · HC10104/단답형(69) · HC10104/서술형(67) |
| HC10105 | `HC10105/객관식,HC10105/단답형,HC10105/서술형` | HC10105/객관식(52) · HC10105/단답형(77) · HC10105/서술형(72) |
| HC10106 | `HC10106/객관식,HC10106/단답형,HC10106/서술형` | HC10106/객관식(41) · HC10106/단답형(50) · HC10106/서술형(40) |
| HC10107 | `HC10107/객관식,HC10107/단답형,HC10107/서술형` | HC10107/객관식(106) · HC10107/단답형(126) · HC10107/서술형(118) |
| HC10108 | `HC10108/객관식,HC10108/단답형,HC10108/서술형` | HC10108/객관식(129) · HC10108/단답형(132) · HC10108/서술형(132) |
| HC10110 | `HC10110/객관식,HC10110/단답형,HC10110/서술형` | HC10110/객관식(93) · HC10110/단답형(87) · HC10110/서술형(78) |
| HC10111 | `HC10111/객관식,HC10111/단답형,HC10111/서술형` | HC10111/객관식(33) · HC10111/단답형(45) · HC10111/서술형(40) |
| HC10112 | `HC10112/객관식,HC10112/단답형,HC10112/서술형` | HC10112/객관식(24) · HC10112/단답형(34) · HC10112/서술형(18) |
| HC10113 | `HC10113/객관식,HC10113/단답형,HC10113/서술형` | HC10113/객관식(53) · HC10113/단답형(59) · HC10113/서술형(43) |
| HC10201 | `HC10201/객관식,HC10201/단답형,HC10201/서술형` | HC10201/객관식(52) · HC10201/단답형(54) · HC10201/서술형(57) |
| HC10202 | `HC10202/객관식,HC10202/단답형,HC10202/서술형` | HC10202/객관식(53) · HC10202/단답형(80) · HC10202/서술형(58) |
| HC10203 | `HC10203/객관식,HC10203/단답형,HC10203/서술형` | HC10203/객관식(40) · HC10203/단답형(52) · HC10203/서술형(36) |
| HC10204 | `HC10204/객관식,HC10204/단답형,HC10204/서술형` | HC10204/객관식(52) · HC10204/단답형(53) · HC10204/서술형(43) |
| HC10205 | `HC10205/객관식,HC10205/단답형,HC10205/서술형` | HC10205/객관식(28) · HC10205/단답형(50) · HC10205/서술형(33) |
| HC10206 | `HC10206/객관식,HC10206/단답형,HC10206/서술형` | HC10206/객관식(23) · HC10206/단답형(49) · HC10206/서술형(45) |
| HC10207 | `HC10207/객관식,HC10207/단답형,HC10207/서술형` | HC10207/객관식(7) · HC10207/단답형(27) · HC10207/서술형(15) |
| HC10208 | `HC10208/단답형` | HC10208/단답형(20) |
| HC10218 | `HC10218/객관식,HC10218/단답형,HC10218/서술형` | HC10218/객관식(58) · HC10218/단답형(53) · HC10218/서술형(40) |
| HC10219 | `HC10219/객관식,HC10219/단답형,HC10219/서술형` | HC10219/객관식(42) · HC10219/단답형(52) · HC10219/서술형(37) |
| HC10220 | `HC10220/객관식,HC10220/단답형,HC10220/서술형` | HC10220/객관식(41) · HC10220/단답형(33) · HC10220/서술형(24) |
| HC10301 | `HC10301/객관식,HC10301/단답형,HC10301/서술형` | HC10301/객관식(63) · HC10301/단답형(49) · HC10301/서술형(43) |
| HC10401 | `HC10401/객관식,HC10401/단답형,HC10401/서술형` | HC10401/객관식(42) · HC10401/단답형(27) · HC10401/서술형(29) |
3. 이 가지의 커밋을 배포(OPEN_MANIFESTS · 목록) → 배포가 Ready 인지 본다.
4. `release` 를 같은 차례 · 같은 `--out` · `--swap-out $S` 로. 그 뒤 범위 수를 다시 센다.

## 5. 알아 둘 것(사실)

1. 보유(held) 수는 기본 풀의 모든 문항 묶음을 검수 상태와 상관없이 센다(반려된 옛 행 143 포함). 문제은행의 «출처» 고르기 수와
   검수 상태 거름을 건 목록 총수 · 범위 수의 held 칸이 이것이다. 출제(시험지 만들기)의 수는 모두 available 이다. 고치지 않았다.
2. `swap-*` 명령은 지금 명부를 «새 명부»로 읽는다. 이 가지의 명부(2459a9a0…)로 4b3f061… 교체를 다시 보면 첫 공개 묶음이
   `fresh` 로 잡힌다 — 교체는 끝났고, 다음 교체(pub2)는 그때의 명부로 한다.
3. 공개한 HC10106 은 `x06published.ts`, 늘린 판 HC10106 은 `x06.ts` — 같은 유형의 글이 두 판에서 다르다(늘린 판은 통과 판).
4. `highItemsX1Pglite` 의 «공개» · «거두기» 두 시험은 HEAD `7707c8637` 에서도 같은 375 차이로 빨갛다 — 375 모두 회복 갭 행
   (`engine-high:high-gap-…` — 시험 세계가 승인해 두되 승인 표에는 넣지 않은 행)이다. 늘린 판 · 공개 판의 행은 하나도 없다.
   **운영에 넣는 행의 수와 공개 여부에는 영향이 없다**(쓰기 · 공개는 묶음의 행만 다루고, 차이는 시험 세계의 갭 행 준비에서 난다).
   운영의 승인 표에는 갭 행이 있다 — 같은 대조를 운영 전체로 도는 `engineApprovalSwitchPglite` 는 초록이다.

## 6. 해 보다 고친 것

- HC10401 x401 의 두 유형(matrix-from-formula · piecewise-entries-sum)은 조건에 식의 글로 만든 함수가 든다. `pin-x1` 이 조건을
  JSON 으로 적다 멈췄다(«Unsupported canonical value»). `More.revive` 를 더해 얼린 조건(JSON — 함수가 null)을 읽을 때 식의
  글에서 함수를 되살린다. 문항은 그대로다 — `pin-x1` 이 얼린 값으로 다시 만들어 73묶음 모두 행이 같았다(moved 0).
- 공개 명부 짓기가 «생성 결과가 달라졌습니다»로 멈춘 것: 위 2절 `x06published.ts`.

## 7. 시험

python 3.10(`ship/bin`)을 앞에 두고 `heavy.py` 로 하나씩. 타입 검사 0.

- 초록: 고등 문항 단위 26파일 2,332(새 `highWithheld` · `highEngineEntries` · `highPublishedPins` · `highExpansionPins` ·
  `highExpansion` · `highCubicRootItems` · `highIndeterminateItems` · `highReasoningRegistry` · `PrintCheck` …) ·
  `highItemsReleasePglite` 157 · `highItemsSwap*` 셋 · `highItemsAdoptionPglite` · `engineApprovalSwitchPglite` 59 ·
  `highReasoningAdoptionPglite`.
- 이 일 전부터 빨강(HEAD `7707c8637` 에서 같은 빨강을 한 번 보고 멈춤): `PrintCheckTriage` 셋(`listening-practice-exam-homework`
  판정 칸 없음) · `highItemsX1Pglite` 둘(5절 4 — 갭 375행) · `textbookLectureRender`(그림 엔진 입력과 SVG 다름).
- `highExpansion` 은 통과 커밋 자신의 시험에서도 빨갛던 것을 이름 목록으로 묶었다(총괄 확인 — 다음 고침 묶음):
  HC10208 변조 4 · HC10301 변조 24(`fixtures/highExpansionPassedIdle.json`) · HC10219 · HC10220 정답 자리 셋 ·
  HC10301 갈래 같은 답 둘. 목록 밖의 것이 새로 나거나 목록의 것이 고쳐지면 빨갛다.
- 남은 행은 뺀 전 명부와 외부 ID · 행 지문 · 차례까지 같다 — 덤프 대조(1절)는 뺀 전 명부로 했고 그 결과가 남은 행에 그대로 선다.

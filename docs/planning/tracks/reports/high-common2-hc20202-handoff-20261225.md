# HC20202 원소의 개수에 따른 집합의 분류 — 인계 (2026-12-25)

가지 `BIGSHOL/bank-high-common2-hc20201-20204`. 코드는 `src/lib/examStudy/families/high/common2/HC20202/`,
시험은 `src/__tests__/unit/highSetsHC20202.test.ts`(32개). 설계는 `docs/planning/tracks/reports/high-common2-design-20201-20204.md`
(커밋 `c4b5602ee` 판 — 이 가지에는 없다) 4절과 8절.

## 지금 수

- `courseChecks.ts 공통수학2 HC20202`: **31유형 · 280문항 · 결함 없음**(재검토 HC20202a 1회차 뒤 — 아래 절). 처음 지은 판은 303문항(바라는 수 300). 서술형 88문항(묶음 9 전 기준) 모두 별책 228.6mm 이하 —
  가장 큰 것 sum-of-counts-by-discriminant 186.3mm, equal-counts-two-quadratics 177.4mm.
- 묶음 커밋: 1~4 `1b486ee54` `f25616988` `6a9fa51db` `75a439f08` · 5 `e622bcdc1` · 6 `8055fdebb` · 7 `794ab4b08` · 기반 합침 `821dabd3b` ·
  8 `6fffa43c6`(equal-counts-two-quadratics) · 9 `cc37b8034`(lattice-diamond-count · power-remainder-set).
- 열에 못 미친 유형: finite-infinite-empty 9/10 · venn-count 8/10(오답 넷이 안 서는 칸 배치가 많고 겹친 칸 «A,B»에 글자 자리가 없는 배치가 빠진다) ·
  count-operation-set 8/10 · sum-of-counts-by-discriminant 9/10 · equal-counts-two-quadratics 9/10(두 식 (m, w)마다 한 문항).

## 총괄의 고침

- 한 것 — 서술형 높이 228.6mm(msg_4ce2284be3c2): 새 서술형을 올릴 때마다 쟀고 넘는 것 0.
- 한 것 — 공집합 기호 뒤의 조사(msg_84e21c3c8476): `2eb8d4d29` 를 `--no-ff` 로 합침(`821dabd3b`). 합치기 전후 행 274를 맞대어 바뀐 문항 0
  (이 차시의 ∅ 54곳은 모두 조사 없이 끝난다).
- 남은 것 — 없다.

## 재검토 HC20202a 의 반영 (fix202a)

1회차 — 앞 절반(1 ~ 154 번, 결정 1 ~ 12 · 붙임 1). 303 → 280문항.

- 오답 설명은 «적힌 실수 하나를 모든 줄에 끝까지 적용하면 그 보기»여야 한다(결정 2): finite-infinite-empty · bounded-but-infinite ·
  empty-linear-param 의 `audit` 이 실수마다 이름을 두고 다시 판정한다(같은 이름의 실수를 하는 줄은 함께 뒤집혀야 한다 ·
  서로 반대인 두 규칙을 한 오답에 쓰지 않는다).
- 겹침을 지운 유형은 남길 열을 `each` 에 적어 두었다 — 앞 유형이 바뀌면 차시 전체의 정답 번호 고르기가 움직여 통과한 문항이
  바뀌기 때문이다. count-traps 는 고른 원래 목록을 `countTrapsAll()` 로 내보내 시험이 전부 본다.
- 유형마다 수: bounded-but-infinite 10 → 6(58 대신 59 를 남겨 묻는 것을 셋씩) · empty-linear-param 10 → 6(정답 넷 —
  세 줄의 a 가 모두 다르면서 줄마다 오답이 서는 값의 차례가 넷뿐이다) · sumset-count-letter 10 → 4 · finite-by-leading-coefficient
  10 → 5(−2x 의 식은 «k = 0 을 빠뜨림»과 «유한인 k 의 개수»가 늘 같아 못 쓴다) · finite-infinite-empty 9 → 7.
- 결정과 다르게 한 것: finite-by-coefficient 의 빈자리에 권고의 «(a−7)x ≥ 3» 꼴을 못 넣었다 — 답이 늘 p 라 발문의 수와 같아 공용
  고르기가 거른다. 대신 «≤ 이고 q 가 음수»(0·x 가 거짓) 꼴을 우변과 상한을 바꾸어 넷 넣었다(a = p 를 빠뜨려도 맞는 문항 10 중 5).
- 이 회차에 덩달아 바뀐 것: abs-equation-counts 둘(차시 전체의 정답 번호 고르기가 움직였다) — 2회차의 결정 15 가 그 유형을 고친다.

## 설계에서 안 지은 것 · 짓다 만 파일

- 설계 4절 · 8절의 29유형(M3 gauss-solution-set 뺌)을 모두 지었다. 설계 밖으로 단답 둘을 더했다: lattice-diamond-count(응용) ·
  power-remainder-set(심화하). 파일 머리의 «B9 · B10»은 설계 표의 번호가 아니라 이 차시에서 붙인 이름이다.
- 짓다 만 파일 없음. 더 지을 때는 열에 못 미친 위 다섯을 먼저 본다.

## 주의할 점

- 조사: `\}$` 바로 뒤의 바뀌는 조사(라 · 가 · 를 · 와)는 `fitJosa` 가 못 고친다 — «에 대하여» · «의»처럼 고정 조사로 쓰거나 문장을 바꾼다.
  `$a<1$라야` 처럼 수 뒤의 «라야»도 안 고쳐진다.
- 조건제시법 안에서 빈칸(@) 바로 뒤에 `,\ xy\ne 0` 같은 조건을 이으면 기계가 수식을 못 읽는다 — 조건을 빈칸 앞에 둔다.
  한 집합 안의 «…≤0,\ …<0» 은 이중부등식 검사에 걸린다 — 부등식마다 `$…$` 를 따로.
- 변조 시험: 답이 정수뿐이거나 부호 대칭이면 수를 바꿔도 통과한다 — 빈칸의 식을 `parse` 한 사실(`../../../reasoning/high/equivalence`)이나
  `eq("r_{1}", …)` 같은 이름 붙은 사실을 넣는다. `eq` 는 «이름=값»이 따로 된 `$…$` 하나로 글에 있어야 찾는다.
- 객관식 보기는 작은 수부터 놓여 정답 번호가 «정답보다 작은 오답의 수»가 된다 — `rankedWrongs`(같은 폴더 `pick.ts`)로 번호를 돌린다.
- 타입 검사는 BigInt 낱말(`1n`)을 받지 않는다 — `BigInt(k)` 로 쓴다.
- 확장 상한: 갈래마다 count 의 절반, 같은 답은 셋째. 한 갈래만 많으면 수가 줄어든다(power-remainder-set 은 m 을 24 까지 넓혀 «되풀이 밖의 나머지» 갈래를 채웠다).

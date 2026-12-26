# HC20205 여집합과 차집합 — 인계 (2026-12-25)

가지 `chrismathone/bank-high-common2-base-20261224`. 폴더 `src/lib/examStudy/families/high/common2/HC20205/`. 설계는 d205(총괄 보관)를 따랐다. 첫 판은 가지 `chrismathone/bank-high-common2-hc20203-20261224` 의 `3ed3aabd5`(275문항)다.

## 지금 상태
- 30유형 262문항이다. 차시 검사에 흠이 없고, `highCourseItems` 의 HC20205 시험도 통과한다.
- 서술형 63문항은 모두 228.6mm 안이다. 가장 큰 것은 185.8mm(difference-two-conditions)다.
- 덜 찬 유형은 열이다.
  - 2~6: equivalent-conditions 2, venn-shade-two 4, difference-two-conditions 5, complement-pair-rule-count 5, three-set-conditions 6.
  - 7~9: venn-shade-three 7, venn-region-sum 8, difference-empty-letters 8, difference-letters-cases 8, complement-by-pairing 9.
- 판단이 다른 갈래가 없어 더 채우지 않았다.
- 설계의 T2 는 n(X)=n(A) 조합 하나로 끝나서 뺐다.
- 검토를 지난 문항을 그대로 두려고 여러 유형의 `each()` 가 그 조건을 앞에 두거나 그 열만 낸다. 이런 유형의 범위를 넓히려면 남긴 문항이 그대로인지 먼저 맞대어 본다.
  - 객관식은 차시 전체의 정답 번호 셈(`places`)으로 고른다. 앞 유형의 정답 번호가 바뀌면 뒤 유형의 고름도 바뀐다. 그래서 clipped-complement-size 는 옛 열만 낸다.

## 총괄 재검토(HC20205b) — 열 가지를 반영했다
번호는 재검토(273문항 판)의 번호다.
- 1 · 7 difference-two-conditions(269~273): 발문에 «n(A)=n(B)=3» 을 넣었다. 원소가 둘이 되는 풀이는 없애고, 기준 3 의 볼 증거에 버린 값에서 어긋나는 원소를 적었다. 다섯 문항과 답은 그대로이고 유형 안의 차례만 바뀌었다.
- 2 · 3 equivalent-conditions(185~194): 188 · 194 만 둔다. 갈래는 «포함관계를 뜻함 / 서로소를 뜻함» 이다. 오답 설명은 «…에서 어긋나는 칸이 비어 있음을 놓쳤다».
- 4 three-set-conditions(250~258):
  - 조건 셋(A∩B=∅, A∪B=U, A∩C=∅)을 더했다. 집합 하나를 ∅ 이나 U 로 만드는 조건 짝은 거른다.
  - 조건 하나로 옳은 진술의 오답 설명은 «조건 X 로 어긋나는 칸이 비어 있음을 놓쳤다» 이다.
  - 같은 판단은 세 집합의 자리 바꿈과 여집합 바꿈 마흔여덟 가지로 가린다.
  - 250 · 251 · 254 · 256 은 발문이 같다. 252 는 250 을 A→C, B→Bᶜ, C→A 로 옮긴 것이라 뺐다. 253 · 255 · 257 · 258 은 남긴 것과 겹쳐 빠졌다. 새 문항이 둘이다.
- 5 recover-from-regions(157~166): 갈래 1 은 «A∩B 의 모든 원소의 합»을 묻는다. A∩B 가 같은 것, (A∪B)ᶜ 와 B−A 가 같은 것은 하나만 둔다. 갈래 0 의 다섯은 그대로다.
- 6 겹침 짝:
  - 69~78: 짝마다 하나를 바꿨다. 남긴 여섯이 옛 범위의 n(A) · n(A∩B) 를 다 써서 k 8 · 12 로 넓혔다. 60 만 약수가 열둘이다.
  - 49 · 52 · 56: 52 · 56 을 «B 는 짝수» 인 꼴로 바꿨다(꼴 4, «배수 · 짝수»).
  - 12: 끝수를 8 에서 12 로 바꿨다. 37: U 를 36 의 약수로 바꿨다.
- 7 167~174 · 235~244: 기준 3 의 볼 증거는 «a=버린 값 일 때 어긋나는 원소 · 남는 값 a=…» 이다.
- 8 225~234: 기준 2 의 만점 문장과 볼 증거에 등호를 넣거나 빼는 까닭을 적었다.
- 9 259~268: 기준 1 에 거꾸로 방향(A⊂B 이면 Aᶜ∪B=U)을 한 문장 더했다.
- 10 difference-equals-a-interval(A−B=A): HC20204 disjoint-interval 의 열 문항과 이차식이나 B 가 같은 문항이 없다. 바꾸지 않았다.

## 총괄 첫 검토(fix205a) — 22가지를 모두 반영했다
번호는 첫 판의 검토 번호다.
- 1~10 complement-roster · 11~20 difference-roster · 21~30 same-set-expression · 31~40 complement-sum · 41~48 venn-region-sum
- 49~58 complement-difference-explain · 59~68 difference-given-letter · 69~72 venn-shade-two · 73~82 complement-given-letter · 83~92 complement-interval-count
- 93~100 difference-empty-letters · 101~110 difference-equals-a-interval · 111~120 fixed-excluded-count-explain · 121~130 inside-difference-count · 131~137 venn-shade-three
- 138~146 complement-by-pairing · 147~156 complement-cap-empty-interval · 157~166 recover-from-regions · 167~174 difference-letters-cases · 175~184 clipped-complement-size
- 185~194 equivalent-conditions · 195~204 difference-fixed-size · 205~214 outside-b-size · 215~224 complement-interval-subset · 225~234 complement-letters-cases
- 235~239 complement-pair-rule-count · 240~249 three-set-conditions · 250~259 pairs-difference-count · 260~269 complement-union-cases · 270~275 difference-two-conditions

통과한 문항은 앞 판과 맞대어 글자까지 같다: 21~30, 138~141, 143~156, 195~214, 235~239.

각 유형을 고친 내용:
- 개수 공식: 49~58 기준 2 의 허용 풀이는 원소를 하나씩 세는 말이다. 175~184 는 A 가 다 드는 경우와 잘리는 경우마다 A 밖의 정수를 센다(«-8+a» 도 없앴다). 250~259 는 «A 의 원소는 A 에만 속하는 d 개와 B 에서 고른 원소»로 센다.
- 흔한 오류의 값: 167~174 · 225~234 · 270~275 기준 2 의 값은 적힌 실수를 끝까지 적용한 함수에서 나온다. 해가 없으면 «맞는 값이 없다»로 쓴다. 215~224 의 «답 0» 도 «맞는 값이 없다»로 바꿨다.
- <보기> 185~194 · 240~249:
  - 지역 부품 `boxes.ts`(공용 `kit.ts` 의 `boxed` 는 그대로다)를 쓴다. 오답 설명에 그 번호가 되는 데 필요한 잘못을 모두 적는다.
  - 만드는 곳(`audit`)에서 그 잘못을 세 진술에 적용해 그 번호가 되는지 시험한다.
  - 판단(칸으로 본 뜻)마다 문항을 둘까지 둔다. 같은 뜻의 진술 짝과 조건을 옮긴 진술은 거른다.
  - 집합 하나를 U 로 놓았을 때 보기가 정답 하나만 남는 문항도 거른다.
  - 185~194 는 판단이 모자라 진술 셋(A∪B=U, Aᶜ⊂B, Bᶜ⊂A)을 더했다. 그래서 186·188 도 오답 설명이 바뀌었다.
- 157~166: 갈래 1 은 A 의 원소의 합을 묻는다(B 를 물으면 B−A 가 쓸모없다). A 와 B 를 바꾸어 읽은 값과 같은 답은 거른다. 칸의 원소 수가 같은 문항은 하나만 둔다.
- 50·54(A−B=A), 63·80(같은 식), 64(되넣지 않은 값을 보기에 넣었다), 109(반지름 1 실수)를 거르거나 바꿨다. 59~68 에는 정답이 ⑤ 인 문항이 있다.
- 111~120: 넣는 것과 빼는 것을 바꾼 값을 거른다. 그래서 n 13~14 후보를 더했다.
- 121~130: n² 으로 센 값과 B−X=B 를 거꾸로 읽은 값을 거른다.
- 난도: venn-shade-three 와 inside-difference-count 는 응용으로, pairs-difference-count 는 심화중으로 내렸다.
- 서술형 일곱 유형의 기준 4 증거: «셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다».
- 만점 문장의 까닭(14), 허용 풀이(15), 270~275 의 a+b=b+v 대응 버리기와 «A 의 원소가 둘이면» 한 줄(16), 증거(17)를 넣었다.
- 270~275 는 이차식 a²−a−(t²−t)=0 의 t 마다 한 문항이다. t=5, 6 이 들도록 v 를 −30 ~ 30 으로 넓혔다. 나온 것은 다섯 문항이다.
- 발문: «실수 전체의 집합을 전체집합 U 라 하고», «모든 순서쌍 (a, b)에 대하여 a+b 의 값을 모두 더한 값», «양의 약수 · 양의 배수».
- 20(∪, ∩ 뒤 조사): 공용 `fitJosa` 는 `\cup`·`\cap` 의 끝을 «p» 로 읽는다. 그래서 «과/을» 을 쓰면 «와/를» 로 바뀐다. 공용 파일은 그대로 두고 «$\cup$ 기호와 $\cap$ 기호를» 로 썼다.
- 101~110 은 HC20204 의 disjoint-interval(A7)과 끝과 등호의 판단이 같다. 남는 판단은 A−B=A ⇔ A∩B=∅ 의 번역이다. 유형은 두고 109 만 바꿨다. 총괄은 유형을 두기로 했다(재검토 10).

## 주의할 점
- ∅ 와 집합 기호 뒤의 조사(«$B=\{…\}$가»)는 조사 맞추기가 못 정해 던진다. «에 대하여 … 일 때»로 돌려 쓴다.
- `\cup`·`\cap` 바로 뒤의 조사는 «와/를» 로 굳는다. «기호와» 처럼 낱말을 사이에 둔다.
- 채점 줄과 흔한 오류의 글에는 수식 밖 맨 숫자를 쓰지 않는다(«0점» 은 «$0$점»).
- 채점 줄의 사실은 관계 기호로 나눈 조각과 같아야 한다. 원소나열의 끝 원소는 «$1$, $3$» 꼴로 따로 쓴다.
- 유형마다 갈래가 하나면 다섯 문항에서 멈춘다(갈래 하나에 절반까지만 뽑는다).

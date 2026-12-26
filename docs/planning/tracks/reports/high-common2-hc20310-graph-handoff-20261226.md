# 공통수학2 HC20310 유리함수의 그래프 추가 여덟 문항 인계

기존 60문항에 단답형 두 유형을 더해 68문항이다. 유형표의 번호와 그림 파일은 아래 순서다. 초안은 엔진에서 섞은 순서로 저장했다.

|번호|갈래|점근선의 교점|표시점|검산|정답|그림|
|---|---|---|---|---|---|---|
|1|부호|(3,4)|(0,2)|a+c=1, b=−6, ac−b=−6|양수, 음수, 음수|coefficient-view-1.png|
|2|부호|(−5,−2)|(0,−4)|a+c=3, b=−20, ac−b=10|양수, 음수, 양수|coefficient-view-3.png|
|3|대소|(2,−3)|(4,−5)|(a,b,c)=(−3,2,−2)|a<c<b|coefficient-view-2.png|
|4|대소|(5,2)|(7,6)|(a,b,c)=(2,−2,−5)|c<b<a|coefficient-view-4.png|
|5|곱|(2,3)|(6,5)|3과 7|10|height-exceptions-1.png|
|6|곱|(−3,−2)|(−5,3)|−2와 −4|−6|height-exceptions-3.png|
|7|몫|(2,−3)|(5,−5)|−3과 −6|−9|height-exceptions-2.png|
|8|몫|(−3,2)|(−5,−4)|2와 4|6|height-exceptions-4.png|

## 유형표에서 바꾼 곳

1번과 2번의 점근선과 절편을 바꾸고 4번은 같은 곡선의 반대편에 점을 찍었다. 1번과 2번에서 b 대신 나머지를 쓰면 각각 둘째 부호가 양수, 셋째 식이 0이 된다. 3번과 4번의 b를 나머지로 읽으면 각각 b<a<c, c<a<b가 된다. 점의 좌표를 바로 옆에 붙여 눈금과 점선의 짝이 분명하게 보이도록 했다. 5~8번은 곱과 몫에서 제외할 수를 각각 풀이에 명시했다. 두 높이 중 하나만 찾은 오답은 위 표의 검산 두 수 중 하나다.

검산에서는 그림의 세로와 가로 눈금과 인쇄한 좌표를 읽고 분모가 x+c인 일차식에 대입한다. 곱과 몫은 (a−m)x+b−mc=0이 일차가 아닌 경우와 그 근이 발문에 있는 수인 경우를 따로 계산한다. 원식에서 금지된 수를 지운 뒤 근의 개수를 세었다.

## 합칠 때

58632a0ef의 차시 명부에 다음 두 줄을 더하고, specs 안에서 sameBranch 다음에 두 항목을 넣는다.

```ts
import { coefficientView } from "./coefficient-view";
import { heightExceptions } from "./height-exceptions";
```

```ts
    sameBranch,
    coefficientView,
    heightExceptions,
```

점근선은 공용 옮긴 반비례 그림과 점선을 썼고 두 축의 눈금 길이를 맞췄다. 공용 변경은 8a3fa296b, 3c38aa8de, 931483d79 순으로 받았다. 저작 커밋은 91b089f6f와 8bc55eff5이다.

## 합친 판에서 확인한 결과

저장소 밖에 58632a0ef를 풀고 공용 그림 세 커밋과 위 두 유형을 얹었다. 초안 68개의 식별자가 68개이고 발문도 68개다. 기존 문항의 식별자, 발문, 답, 해설, 그림은 60개 전부 일치한다. 세부 기록도 생성기의 명부 판 번호(manifestVersion)가 바뀐 42건을 제외하면 전부 같다.

- highCourseItems의 HC20310 시험 14개가 변조까지 통과했다.
- highGraphHC20310의 여덟 문항에서 정답과 해설의 수, 좌표 이름표, 두 가지의 부호, 눈금을 대조했다. highNativePlot 시험 8개와 차시 파일 및 시험의 타입 검사도 통과했다.
- 최종 초안에 든 그림 여덟 개를 각각 PNG로 뽑아 두 가지, 두 점선, 좌표와 원점, 눈금과 곡선 사이를 눈으로 확인했다.

## 검토 자료

- 새 여덟 문항의 초안은 `/private/tmp/claude-501/s/659267445752/scratchpad/cxsets/HC20310/HC20310-8.json`에 있다.
- 발문과 정답, 풀이는 `/private/tmp/claude-501/s/659267445752/scratchpad/cxsets/HC20310/발문.md`에 있다.
- 그림 여덟 장은 `/private/tmp/claude-501/s/659267445752/scratchpad/cxsets/HC20310/plots/`에 있다.
- 기존 60개와 합친 68개는 각각 `/private/tmp/claude-501/s/659267445752/scratchpad/cxsets/HC20310/old/HC20310.json`, `/private/tmp/claude-501/s/659267445752/scratchpad/cxsets/HC20310/new/HC20310.json`에 있다.

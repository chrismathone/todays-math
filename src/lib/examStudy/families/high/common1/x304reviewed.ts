/**
 * HC10304 확장 판의 조건을 검토받은 것으로 묶는다(6b675296f 의 147문항 검토 뒤 — `x303reviewed.ts`와 같은 틀).
 *
 * 늘린 판은 유형마다 조건 후보를 차례로 세어 앞에서부터 고르고, 보기의 정답 자리는 차시 전체를 보고 맞춘다. 그래서
 * 한 유형의 문항을 바꾸면 뒤에 고르는 유형의 정답 자리와 조건까지 바뀐다. 각 유형은 아래 목록 안에서만 고른다.
 * 목록은 6b675296f 가 고른 조건 그대로이고, 검토가 빼라 한 것은 지웠으며, 바꾸라 한 것만 새 조건을 더하고 그 까닭을
 * 줄에 적었다.
 */
import type { HighExpansion, HighSpec, More } from "../spec";

const REVIEWED: Readonly<Record<string, readonly string[]>> = {
  /* ── 공개한 유형을 늘린 것 ── */
  // 검토 2 ~ 4(공개한 판과 묶음의 크기가 같고 나누기만 · 나누어 주기만 다름)를 바꾸려 했으나, 검산 한도(12권) 안에
  // 남는 크기는 (2, 3, 7) · (2, 4, 6)뿐이고 공개한 판이 «나누기만»을 셋 써서 갈래 절반을 지키면 «나누어 줌» 하나만 남는다.
  "books-into-unequal-bundles": ["[2,4,6,true,4]"],
  "rooms-for-equal-groups": ["[12,4,3]", "[10,2,5]", "[12,3,4]"],
  "equal-teams-why-divide": [
    "[10,5,2]",
    "[12,6,2]",
    "[6,3,2]",
    "[8,2,4]",
    "[4,2,2]",
  ],
  "rooms-of-different-sizes": ["[3,4]", "[2,5]", "[8,2]"],
  "hand-out-with-two-equal-shares": ["[6,2,5]", "[1,4,1]", "[5,2,2]"],
  // 검토 45(조 둘에서 두 학생이 서로 다른 조 = 공개한 «두 반장이 서로 다른 조» [8,4,2])를 [12,3,4] 서로 다른 조로 바꾸었다.
  // 둘째 검토 42([12,3,4] 서로 다른 조 — 풀이가 44 [12,3,4] 같은 조의 풀이를 품는다)를, 두 친구 유형의 공개 · 늘린
  // 판이 쓰지 않은 인원 [8,2,4] 서로 다른 조로 바꾸었다.
  "two-friends-same-or-apart": [
    "[10,2,5,true,1]",
    "[6,3,2,false,2]",
    "[12,4,3,true,5]",
    "[12,3,4,false,3]",
    "[8,2,4,true,4]",
  ],
  "choose-then-split-two-teams": ["[7,3]", "[8,2]", "[11,4]", "[5,2]", "[8,3]"],
  "two-unequal-groups-apart": ["[5,6]"],
  "groups-and-captains": ["[6,2,3,4]"],
  "events-for-players-apart": ["[12,3,4,5]"],
  "hand-out-so-everyone-gets": ["[6,2]", "[5,3]", "[4,2]"],
  "pair-together-with-two-equal-groups": ["[4,3]", "[7,3]"],
  "two-groups-at-least-t": [
    "[12,2,true,5]",
    "[11,3,false,3]",
    "[8,2,true,4]",
    "[8,3,false,1]",
    "[10,3,true,5]",
  ],
  "pair-together-third-apart": [
    "[15,5,3,true]",
    "[12,3,4,false]",
    "[12,4,3,true]",
  ],
  // 검토 94 · 96(나누는 방법 열셋 · 열하나) · 95(하나뿐) · 98(모두 두 조 — 늘린 «두 조로 나누기» [8,3]과 같은 셈)을
  // 나누는 방법이 둘 이상 일곱 이하인 조건으로 바꾸었다. 그런 조건이 셋만 남아 셋이다(97 [9,2]는 그대로).
  "groups-of-at-least-t": ["[9,2]", "[10,4]", "[9,3]"],
  // 둘째 검토 96([2,3] 남학생 4명 · 여학생 6명 = 공개 [3,2]의 남녀를 맞바꾼 것)을 뺐다. 남녀를 바꾼 것까지 공개 · 늘린
  // 판이 쓰지 않은 조건은 [1,1] · [1,3] · [3,1] · [6,1]뿐인데, 남학생 2명([1,·])이면 공개 판의 흔한 오류
  // «${}_{2}\mathrm{P}_{1}\div 2=1$»이 정답의 중간값과 같아 만들 수 없고, [3,1] · [6,1]은 «남학생이 더 많음»이라 그
  // 갈래가 절반을 넘는다(공개 셋 · 늘린 둘). 그래서 같은 갈래에서 공개 [4,1]과 가까운 95([5,1])도 빼고 셋을 둔다.
  "two-groups-same-makeup": ["[2,4]", "[3,3]", "[5,2]"],
  // 검토 125 · 127(같은 인원에서 «적어도 두 명»과 «모두 다른 조» — 한쪽이 전체에서 다른 쪽을 뺀 것)과 130 · 공개
  // [4,3,0](같은 까닭)에서 늘린 쪽 [4,3,1] · [5,3,0]을 바꾸었다.
  "three-friends-in-groups": [
    "[2,4,1,2]",
    "[6,2,0,3]",
    "[4,2,2,4]",
    "[2,3,0,3]",
    "[5,3,1,2]",
    "[2,3,2,5]",
    "[4,2,1,1]",
    "[5,2,0,1]",
  ],
  "couples-into-pairs": ["[3,true]"],
  "exactly-one-boy-pair": ["[3,9]"],
  "girl-in-every-group": [
    "[3,3,3,2]",
    "[7,5,4,3]",
    "[3,6,3,3]",
    "[4,2,3,2]",
    "[8,4,6,2]",
  ],

  /* ── 새 구조 ── */
  // 검토 6 ~ 11(같은 판단의 다섯을 넘는 묶음): 하나를 빼면 다섯이고 두 갈래로는 절반을 지킬 수 없어 둘을 뺐다 —
  // (2, 3, 3)이 셋이던 [10,3,2]와 (2, 2, 3)이 둘이던 [9,2,3].
  "choose-three-teams-some-equal": [
    "[11,3,2,4]",
    "[11,2,5,1]",
    "[9,3,2,2]",
    "[10,2,3,3]",
  ],
  "split-then-leaders": ["[2,5]", "[6,6]", "[3,9]", "[5,5]", "[2,9]", "[4,4]"],
  "tasks-with-one-restriction": ["[2,2,3]", "[3,3,3]", "[2,2,5]", "[2,2,2]"],
  // 검토 33 ~ 38: 같은 까닭으로 둘을 뺐다 — 답이 작은 [5,2]와 선수 11명이 겹치던 [11,3].
  "choose-teams-rivals-apart": ["[11,2,1]", "[7,3,5]", "[12,3,4]", "[10,2,1]"],
  // 검토 65(조 셋에서 세 학생이 모두 다른 조 = 공개한 «반장 셋이 서로 다른 조» [12,4,3])를 세 학생이 들지 않는 조가
  // 둘인 [2,5]로 바꾸었다(응용으로 옮김).
  "three-friends-equal-groups": [
    "[3,3,true,1]",
    "[3,4,false,4]",
    "[4,3,true,2]",
    "[2,4,false,3]",
    "[3,4,true,2]",
    "[2,5,false,4]",
  ],
  "fixed-member-in-some-equal-groups": [
    "[4,2,false]",
    "[5,3,true]",
    "[7,2,false]",
    "[5,2,true]",
    "[6,2,false]",
    "[2,3,true]",
  ],
  "friends-same-named-room": ["[5,2]", "[2,4]", "[6,2]", "[2,3]"],
  "groups-all-different-sizes": ["[10,1]", "[11,2]", "[9,1]", "[12,2]"],
  "leaders-with-pair-apart": ["[3,3]", "[6,2]", "[4,3]", "[5,2]"],
  // 검토 100(학생 5명 — (3, 2) 하나, 3+1): 학생 5명을 빼고 [9]를 골랐다.
  "pair-together-in-twos-and-threes": ["[6]", "[7]", "[8]", "[9]"],
  // 검토 106 ~ 111: 같은 까닭으로 둘을 뺐다 — 답이 작은 [7,2]와 경우가 가장 긴 [12,3].
  "two-groups-any-size-apart": ["[11,3]", "[9,2]", "[8,2]", "[10,3]"],
  // 검토 117 · 120(함께 든 부부가 없는 경우 — 부부마다 2가지씩 곱하고 2로 나누기만): 그 꼴을 «적어도 한 쌍»으로 바꾸어 조건을 다시 골랐다.
  "couples-in-two-groups": [
    "[5,0,5]",
    "[4,1,4]",
    "[5,2,2]",
    "[4,0,1]",
    "[5,1,3]",
    "[6,2,4]",
  ],
  // 검토 132 ~ 137 · 136(부부 네 쌍 — 4×2): 부부 네 쌍인 둘을 뺐다(다섯은 두 갈래로 절반을 지킬 수 없다).
  "mixed-pairs-no-couple": ["[5,true]", "[6,false]", "[6,true]", "[5,false]"],
  "nested-pairs-into-groups": ["[[3,3]]", "[[3,2]]", "[[2,2]]", "[[4,2]]"],
};

const NOT_REVIEWED = "검토하지 않은 조건";
const lock = (key: string, m: More<never>): More<never> => {
  const list = REVIEWED[key];
  if (!list) return m;
  const allowed = new Set(list);
  const test = (...args: never[]) =>
    (!allowed.has(JSON.stringify(args)) && NOT_REVIEWED) ||
    (
      m.test as
        ((...a: never[]) => string | false | null | undefined) | undefined
    )?.(...args);
  return { ...m, test } as More<never>;
};

/** 늘린 판의 모든 유형(공개 유형의 `more` · 새 구조)이 위 목록 안에서만 고르게 한다. */
export function reviewed304(x: HighExpansion): HighExpansion {
  return {
    ...x,
    more: Object.fromEntries(
      Object.entries(x.more).map(([k, m]) => [k, lock(k, m)]),
    ),
    extra: x.extra.map((s): HighSpec =>
      s.more
        ? ({ ...s, more: lock(s.key, s.more as More<never>) } as HighSpec)
        : s,
    ),
  };
}

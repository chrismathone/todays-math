import type { ReasoningDifficulty } from "@/contracts/difficulty";
import { lessonTerms } from "./catalog";

type Direction = {
  concept: string;
  givens: string;
  task: string;
  distinction: string;
};

export const priorityDirections: Readonly<
  Record<string, readonly Direction[]>
> = {
  "공배수와 최소공배수": [
    {
      concept: "서로소와 최소공배수",
      givens:
        "최소공배수가 같은 두 쌍의 한 수를 주고 나머지 수가 서로소라는 조건을 덧붙인다.",
      task: "숨은 두 수를 각각 구하거나 조건을 만족하는 쌍이 없음을 설명한다.",
      distinction:
        "한 쌍에서 역산한 후보를 쓰는 활동에서 두 쌍의 공통 제약을 연결하는 활동으로 바꾼다.",
    },
    {
      concept: "소인수 지수의 최댓값",
      givens:
        "두 자연수의 최소공배수와 한 공배수를 주고, 한쪽의 소인수 기입표에서 한 지수를 지운다.",
      task: "지워진 지수가 하나로 정해지는지 설명하고, 정해지지 않으면 가능한 지수를 모두 제시한다.",
      distinction:
        "최소공배수의 값 계산과 달리 주어진 정보의 충분성을 판단한다.",
    },
  ],
  순환소수: [
    {
      concept: "순환마디와 최소 주기",
      givens:
        "비순환 부분 뒤 순환하는 소수의 두 분리 구간을 주고, 가능한 주기 길이를 제한한다.",
      task: "한 구간만 보면 가능한 주기가 다른 구간에서 탈락하는 이유를 설명하고 공통 주기를 복원한다.",
      distinction:
        "순환마디가 주어진 상태에서 자릿수를 합산하는 과제와 미지수가 다르다.",
    },
    {
      concept: "순환마디의 반복 시작 위치",
      givens:
        "같은 소수를 기록한 두 사람이 반복을 시작하는 위치를 다르게 표시한 표를 준다.",
      task: "두 표기 중 어느 것이 같은 소수를 나타내는지 판단하고 가장 짧은 순환마디와 시작 위치를 함께 설명한다.",
      distinction:
        "한 위치의 숫자나 구간 합 계산 대신 두 표기 사이의 동치성과 최소성을 다룬다.",
    },
  ],
  상자그림: [
    {
      concept: "사분위수와 중앙값의 변화",
      givens:
        "같은 상자 길이와 다른 최솟값을 가진 두 자료에 낮은 값을 하나씩 더한다. 두 자료의 중앙 쌍 일부를 준다.",
      task: "어느 자료의 제1사분위수가 유지되는지 단계별로 판단하고 상자 길이가 같다는 사실의 한계를 제시한다.",
      distinction:
        "주어진 상자 길이에서 누락 관측값을 복원하는 문항에서 자료 추가에 따른 순위 이동으로 바꾼다.",
    },
    {
      concept: "상자그림이 알려 주는 정보",
      givens:
        "같은 다섯 수 요약을 만족하는 정수 자료 두 개를 구성하도록 최댓값과 내부 빈칸을 준다.",
      task: "특정 구간의 도수가 다른 두 자료를 만들고 두 상자그림이 같음을 확인한다.",
      distinction:
        "한 자료의 사분위수 계산 대신 같은 요약을 가진 반례 두 개를 구성한다.",
    },
  ],
  "기둥의 겉넓이와 부피": [
    {
      concept: "겉넓이 보존 경계",
      givens:
        "반지름이 같은 두 원기둥을 붙인 경우와, 같은 반지름의 통로를 뚫은 경우를 비교한다.",
      task: "겉넓이가 같아지는 접합 위치나 높이 조건을 찾고 두 물체의 부피 순서를 설명한다.",
      distinction:
        "관통 후 변화량을 한 번 계산하는 문제에서 두 제작 방식이 같은 조건을 역으로 찾는 과제로 바꾼다.",
    },
  ],
  "확률의 계산": [
    {
      concept: "첫 사건에 따라 바뀌는 시행",
      givens:
        "두 번의 기회 중 첫 결과가 특정 색일 때만 추첨 대상을 바꾸는 규칙과 관측된 최종 확률을 준다.",
      task: "바꿔 넣은 색의 개수를 구하고 서로 다른 경로가 같은 관측값을 만들 수 있는지 확인한다.",
      distinction:
        "주어진 구성에서 확률을 구하는 순방향 문제와 달리 구성의 가능성과 유일성을 묻는다.",
    },
  ],
  "원과 현": [
    {
      concept: "같은 원의 현과 거리",
      givens:
        "길이가 다른 평행한 두 현과 현 사이의 거리를 주되 중심이 어느 쪽인지 숨긴다.",
      task: "중심의 위치가 정해지는지 판단하고 가능한 반지름과 위치를 모두 설명한다.",
      distinction:
        "한 현의 반길이와 중심 거리를 푸는 문제에서 두 현의 배치와 합·차 관계까지 다룬다.",
    },
  ],
  "연립방정식의 풀이의 응용": [
    {
      concept: "같은 해를 보존하는 식의 조합",
      givens:
        "두 일차방정식 중 한 식을 알려 주고 원래 두 식을 일정한 배수로 더해 얻은 식의 일차항 계수 하나를 숨긴다. 공통해의 한 좌표를 제시한다.",
      task: "숨긴 계수와 공통해를 복원하고, 똑같이 보이는 다른 조합을 택하면 원래 해를 확인할 수 없는 까닭을 설명한다.",
      distinction:
        "해의 좌표 비를 이용해 매개변수를 직접 구하는 대신 가감에서 보존되는 해와 조합의 역복원을 묻는다.",
    },
  ],
};

const usedPrototypeConcept: Readonly<Record<string, string>> = {
  순환소수: "순환마디와 최소 주기",
  상자그림: "상자그림이 알려 주는 정보",
};

const byTier: Record<
  ReasoningDifficulty,
  (concept: string, contrast: string) => Direction
> = {
  기본: (concept, contrast) => ({
    concept,
    givens: `«${concept}»의 정의를 적용할 수 있는 조건과 그중 한 조건이 빠진 자료를 한 쌍으로 제시한다.`,
    task: `두 자료에서 «${concept}»가 성립하는지 각각 판정하고 판정을 가르는 조건을 기록한다.`,
    distinction: `«${contrast}»의 풀이 절차를 따라 계산하는 형태 대신 한 조건의 유무를 판단 근거로 삼는다.`,
  }),
  응용: (concept, contrast) => ({
    concept,
    givens: `«${concept}»를 나타내는 표나 식 한 개와 그 자료를 해석한 설명을 제시한다.`,
    task: "설명에서 잘못 옮긴 조건을 찾아 고치고 고친 표현을 원래 자료에 대입해 확인한다.",
    distinction: `«${contrast}»와 겹치면 정답 수를 바꾸기 전에 주어진 표현과 검산해야 할 표현의 역할을 바꾼다.`,
  }),
  심화하: (concept, contrast) => ({
    concept,
    givens: `«${concept}»에 맞는 결과 한 개와 같은 단원의 별도 제약을 제시하고, 보통 주어지는 조건 하나를 숨긴다.`,
    task: "숨긴 조건을 역으로 찾아 두 제약을 함께 만족함을 검산하고, 해가 유일한지 설명한다.",
    distinction: `«${contrast}»에 쓰인 미지수 그대로 두고 수만 바꾸는 경우는 제외한다. 결과를 주고 그 결과를 만드는 조건을 복원한다.`,
  }),
  심화중: (concept, contrast) => ({
    concept,
    givens: `«${concept}»를 적용하는 두 자료가 한 조건을 공유하게 두고, 공통 조건이 바뀌는 경계 값을 포함한다.`,
    task: "두 경우에 모두 성립하는 범위와 한 경우에만 성립하는 범위를 구분해 빠진 경우 없이 설명한다.",
    distinction: `«${contrast}»의 단일 사례를 반복하는 형태 대신 경계 양쪽에서 풀이가 달라지는 원인을 추적한다.`,
  }),
  심화상: (concept, contrast) => ({
    concept,
    givens: `«${concept}»에 관한 관찰 결과와 경쟁하는 두 가설을 제시하되, 한 관찰만으로는 가설을 고를 수 없게 한다.`,
    task: "두 가설을 각각 만족하는 예를 구성한 뒤 가설을 구별하는 추가 조건을 정하고 충분성을 증명한다.",
    distinction: `«${contrast}»에 값을 추가하는 대신 반례 구성과 추가 조건의 충분성 판단을 요구한다.`,
  }),
};

export function gapDirections(
  lessonKey: string,
  difficulty: ReasoningDifficulty,
  existingTitles: readonly string[],
  remaining: number,
  prototypeCount: number,
) {
  if (!remaining) return [];
  const section = lessonKey.split("::")[2];
  const terms = [...new Set(lessonTerms(lessonKey).map((term) => term.term))];
  const contrast = existingTitles[0] ?? section;
  const planned =
    difficulty === "심화하" ? (priorityDirections[section] ?? []) : [];
  const usedConcept = prototypeCount
    ? usedPrototypeConcept[section]
    : undefined;
  return [
    ...planned.filter((direction) => direction.concept !== usedConcept),
    ...terms.slice(0, 3).map((term) => byTier[difficulty](term, contrast)),
  ].slice(0, Math.min(remaining, 4));
}

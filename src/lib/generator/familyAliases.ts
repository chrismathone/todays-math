/** Whole-family aliases approved in the 2026-10-18 taxonomy audit (T01–03, T05–06, T29–32).
 * These describe a solving type, never a particular numerical question or an answer format.
 * Raw family keys, codes, import keys and records stay intact.
 */
const GROUPS = [
  {
    unitId: "82399e51-340d-4165-b016-3e941e65f810",
    keys: [
      "mid:3-1|이차방정식의 풀이|06",
      "mid:중3|이차방정식의 풀이::중3|인수분해",
    ],
  },
  {
    unitId: "761fad1c-913a-45e4-9639-93b4291390fd",
    keys: [
      "mid:2-1|연립일차방정식|20",
      "mid:중2|여러 가지 연립방정식의 풀이::중2|지수법칙",
    ],
  },
  {
    unitId: "761fad1c-913a-45e4-9639-93b4291390fd",
    keys: [
      "mid:2-1|연립일차방정식|19",
      "mid:중2|여러 가지 연립방정식의 풀이::중2|순환소수의 분수 표현",
    ],
  },
  {
    unitId: "b107b8ef-1798-4878-aaaf-7bdf4eac5489",
    keys: [19, 21, 23, 25].map((n) => `mid:2-1|연립일차방정식|${n}A`),
  },
  {
    unitId: "b107b8ef-1798-4878-aaaf-7bdf4eac5489",
    keys: [20, 22, 24, 26].map((n) => `mid:2-1|연립일차방정식|${n}A`),
  },
] as const;

/**
 * 고등 보강 유형의 고친 판(공통수학1 2026-12-23 · 나머지 다섯 과목 2026-12-24): 같은 유형의 옛 판과 고친 판은 책 이름만
 * 다르고 `중단원|번호`가 같다. 고친 판은 옛 판의 객관식 · 단답형 짝으로도 쓰이므로, 따로 세면 같은 발문의 두 형식이
 * 한 시험지에 함께 나간다.
 */
const HIGH_FIRST = "high:high-gap-20261222|";
const HIGH_REVISIONS = [
  "high:high-gap-r2-20261223|",
  "high:high-gap-r2-20261224|",
];

/** Unit scope is part of the proof. An identical raw key in another unit stays independent. */
export function canonicalFamilyKey(unitId: string, familyKey: string): string {
  const key = familyKey.trim();
  const revision = HIGH_REVISIONS.find((prefix) => key.startsWith(prefix));
  if (revision) return HIGH_FIRST + key.slice(revision.length);
  return (
    GROUPS.find(
      (g) =>
        g.unitId === unitId && g.keys.some((candidate) => candidate === key),
    )?.keys[0] ?? key
  );
}

/** Expand a canonical/alias family for database predicates without rewriting stored keys. */
export function familyKeyVariants(unitId: string, familyKey: string): string[] {
  const key = familyKey.trim();
  const first = canonicalFamilyKey(unitId, key);
  if (first.startsWith(HIGH_FIRST))
    return [
      first,
      ...HIGH_REVISIONS.map(
        (prefix) => prefix + first.slice(HIGH_FIRST.length),
      ),
    ];
  const group = GROUPS.find(
    (g) => g.unitId === unitId && g.keys.some((candidate) => candidate === key),
  );
  return group ? [...group.keys] : [key];
}

import type { ArcadeCheckSource } from "./ArcadeCheckSheet";
import { monthRange } from "@/lib/calendarMonth";
import { kstDateOf } from "@/lib/kstDate";
import type { ArcadeTeacherData } from "@/contracts/mathArcade.contract";

/** 개발 화면의 지어낸 반 — DB 를 읽지 않는다. 씨앗이 같아 볼 때마다 같은 표다. */
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const CLASSES = [
  { id: id(901), name: "중1 월수반" },
  { id: id(902), name: "중2 화목반" },
];
const NAMES = "가온 나래 다솜 라온 마루 바다 새봄 아라 하늘 한결".split(" ");
const PLAYS = [
  [
    "drill",
    10,
    ["대각선에서 직사각형의 한 변 (정수)", "빗변과 직각변에서 삼각형 넓이"],
  ],
  ["truth", 10, ["피타고라스 정리는 직각삼각형에서만 선다"]],
  ["crush", null, []],
  ["example", 5, ["세 변이 직각삼각형이 되는 자연수"]],
] as const;

function roundsOf(student: number, month: string): ArcadeTeacherData["rounds"] {
  const today = kstDateOf(new Date());
  const last = Number(monthRange(month).to.slice(8));
  return Array.from({ length: last }, (_, i) => i + 1).flatMap((day) => {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    const seed = (day * 7 + student * 11) % 13;
    if (date > today || student === 6 || seed > 3 + (student % 4)) return [];
    return Array.from({ length: 1 + (seed % 3) }, (_, n) => {
      const [game, total, labels] = PLAYS[(seed + n) % PLAYS.length]!;
      const wrong = (seed + n) % 3;
      return {
        id: id(student * 100_000 + day * 100 + n),
        game,
        scope: "중2::8. 피타고라스 정리",
        level: game === "crush" ? "easy" : null,
        score: total === null ? 1200 + seed * 90 : total - wrong,
        total,
        elapsedMs: 90_000,
        playedAt: `${date}T10:0${n}:00.000Z`,
        items: labels
          .slice(0, wrong)
          .map((label) => ({ kind: label, label, right: false })),
      };
    });
  });
}

export const arcadeCheckFixture: ArcadeCheckSource = {
  sheet: async (classId, month) => ({
    today: kstDateOf(new Date()),
    month,
    classes: CLASSES,
    classId: classId ?? CLASSES[0]!.id,
    students: NAMES.map((name, i) => {
      const rounds = roundsOf(i, month);
      return {
        id: id(i),
        name,
        days: [...new Set(rounds.map((r) => r.playedAt.slice(0, 10)))].map(
          (date) => {
            const mine = rounds.filter((r) => r.playedAt.startsWith(date));
            const asked = mine.filter((r) => r.total !== null);
            return {
              date,
              rounds: mine.length,
              right: asked.reduce((n, r) => n + r.score, 0),
              asked: asked.reduce((n, r) => n + r.total!, 0),
            };
          },
        ),
      };
    }),
  }),
  student: async (studentId, _classId, month) => {
    const at = NAMES.findIndex((_, i) => id(i) === studentId);
    const rounds = roundsOf(at, month);
    const labels = new Set(rounds.flatMap((r) => r.items.map((i) => i.label)));
    return {
      student: { id: studentId, name: NAMES[at]! },
      weak: [...labels].map((label, i) => ({
        scope: "중2::8. 피타고라스 정리",
        kind: label,
        label,
        level: Math.max(1, 3 - i),
      })),
      rounds,
    };
  },
};

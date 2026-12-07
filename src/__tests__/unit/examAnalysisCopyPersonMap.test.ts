import { describe, expect, it } from "vitest";
import {
  buildMapTemplate,
  checkPersonMap,
  parseMapFile,
  type PersonMapFile,
} from "@/lib/exam-analysis/copy/personMap";
import type { RequiredLinks } from "@/lib/exam-analysis/copy/link";

const OWNER = "c00000000000000000000owner";
const TEACHER = "c0000000000000000000teacher";
const ADMIN = "c000000000000000000000admin";
const BRANCH = "becaa316-e636-42e9-9d09-08b133e0b094";
const U_OWNER = "11111111-1111-4111-8111-111111111111";
const U_TEACHER = "22222222-2222-4222-8222-222222222222";
const U_ADMIN = "33333333-3333-4333-8333-333333333333";
const U_OTHER_BRANCH = "55555555-5555-4555-8555-555555555555";

const candidates = [
  { id: U_TEACHER, role: "teacher" as const, name: "강사가" },
  { id: U_OWNER, role: "owner" as const, name: "원장가" },
  { id: U_ADMIN, role: "superAdmin" as const, name: "관리가" },
];

function template(): PersonMapFile {
  return buildMapTemplate({
    createdAt: "2026-12-07T10:00:00.000Z",
    sourceBranch: { id: "c000000000000000000000home", name: "인재원 본원" },
    targetBranch: { id: BRANCH, name: "인재원 침산" },
    people: [
      {
        mathlabId: TEACHER,
        mathlabRole: "TEACHER",
        mathlabBranch: "csganga",
        name: "선생님",
        refs: { "ExamPaper.teacherId": 2 },
        neededByDefault: true,
      },
      {
        mathlabId: ADMIN,
        mathlabRole: "SUPER_ADMIN",
        mathlabBranch: "없음",
        name: "관리자",
        refs: { "ExamPaper.teacherId": 1 },
        neededByDefault: false,
      },
      {
        mathlabId: OWNER,
        mathlabRole: "OWNER",
        mathlabBranch: "csganga",
        name: "원장",
        refs: { "ExamPaper.teacherId": 16, "ArticleCopyEvent.userId": 3 },
        neededByDefault: true,
      },
    ],
    students: [],
    candidates,
  });
}

const required = (...ids: string[]): RequiredLinks => ({
  branch: new Map(),
  person: new Map(ids.map((id) => [id, { "ExamPaper.teacherId": 1 }])),
  student: new Map(),
});

const filled = (pairs: Record<string, string | null>): PersonMapFile => {
  const file = template();
  return {
    ...file,
    people: file.people.map((p) => ({
      ...p,
      todaysMathId: pairs[p.mathlabId] ?? null,
    })),
  };
};

describe("사람 짝 표", () => {
  it("빈 틀: 사람마다 칸이 비어 있고, 시험지 수 · 후보(역할 차례) · 이름은 파일에만 있다", () => {
    const file = template();
    expect(file.kind).toBe("mathlab-user-map");
    expect(
      file.people.map((p) => [p.mathlabId, p.papers, p.todaysMathId]),
    ).toEqual([
      [OWNER, 16, null],
      [TEACHER, 2, null],
      [ADMIN, 1, null],
    ]);
    expect(file.candidates.map((c) => c.role)).toEqual([
      "owner",
      "teacher",
      "superAdmin",
    ]);
    expect(JSON.stringify(file)).toContain("원장가");
    expect(parseMapFile(JSON.stringify(file))).toEqual(file);
  });

  it("짝이 다 차면 사람 짝을 내고, 역할이 어긋나면 경고만 한다", () => {
    const result = checkPersonMap(
      filled({ [OWNER]: U_OWNER, [TEACHER]: U_ADMIN, [ADMIN]: U_ADMIN }),
      required(OWNER, TEACHER, ADMIN),
      { candidates, studentIds: new Set() },
    );
    expect(result.errors).toEqual([]);
    expect(result.unmapped).toEqual([]);
    expect(Object.fromEntries(result.person)).toEqual({
      [OWNER]: U_OWNER,
      [TEACHER]: U_ADMIN,
      [ADMIN]: U_ADMIN,
    });
    expect(result.warnings).toEqual([
      `${TEACHER}: mathlab TEACHER → 오늘의수학 superAdmin`,
      `${U_ADMIN}: mathlab 사람 2명이 한 계정으로 간다`,
    ]);
  });

  it("🔴 빈 칸 · 파일에 없는 사람은 «짝 없음»으로 센다 — 이름이나 이메일로 채우지 않는다", () => {
    const result = checkPersonMap(
      filled({ [OWNER]: U_OWNER }),
      required(OWNER, TEACHER, "c0000000000000000notinfile"),
      {
        candidates,
        studentIds: new Set(),
      },
    );
    expect(result.unmapped.map((u) => u.id)).toEqual([
      TEACHER,
      "c0000000000000000notinfile",
    ]);
    expect([...result.person.keys()]).toEqual([OWNER]);
  });

  it("🔴 후보가 아닌 계정 · uuid 가 아닌 값은 잘못으로 멈춘다", () => {
    const result = checkPersonMap(
      filled({ [OWNER]: U_OTHER_BRANCH, [TEACHER]: "원장님" }),
      required(OWNER, TEACHER),
      { candidates, studentIds: new Set() },
    );
    expect(result.errors).toEqual([
      `${OWNER}: ${U_OTHER_BRANCH} 는 인재원 침산의 계정 · 최고관리자가 아니다`,
      `${TEACHER}: todaysMathId 가 uuid 가 아니다`,
    ]);
    expect(result.person.size).toBe(0);
  });

  it("다른 파일 · 틀이 깨진 파일은 읽지 않는다", () => {
    expect(() => parseMapFile("{}")).toThrow();
    expect(() =>
      parseMapFile(JSON.stringify({ ...template(), kind: "other" })),
    ).toThrow();
  });
});

/**
 * 사람 짝 표 — mathlab 사람(시험지 주인 · 분석한 사람 · 복사 기록 …) → 오늘의수학 계정.
 *
 * 🔴 자동으로 맞추지 않는다. 도구는 빈 틀(mathlab 쪽 사람 · 인재원 침산의 후보 계정)만 만들고, 원장님이
 * `todaysMathId` 를 고른다. 이름은 고르시라고 **이 파일에만** 넣는다 — 저장소 · 보고 · 로그에는 id 와 수만.
 * 파일은 저장소 밖(예: ~/.todays-math-private/mathlab-user-map.json)에 둔다.
 */
import { z } from "zod";
import type { RefCounts, RequiredLinks } from "./link";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type CandidateRole = "owner" | "teacher" | "superAdmin";

export interface Candidate {
  readonly id: string;
  readonly role: CandidateRole;
  readonly name: string;
}

const refs = z.record(z.string(), z.number().int().nonnegative());
const entry = z.object({
  mathlabId: z.string().min(1),
  name: z.string(),
  refs,
  todaysMathId: z.string().nullable(),
});

export const personMapFileSchema = z.object({
  kind: z.literal("mathlab-user-map"),
  version: z.literal(1),
  about: z.string(),
  createdAt: z.string(),
  sourceBranch: z.object({ id: z.string(), name: z.string() }),
  targetBranch: z.object({ id: z.string(), name: z.string() }),
  people: z.array(
    entry.extend({
      mathlabRole: z.string(),
      mathlabBranch: z.string(),
      papers: z.number().int().nonnegative(),
      neededByDefault: z.boolean(),
    }),
  ),
  students: z.array(entry),
  candidates: z.array(
    z.object({
      id: z.string(),
      role: z.enum(["owner", "teacher", "superAdmin"]),
      name: z.string(),
    }),
  ),
});

export type PersonMapFile = z.infer<typeof personMapFileSchema>;

const ROLE_ORDER: Record<CandidateRole, number> = {
  owner: 0,
  teacher: 1,
  superAdmin: 2,
};
const MATHLAB_ROLE_ORDER: Record<string, number> = {
  OWNER: 0,
  MANAGER: 1,
  TEACHER: 2,
  SUPER_ADMIN: 3,
};
const papersOf = (r: RefCounts) => r["ExamPaper.teacherId"] ?? 0;

export function buildMapTemplate(input: {
  createdAt: string;
  sourceBranch: { id: string; name: string };
  targetBranch: { id: string; name: string };
  people: readonly {
    mathlabId: string;
    mathlabRole: string;
    mathlabBranch: string;
    name: string;
    refs: RefCounts;
    neededByDefault: boolean;
  }[];
  students: readonly { mathlabId: string; name: string; refs: RefCounts }[];
  candidates: readonly Candidate[];
}): PersonMapFile {
  return {
    kind: "mathlab-user-map",
    version: 1,
    about:
      "mathlab 사람 → 오늘의수학 계정 짝(기출분석 복사). people[].todaysMathId 에 candidates 의 id 를 넣는다 — 같은 사람이 아니면 비워 둔다. " +
      "neededByDefault=false 인 사람은 --include-english 같은 선택을 켤 때만 쓰인다. 이름은 이 파일에만 있다 — 저장소 · 메신저 · 로그에 옮기지 않는다.",
    createdAt: input.createdAt,
    sourceBranch: input.sourceBranch,
    targetBranch: input.targetBranch,
    people: [...input.people]
      .sort(
        (a, b) =>
          (MATHLAB_ROLE_ORDER[a.mathlabRole] ?? 9) -
            (MATHLAB_ROLE_ORDER[b.mathlabRole] ?? 9) ||
          papersOf(b.refs) - papersOf(a.refs) ||
          a.mathlabId.localeCompare(b.mathlabId),
      )
      .map((p) => ({
        mathlabId: p.mathlabId,
        mathlabRole: p.mathlabRole,
        mathlabBranch: p.mathlabBranch,
        name: p.name,
        papers: papersOf(p.refs),
        refs: p.refs,
        neededByDefault: p.neededByDefault,
        todaysMathId: null,
      })),
    students: input.students.map((s) => ({ ...s, todaysMathId: null })),
    candidates: [...input.candidates].sort(
      (a, b) =>
        ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.id.localeCompare(b.id),
    ),
  };
}

export function parseMapFile(text: string): PersonMapFile {
  return personMapFileSchema.parse(JSON.parse(text));
}

const EXPECTED_ROLE: Record<string, CandidateRole> = {
  OWNER: "owner",
  TEACHER: "teacher",
  SUPER_ADMIN: "superAdmin",
};

export interface MapCheck {
  readonly person: Map<string, string>;
  readonly student: Map<string, string>;
  /** 필요한데 짝이 빈 사람 · 학생 */
  readonly unmapped: readonly { kind: "person" | "student"; id: string }[];
  /** 짝 표가 틀렸다 — 무엇을 하든 멈춘다 */
  readonly errors: readonly string[];
  /** 멈추지 않지만 보여 드린다 */
  readonly warnings: readonly string[];
}

/**
 * 필요한 사람마다 짝을 찾는다. 후보는 대상 지점의 계정과 최고관리자(지워지지 않은 것)뿐이다.
 * 파일이 없으면 `file = null` — 다 «짝 없음»이다.
 */
export function checkPersonMap(
  file: PersonMapFile | null,
  required: RequiredLinks,
  target: { candidates: readonly Candidate[]; studentIds: ReadonlySet<string> },
): MapCheck {
  const person = new Map<string, string>();
  const student = new Map<string, string>();
  const unmapped: { kind: "person" | "student"; id: string }[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const byId = new Map(target.candidates.map((c) => [c.id, c]));
  const branchName = file?.targetBranch.name ?? "대상 지점";

  for (const id of required.person.keys()) {
    const found = file?.people.find((p) => p.mathlabId === id);
    if (!found?.todaysMathId) {
      unmapped.push({ kind: "person", id });
      continue;
    }
    const value = found.todaysMathId;
    if (!UUID.test(value)) {
      errors.push(`${id}: todaysMathId 가 uuid 가 아니다`);
      continue;
    }
    const candidate = byId.get(value);
    if (!candidate) {
      errors.push(
        `${id}: ${value} 는 ${branchName}의 계정 · 최고관리자가 아니다`,
      );
      continue;
    }
    const expected = EXPECTED_ROLE[found.mathlabRole];
    if (expected && expected !== candidate.role)
      warnings.push(
        `${id}: mathlab ${found.mathlabRole} → 오늘의수학 ${candidate.role}`,
      );
    person.set(id, value);
  }
  for (const id of required.student.keys()) {
    const found = file?.students.find((s) => s.mathlabId === id);
    if (!found?.todaysMathId) {
      unmapped.push({ kind: "student", id });
      continue;
    }
    if (
      !UUID.test(found.todaysMathId) ||
      !target.studentIds.has(found.todaysMathId)
    ) {
      errors.push(
        `${id}: 학생 ${found.todaysMathId} 가 ${branchName}의 학생이 아니다`,
      );
      continue;
    }
    student.set(id, found.todaysMathId);
  }
  const shared = new Map<string, number>();
  for (const value of person.values())
    shared.set(value, (shared.get(value) ?? 0) + 1);
  for (const [value, n] of shared)
    if (n > 1)
      warnings.push(`${value}: mathlab 사람 ${n}명이 한 계정으로 간다`);
  return { person, student, unmapped, errors, warnings };
}

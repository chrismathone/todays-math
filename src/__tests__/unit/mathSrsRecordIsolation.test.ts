// @vitest-environment node
// 전용 문항 격리 (원장님 2026-09-27 «문제은행 및 다른 곳에 포함되지 않도록»).
// 보기형 «한 걸음» 문항은 학생 복습 기록(StudentSrsState.payload)의 미션 안에만 산다.
// 그 기록을 읽거나 내보내는 길을 **지금의 목록**으로 못 박는다 — 문제은행·시험지·작업실·
// 내보내기·자동 출제 쪽에서 새로 읽기 시작하면 여기서 빨갛다.
// (B1 의 울타리는 `math-srs/quick/**` 를 가져다 쓰는 곳을, 이 시험은 «저장된 기록»을 읽는 곳을 막는다.)
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { mathSrsClassDashboardSchema } from "@/contracts/mathSrs.contract";
import {
  ANYWHERE_BLOCK,
  eatenCode,
  withoutComments,
} from "../helpers/sourceComments";

const root = join(__dirname, "../../..");
const SKIP = new Set(["node_modules", ".next", "__tests__"]);
// 이 브라우저 QA 서버도 __tests__와 같은 메모리 DB mock이다. 운영 경로 허용 목록은 넓히지 않는다.
// 교사 인사이트 평가 시험 셋(2026-10-22 · 자체 `vitest.config.mts`, `envDir:false`)도 같다 — 합성 기록을 메모리에서
// 만들 뿐 DB · 환경 파일이 없다. `mathSrsQuickFence.test.ts` 의 `TEST_HARNESSES` 와 같은 이름들이다. 이름 하나씩만.
const TEST_FIXTURES = new Set([
  "scripts/qa/math-prerequisite/server.test.ts",
  "scripts/qa/math-insight-eval/capture.test.ts",
  "scripts/qa/math-insight-eval/counterexamples.test.ts",
  "scripts/qa/math-insight-eval/guards.test.ts",
]);
function files(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap(
    (entry) =>
      entry.isDirectory()
        ? SKIP.has(entry.name)
          ? []
          : files(join(dir, entry.name))
        : /\.(tsx?|mjs|cjs|js|py|sql)$/.test(entry.name)
          ? [join(dir, entry.name)]
          : [],
  );
}
// 주석 걷기는 `helpers/sourceComments.ts` 한 곳 — 줄 주석을 먼저, 블록 주석은 줄 머리의 `/*` 에서만(까닭은 그 머리말).
// 파이썬 · SQL 도 훑으므로 `#` 줄도 주석으로 친다.
const COMMENTS = { hash: true } as const;
const sources = ["src", "scripts"]
  .flatMap(files)
  .filter((path) => !TEST_FIXTURES.has(path.replaceAll("\\", "/")))
  .map((path) => {
    const raw = readFileSync(join(root, path), "utf8");
    return {
      path: relative(root, join(root, path)).replaceAll("\\", "/"),
      raw,
      text: withoutComments(raw, COMMENTS),
    };
  });

/** 복습 기록(보기형 문항 포함)을 읽거나 학생·강사에게 내보내는 서버 모듈. */
const RECORD_MODULES = [
  "math-srs/serverStore",
  "math-srs/serverState",
  "math-srs/serverDto",
  "math-srs/serverRoutes",
  "math-srs/serverContext",
  "math-srs/replay",
  "math-srs/replayRoutes",
  "math-srs/mission",
  "math-srs/storage",
  "math-srs/dailyJourney",
  "math-srs/courseServer",
  "math-srs/courseRoutes",
  "math-srs/courseTeacherRoutes",
  "math-explorers/routes",
  "math-explorers/expedition",
  "math-explorers/expeditionStart",
  "math-explorers/expeditionJourney",
  "math-explorers/teacherRoutes", // 탐험 기록의 교사 보기(27번 문서) — 기록을 읽어 강사에게 내보낸다
];
/** 지금 그 모듈을 부르는 곳 — 학생 학습·통합 탐험·강사 기록 보기·DB 없는 QA 시뮬레이터. */
const HARNESS = "scripts/qa/srs-e5-harness/";
/**
 * 지식 지도(온톨로지) 운영 시험 묶음(2026-10-23) — `run-postgres.mjs` 가 띄운 127.0.0.1 임시 PostgreSQL
 * (`/ontology_operations_qa`)에만 붙는다. 기록 · 표에 닿는 파일은 모두 그 묶음의 `harness.ts` 에서 db 를 받고,
 * 따로 여는 연결도 그 주소(`localDatabaseUrl`)로만 연다 — 아래 «온톨로지 시험 묶음은 격리 DB 로 묶여 있다»가 지킨다.
 */
const ONTOLOGY_PG_SUITE = "scripts/qa/ontology-full-operations/";
const ALLOWED = [
  "src/lib/math-srs/",
  "src/lib/math-explorers/",
  "src/components/math-srs/",
  "src/components/math-explorers/",
  "src/lib/fading/", // «오늘의 기억» 새 앱의 학생 라우트(2026-10-06) — 본인의 기록에 새 칸만 읽고 쓴다
  // 수학 학습실 학생 화면(2026-12-23) — 로그인한 학생 본인의 기록을 읽기만 한다(지금 배우는 단원 · 길잡이). 쓰지 않는다.
  "src/lib/math-arcade/studentArcade.ts",
  "src/app/api/learn/",
  "src/app/api/classes/[id]/math-srs/",
  "src/app/api/math-srs/",
  "src/app/api/students/[id]/math-srs/",
  "scripts/qa/mobile-explorers-qa.mjs",
  "scripts/qa/star-economy/", // 원장님 2026-09-28 허용 · DB 없는 별 경제 시뮬레이터(D-144)
  // «오늘의 기억» 변이 실험기(2026-10-06) — 기록을 읽지 않는다. 변이를 걸 파일의 이름으로 저장 모듈의 길을 글로 적을 뿐이다.
  "scripts/qa/fading-mutants/",
  // 초5 SRS 로컬 실서버 하네스(2026-10-21 인수인계로 저장소에 옴) — 로컬 격리 DB(127.0.0.1:54335)에만 닿는다.
  // 아래 «하네스는 로컬 DB 로 묶여 있다» 시험이 그 묶음을 지킨다.
  HARNESS,
  // Owner-authorized aggregate-only READ ONLY comparison; it never runs student actions.
  "scripts/qa/measure-sweep-20261020.ts",
  ONTOLOGY_PG_SUITE,
  // 교사 인사이트 화면 장면 생성기(2026-10-22) — DB · 환경 파일 · 모델 호출 없음. 고정 커밋의 순수 함수만 불러 합성 기록을 만들고
  // 공개 투영만 남긴다(README). 기록 모듈의 이름은 그 커밋과 바이트를 대조할 파일 목록에 적힌다.
  "scripts/qa/math-insight-ui/generate-v2.ts",
  // 교사 인사이트 최종 원천 검토 요청서(2026-10-22) — 고정 커밋의 «소스 코드»를 `git show` 로 읽어 싣는다. 학생 기록 · DB 없음.
  "scripts/qa/math-insight-eval/freeze_final_review.py",
  // 남은 SRS 정책 확인(2026-10-22) — 합성 기록만 메모리에서 돌린다(README «No … database»). `srsRemainingPolicy.test.ts` 가 가져간다.
  "scripts/qa/srs-remaining-policy/memory.ts",
];
/**
 * 교사가 학생 한 명의 기록을 «정해진 읽기 꼴»로 보는 서버 모듈 — 2026-10-22 ~ 23 에 들어왔다.
 * 문지기(`teacherGate` · 학생 소유 · 지점)를 지난 뒤에만 저장소 모듈(`readSrsState` · `changeSrsState`)로 읽고 쓰며,
 * 내보내는 것은 투영(판 번호 · 소단원 · 횟수 · 날짜 · 문항 id)뿐이다 — 문항 글 · 보기 · 답은 싣지 않는다.
 * 문제은행 · 시험지 · 작업실 · 내보내기 · 자동 출제가 아니다. 폴더째 열지 않는다 — 이 이름들만.
 */
const TEACHER_RECORD_READERS = new Set([
  // 학생 인사이트(`/api/students/[id]/math-srs/insight` 의 몸) — 코스 근거만 투영한다(`snapshot.ts` · `v2Snapshot.ts`)
  "src/lib/math-insight/routes.ts",
  "src/lib/math-insight/v2Routes.ts",
  // 지식 지도의 «코스 계획 정하기» 행동 — 교사 승인 뒤, 교사 끝점(`courseTeacherRoutes`)과 같은 전이(`setCoursePlan`)를 같은 저장 길로
  "src/lib/math-ontology/actions/coursePlan.ts",
  "src/lib/math-ontology/actions/service.ts",
  // 지식 지도 원천 읽기 — 권한 확인과 한 트랜잭션에서 읽고(`parseSrsState`), 글 · 답은 `retainedLearning.ts` 투영 밖으로 안 나간다
  "src/lib/math-ontology/sources/database.ts",
  "src/lib/math-ontology/sources/retainedLearning.ts",
]);
// 2026-10-03 교재와 기존 학습 통합 승인: 현재 학생의 읽기·복습 시작·인증 경로만.
// 교재 원고/문제은행/내보내기에는 학습 미션을 싣지 않는다. textbook/ 전체를 허용하지 않는다.
const TEXTBOOK_STUDENT_ENTRYPOINTS = new Set([
  "src/lib/textbook/studentRead.ts",
  "src/lib/textbook/studentReview.ts",
  "src/lib/textbook/studentRoutes.ts",
]);
// 정적 import · 재수출 · 동적 import · require · QA 의 src("…ts") 까지 — 문자열 안의 경로로 잡는다.
// «/» 로 시작하는 문자열은 화면·API 주소(`/api/learn/math-srs/replay`)라 모듈 참조가 아니다.
const recordLiteral = new RegExp(
  `["'\`]([^"'\`\\n]*(?:${RECORD_MODULES.map((m) => m.replace("/", "\\/")).join("|")})(?:\\.tsx?)?)["'\`]`,
  "g",
);
const recordReference = {
  test: (text: string) =>
    [...text.matchAll(recordLiteral)].some(([, path]) => !path.startsWith("/")),
};

describe("보기형 전용 문항이 사는 기록의 격리", () => {
  it("훑는 파일이 실제로 있고, 알려진 사용처를 실제로 잡는다", () => {
    expect(sources.length).toBeGreaterThan(500);
    const found = sources.filter((s) => recordReference.test(s.text));
    expect(found.map((s) => s.path)).toEqual(
      expect.arrayContaining([
        "src/app/api/learn/math-srs/route.ts",
        "src/app/api/learn/math-srs/replay/route.ts",
        "src/app/api/classes/[id]/math-srs/route.ts",
        "scripts/qa/mobile-explorers-qa.mjs",
      ]),
    );
  });

  it("줄 주석 · 문자열 속 `/*` 가 뒤 JSDoc 까지 지우지 않는다 — 그 사이 모듈 참조가 산다", () => {
    const text = [
      "// Every `/api/**` request is fulfilled here.",
      'const glob = "preview/*.html";',
      'import { readSrsState } from "../src/lib/math-srs/serverStore";',
      "/** 네 폭으로 잰다. */",
      "readSrsState(glob);",
    ].join("\n");
    const kept = withoutComments(text, COMMENTS);
    expect(recordReference.test(kept)).toBe(true);
    expect(kept).not.toContain("네 폭으로 잰다");
    expect(kept).not.toContain("fulfilled here");
    // 옛 규칙(블록을 아무 데서나)이면 같은 글에서 참조가 사라진다 — 이 자기 시험이 그 차이를 본다.
    expect(
      recordReference.test(
        withoutComments(text, { ...COMMENTS, block: ANYWHERE_BLOCK }),
      ),
    ).toBe(false);
  });

  it("주석을 걷어도 코드 줄은 안 사라진다 — 걷는 블록 안에 import · const · function … 줄이 없다", () => {
    const eaten = sources.flatMap(({ path, raw }) =>
      eatenCode(raw, COMMENTS).map((length) => `${path} (${length}자)`),
    );
    expect(eaten).toEqual([]);
  });

  it("복습 기록 모듈을 부르는 곳은 허용 목록 안에만 있다 (문제은행·시험지·작업실·내보내기·자동 출제 없음)", () => {
    const outside = sources
      .filter((s) => recordReference.test(s.text))
      .map((s) => s.path)
      .filter(
        (path) =>
          !ALLOWED.some((prefix) => path.startsWith(prefix)) &&
          !TEXTBOOK_STUDENT_ENTRYPOINTS.has(path) &&
          !TEACHER_RECORD_READERS.has(path),
      );
    expect(outside).toEqual([]);
  });

  it("이름으로 연 교사 읽기 · QA 자리는 실제로 기록 모듈을 부른다 — 안 부르게 되면 목록에서 걷는다", () => {
    const referencing = new Set(
      sources.filter((s) => recordReference.test(s.text)).map((s) => s.path),
    );
    const named = [
      ...TEACHER_RECORD_READERS,
      ...ALLOWED.filter((entry) => /\.(tsx?|py|mjs)$/.test(entry)),
    ];
    expect(named.filter((path) => !referencing.has(path))).toEqual([]);
  });

  it("복습 기록 표를 직접 읽는 곳은 저장소 모듈 하나뿐이다", () => {
    const table = /studentSrsState|student_srs_state|StudentSrsState/;
    expect(
      sources
        .filter((s) => table.test(s.text))
        .map((s) => s.path)
        .sort(),
    ).toEqual([
      // 지식 지도 원천 목록 — 운영 모델 이름(«StudentSrsState»)을 원천 마디로 올릴 뿐 표를 읽지 않는다(DB 연결 없음)
      "scripts/ontology/census/collect.ts",
      "scripts/qa/apply-student-srs-migration.ts",
      // 온톨로지 운영 시험 묶음 — 격리 임시 DB 에 합성 기록을 만들고 읽는다(아래 «격리 DB 로 묶여 있다» 시험)
      "scripts/qa/ontology-full-operations/actions.postgres.test.ts",
      "scripts/qa/ontology-full-operations/evidence.postgres.test.ts",
      "scripts/qa/ontology-full-operations/followup.postgres.test.ts",
      "scripts/qa/ontology-full-operations/harness.ts",
      // 로컬 하네스가 test_s 의 «로컬» 기록을 비운다 — 공유 DB 에는 못 닿는다(아래 시험)
      "scripts/qa/srs-e5-harness/reset-student.ts",
      // 지식 지도 원천 읽기 — 권한 확인과 같은 트랜잭션에서 판 번호 · 수정 시각(원천 표지)까지 읽는다.
      // 저장소의 포트(`SrsStateTable`)는 수정 시각을 주지 않는다. 읽기만 한다(아래 «저장소 밖은 읽기만» 시험).
      "src/lib/math-ontology/sources/database.ts",
      // 위 읽기의 트랜잭션 형(`Pick<Prisma.TransactionClient, …>`)에 모델 이름이 적힐 뿐이다
      "src/lib/math-ontology/sources/databaseAccess.ts",
      "src/lib/math-srs/serverStore.ts",
    ]);
  });

  it("운영 코드에서 저장소 모듈 밖은 표를 읽기만 한다 — 쓰기 · 지우기는 `serverStore.ts` 의 `changeSrsState` 한 길", () => {
    const write =
      /studentSrsState\s*\.\s*(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\b|(?:insert\s+into|update|delete\s+from)\s+"?student_srs_state/i;
    expect(
      sources
        .filter(
          (s) =>
            s.path.startsWith("src/") &&
            s.path !== "src/lib/math-srs/serverStore.ts" &&
            write.test(s.text),
        )
        .map((s) => s.path),
    ).toEqual([]);
    // 자가 시험 — 쓰기 모양은 잡고 읽기 모양은 안 잡는다
    expect(write.test("await tx.studentSrsState.update({ where })")).toBe(true);
    expect(write.test('UPDATE "student_srs_state" SET')).toBe(true);
    expect(write.test("await tx.studentSrsState.findUnique({ where })")).toBe(
      false,
    );
  });

  it("하네스는 로컬 DB 로 묶여 있다 — 복습 기록에 닿는 하네스 파일은 모두 127.0.0.1:54335 가 아니면 던진다", () => {
    const table = /studentSrsState|student_srs_state|StudentSrsState/;
    const touching = sources.filter(
      (s) =>
        s.path.startsWith(HARNESS) &&
        (recordReference.test(s.text) || table.test(s.text)),
    );
    expect(touching.length).toBeGreaterThan(0);
    const unbound = touching
      .filter(
        (s) => !/127\.0\.0\.1:54335/.test(s.raw) || !/local only/.test(s.raw),
      )
      .map((s) => s.path);
    expect(unbound).toEqual([]);
  });

  it("온톨로지 시험 묶음은 격리 DB 로 묶여 있다 — harness.ts 가 127.0.0.1 · /ontology_operations_qa 가 아니면 던지고, 기록에 닿는 다른 파일은 그 db 만 쓴다", () => {
    const table = /studentSrsState|student_srs_state|StudentSrsState/;
    const suite = sources.filter((s) => s.path.startsWith(ONTOLOGY_PG_SUITE));
    const harness = suite.find(
      (s) => s.path === `${ONTOLOGY_PG_SUITE}harness.ts`,
    );
    expect(harness).toBeDefined();
    expect(harness!.text).toMatch(/hostname !== "127\.0\.0\.1"/);
    expect(harness!.text).toMatch(/pathname !== "\/ontology_operations_qa"/);
    expect(harness!.text).toMatch(
      /throw new Error\("Not an isolated local QA database"\)/,
    );
    // harness 의 db 는 그 주소 하나로만 연다 — 앱의 `@/lib/db` 는 비워 둔다
    expect(harness!.text).toMatch(
      /vi\.mock\("@\/lib\/db", \(\) => \(\{ db: \{\} \}\)\)/,
    );
    const touching = suite.filter(
      (s) =>
        s !== harness && (recordReference.test(s.text) || table.test(s.text)),
    );
    expect(touching.length).toBeGreaterThan(0);
    const opened = (text: string) =>
      text.match(/new PrismaClient\(/g)?.length ?? 0;
    const local = (text: string) =>
      text.match(
        /new PrismaClient\(\s*\{\s*datasources:\s*\{\s*db:\s*\{\s*url:\s*`?(?:\$\{)?localDatabaseUrl\b/g,
      )?.length ?? 0;
    const unbound = touching
      .filter(
        (s) =>
          !/from "\.\/harness"/.test(s.text) ||
          /from "@\/lib\/db"/.test(s.text) ||
          /DATABASE_URL/.test(s.text) ||
          opened(s.text) !== local(s.text),
      )
      .map((s) => s.path);
    expect(unbound).toEqual([]);
  });

  it("강사 반 현황 데이터는 문항 전문·보기·정답을 싣지 않는다", () => {
    const keys = new Set<string>();
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const properties = (node as { properties?: Record<string, unknown> })
        .properties;
      if (properties) Object.keys(properties).forEach((key) => keys.add(key));
      Object.values(node).forEach(walk);
    };
    walk(z.toJSONSchema(mathSrsClassDashboardSchema));
    expect(keys.has("students")).toBe(true);
    for (const content of [
      "problems",
      "prompt",
      "equation",
      "choices",
      "answerChoices",
      "answer",
      "solution",
      "hint",
    ])
      expect(keys.has(content)).toBe(false);
  });
});

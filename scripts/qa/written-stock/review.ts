import assert from "node:assert/strict";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type {
  ExamStudyDraft,
  ExamStudyVerification,
} from "@/contracts/examStudy.contract";
import { editorialSolution, grades } from "./catalog";
import { priorityDirections } from "./gaps";

type Counts = {
  before: number;
  previous: number;
  added: number;
  prototypes: number;
  secured: number;
  remaining: number;
};
type ReviewReport = {
  tag: string;
  previousTag: string;
  bankObservedAt: string;
  eligibleStatements: number;
  unclassified: number;
  generatorFamilies: number;
  casesAttempted: number;
  representativeCases: number;
  previousRechecks: { ref: string; note?: string }[];
  totals: Counts;
  summary: (Counts & { grade: string; difficulty: string; cells: number })[];
  candidates: (ExamStudyDraft & {
    id: string;
    lessonKey: string;
    grade: string;
    familyId: string;
    caseIndex: number;
    figureSvg: string | null;
    verification: ExamStudyVerification & { independentCheck?: string };
  })[];
  deficits: {
    lessonKey: string;
    difficulty: string;
    secured: number;
    remaining: number;
    nextShapes: {
      concept: string;
      givens: string;
      task: string;
      distinction: string;
    }[];
  }[];
};

export async function writeArtifact(path: string, value: string) {
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, value, { mode: 0o600, flag: "wx" });
  await rename(temp, path);
}

const fmt = (n: number) => n.toLocaleString("ko-KR");

export async function writeReview(folder: string, batch: ReviewReport) {
  const figures = resolve(folder, "figures");
  await mkdir(figures, { recursive: true });
  for (const [gradeIndex, grade] of grades.entries()) {
    const rows = batch.candidates.filter((row) => row.grade === grade);
    const contents = [
      `# ${grade} 서술형 검토 문항`,
      "",
      `검수 대기 ${fmt(rows.length)}문항`,
    ];
    for (const item of rows) {
      const {
        lessonKey,
        difficulty,
        familyId,
        caseIndex,
        content,
        answer,
        rubric,
        verification,
      } = item;
      const print = editorialSolution(item.solution);
      assert(!print.needsEdit && rubric, familyId);
      contents.push(
        "",
        `## ${lessonKey.split("::")[2]} · ${difficulty}`,
        "",
        `차시 키 \`${lessonKey}\` · \`${familyId}\` · 생성 사례 ${caseIndex}`,
        "",
        `문항 ID \`${item.id}\``,
        "",
        content,
      );
      if (item.figureSvg) {
        const name = `${item.id.split(":").at(-1)}.svg`;
        await writeArtifact(resolve(figures, name), item.figureSvg);
        contents.push("", `![문항 그림](figures/${name})`);
      }
      contents.push(
        "",
        "**정답**",
        "",
        answer,
        "",
        "**풀이**",
        "",
        print.solution,
        "",
        "**검산**",
        "",
        verification.independentCheck ??
          "문형의 독립 검증기가 발문과 필수 그림에 주어진 조건으로 정답을 다시 계산했고 서술형 채점 기준을 점검했다.",
        "",
        `**채점 기준 · ${rubric.totalPoints}점**`,
        "",
      );
      for (const criterion of rubric.criteria) {
        contents.push(`- ${criterion.points}점 · ${criterion.expected}`);
        if ("scoring" in criterion) {
          for (const part of criterion.scoring.partial)
            contents.push(`  - ${part.points}점 · ${part.condition}`);
          contents.push(`  - 0점 · ${criterion.scoring.zero}`);
          if (criterion.carryForward.fromFactKeys.length)
            contents.push(
              `  - 앞 단계 계산을 이어서 채점할 때 · ${criterion.carryForward.condition}`,
            );
        }
        contents.push(
          `  - 대체 풀이 · ${criterion.alternatives.join(" · ")}`,
          `  - 자주 나오는 오류 · ${criterion.errors.join(" · ")}`,
        );
      }
    }
    await writeArtifact(
      resolve(folder, `REVIEW-M${gradeIndex + 1}.md`),
      contents.join("\n") + "\n",
    );
  }
  const lines = [
    "# 중등 서술형 재고 · 생성기 전수 점검",
    "",
    `배치 태그 \`${batch.tag}\` · 기준 배치 \`${batch.previousTag}\``,
    "",
    `활성 생성기 ${fmt(batch.generatorFamilies)}개에서 사례 ${fmt(batch.casesAttempted)}개를 확인했다. 은행 대조에 ${fmt(batch.representativeCases)}개 숫자 정규화 대표 사례를 보냈고 출제 자격을 통과한 실제 발문 ${fmt(batch.eligibleStatements)}건을 읽기 전용으로 조회했다. 형식 미확정은 ${fmt(batch.unclassified)}건이다. 은행 조회 시각은 ${new Date(batch.bankObservedAt).toLocaleString("sv-SE", { timeZone: "Asia/Seoul" })} KST다.`,
    "",
    `첫 배치 ${fmt(batch.totals.previous)}문항을 포함해 검수 대기 문항은 **${fmt(batch.totals.secured)}개**다. 이번 순증은 **${fmt(batch.totals.added)}개**다. 기존 생성기에서 ${fmt(batch.totals.added - batch.totals.prototypes)}개를 확보했다. 운영 기준 부족분은 ${fmt(batch.totals.before)}개이며, 누적 후보가 모두 검수를 통과하면 ${fmt(batch.totals.remaining)}개가 더 필요하다.`,
    "",
    "[중1 문항](REVIEW-M1.md) · [중2 문항](REVIEW-M2.md) · [중3 문항](REVIEW-M3.md) · [차시별 확보·부족 표](DEFICITS.csv) · [후보와 출제 설계 JSON](batch.json)",
    ...(batch.totals.prototypes
      ? [
          "",
          `우선 차시에서 별도로 설계·검산한 ${fmt(batch.totals.prototypes)}문항도 순증에 포함했다. [새 문형 초안](PROTOTYPES.md)`,
        ]
      : []),
    "",
    "같은 차시의 다른 형식과 난도도 비교에 넣었다. 수치 정규화, 조건·질문 표현의 정규화, 주어진 관계·미지수·요구 추론 단서, 높은 문장 유사도를 사용했다. 은행 신호와 같은 문형에서 풀이 구조를 확인하기 어려운 추가 사례는 검토 대상으로 남겨 재고에서 뺐다. 두 표본 생성기는 설정된 시도 범위를 확인했으며 독립 풀이 근거가 없어 후보에 넣지 않았다. 발문을 크게 고쳐 쓴 동형 문제는 별도 검수가 필요하다.",
    ...batch.previousRechecks.flatMap((row) =>
      row.note ? ["", `첫 배치 재대조 · ${row.note}`] : [],
    ),
    "",
    "## 난도별 재고",
    "",
    "| 학년 | 난도 | 차시 | 운영 부족 | 이전 확보 | 이번 순증 | 순증 중 새 문형 | 누적 후보 | 검수 후 부족 |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...batch.summary.map(
      (row) =>
        `| ${row.grade} | ${row.difficulty} | ${row.cells} | ${fmt(row.before)} | ${fmt(row.previous)} | ${fmt(row.added)} | ${fmt(row.prototypes)} | ${fmt(row.secured)} | ${fmt(row.remaining)} |`,
    ),
    "",
    "## 후속 출제 설계 · 심화하 우선",
    "",
    "부족한 모든 칸의 핵심 개념, 추가로 줄 조건, 질문과 기존 문형과의 차이는 JSON의 `deficits[].nextShapes`에 넣었다. 아래는 먼저 설계할 차시다.",
  ];
  for (const section of Object.keys(priorityDirections)) {
    const cell = batch.deficits.find(
      (cell) =>
        cell.difficulty === "심화하" && cell.lessonKey.endsWith(`::${section}`),
    );
    if (!cell?.remaining) continue;
    lines.push(
      "",
      `### ${section} · ${cell.secured}개 확보 · ${cell.remaining}개 부족`,
      "",
    );
    for (const direction of cell.nextShapes.slice(0, 2))
      lines.push(
        `- ${direction.concept} · ${direction.givens} ${direction.task} ${direction.distinction}`,
      );
  }
  await writeArtifact(resolve(folder, "REVIEW.md"), lines.join("\n") + "\n");
}

export async function fixPreviousReview(folder: string) {
  const path = resolve(folder, "REVIEW.md");
  const before = await readFile(path, "utf8");
  const after = before.replace(
    /(\*\*풀이\*\*\n\n)([\s\S]*?)(?=\n\n\*\*별도 검산\*\*)/gu,
    (_, heading: string, prose: string) => {
      const print = editorialSolution(prose);
      assert(
        !print.needsEdit,
        "Previous review has an unresolved question in a solution.",
      );
      return heading + print.solution;
    },
  );
  if (after !== before) await writeArtifact(path, after);
}

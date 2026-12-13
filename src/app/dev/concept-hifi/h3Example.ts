/** ‘오늘의 개념 원장 화면 확인’의 H3 예시. 반·계정·학생·기록·주소 모두 가상이다. */
import type { ConceptLectureAdmin } from "@/contracts/conceptAdmin.contract";
import type {
  ProductionEntry,
  ProductionView,
} from "@/contracts/conceptProduction.contract";
import {
  assembleConceptBoard,
  countLectures,
  toAdminLecture,
  type AdminLectureRowLike,
  type AssembleBoardInput,
} from "@/lib/concept/adminBoard";
import { jobFor, planProduction } from "@/lib/concept/productionPlan";
import { withProduction } from "@/lib/concept/unitStatus";
import { HIFI_UNITS } from "./fixture";

const uid = (group: number, n: number) =>
  `${group}d000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const sent = "2026-12-13T00:00:00.000Z";
const published = ["J20602", "J10803", "J10804", "J30101", "J20601"];
const uploaded = [
  "J20701",
  "J20702",
  "J30301",
  "J30501",
  ...published,
  "J30601",
];
const order = [...uploaded.slice(0, 5), "J30102", "J30302", "J10105"];
const seconds: Record<string, number> = {
  J20602: 421,
  J20701: 374,
  J20702: 410,
  J30301: 437,
  J30501: 414,
  J30101: 398,
  J30102: 425,
  J10803: 339,
  J10804: 343,
  J20601: 394,
  J30601: 428,
  J30302: 446,
  J10105: 430,
};
const roster: [string, string, string, number, number, string[]][] = [
  ["중2 가온반", "내 반", "J20602", 10, 11, ["강하린", "마시우", "유다겸"]],
  ["중2 마루반", "내 반", "J20602", 8, 10, ["신우빈", "최은솔"]],
  ["중3 누리반", "내 반", "J30101", 9, 11, ["목서진"]],
  ["초5 여울반", "임소담", "E50201", 6, 9, []],
  [
    "중1 새봄반",
    "임소담",
    "J10803",
    9,
    10,
    ["진예별", "백예담", "윤지호", "고은찬"],
  ],
  ["중3 라온반", "정민후", "J30301", 7, 12, []],
  ["초4 푸른반", "정민후", "", 6, 0, []],
  ["중1 개별진도반", "임소담", "", 3, 0, []],
];

// H3에 실린 3번 그림. 실제 화면은 교재의 SVG 검사를 통과한 승인 문항만 읽는다.
const triangle = `<svg viewBox="0 0 284.372 202.326" xmlns="http://www.w3.org/2000/svg">
  <rect width="284.372" height="202.326" fill="#ffffff" />
  <g>
    <line x1="129.186" y1="34.95" x2="25.186" y2="151.226" stroke="#111111" stroke-width="1.9" />
    <line x1="129.186" y1="34.95" x2="259.186" y2="151.226" stroke="#111111" stroke-width="1.9" />
    <line x1="25.186" y1="151.226" x2="259.186" y2="151.226" stroke="#111111" stroke-width="1.9" />
    <line x1="129.186" y1="34.95" x2="129.186" y2="151.226" stroke="#111111" stroke-width="1.9" />
  </g>
  <g>
    <path d="M 121.119 43.969 L 130.138 52.035 L 138.205 43.017" fill="none" stroke="#111111" stroke-width="0.72" />
    <path d="M 129.186 139.126 L 141.286 139.126 L 141.286 151.226" fill="none" stroke="#111111" stroke-width="0.72" />
  </g>
  <g>
    <text x="129.186" y="29.602" font-family="Cambria Math, HancomEQN, Times New Roman, serif" font-size="16.8" text-anchor="middle" fill="#111111" data-px="129.186" data-py="34.95" data-mj="A"><tspan font-style="normal">A</tspan></text>
    <text x="17.603" y="164.185" font-family="Cambria Math, HancomEQN, Times New Roman, serif" font-size="16.8" text-anchor="middle" fill="#111111" data-px="25.186" data-py="151.226" data-mj="B"><tspan font-style="normal">B</tspan></text>
    <text x="266.769" y="164.185" font-family="Cambria Math, HancomEQN, Times New Roman, serif" font-size="16.8" text-anchor="middle" fill="#111111" data-px="259.186" data-py="151.226" data-mj="C"><tspan font-style="normal">C</tspan></text>
    <text x="129.186" y="167.326" font-family="Cambria Math, HancomEQN, Times New Roman, serif" font-size="16.8" text-anchor="middle" fill="#111111" data-px="129.186" data-py="151.226" data-mj="D"><tspan font-style="normal">D</tspan></text>
    <text x="53.462" y="98.464" font-family="Cambria Math, HancomEQN, Times New Roman, serif" font-size="16.8" text-anchor="middle" fill="#111111" data-px="64.186" data-py="93.088" data-mj="6 cm"><tspan font-style="normal">6 cm</tspan></text>
    <text x="142.186" y="190.326" font-family="Cambria Math, HancomEQN, Times New Roman, serif" font-size="16.8" text-anchor="middle" fill="#111111" data-px="142.186" data-py="174.226" data-mj="9 cm"><tspan font-style="normal">9 cm</tspan></text>
  </g>
</svg>`;

function linked(): Pick<ConceptLectureAdmin, "checks" | "books"> {
  const checks = [
    String.raw`$\triangle ABC$와 $\triangle DEF$에서 $\overline{AB}=6$, $\overline{BC}=9$, $\overline{CA}=12$, $\overline{DE}=4$, $\overline{EF}=6$, $\overline{FD}=8$일 때, 두 삼각형이 닮은 도형인지 알아보고 닮음 조건을 쓰시오.`,
    String.raw`$\triangle ABC$와 $\triangle DEF$에서 $\angle A=70^\circ$, $\angle B=50^\circ$, $\angle D=70^\circ$, $\angle F=60^\circ$일 때, 두 삼각형이 닮은 도형인지 알아보고 닮음 조건을 쓰시오.`,
    String.raw`$\angle A=90^\circ$인 직각삼각형 $ABC$에서 점 $D$는 꼭짓점 $A$에서 변 $BC$에 내린 수선의 발이다. $\overline{AB}=6\,\mathrm{cm}$, $\overline{BC}=9\,\mathrm{cm}$일 때, $\overline{BD}$의 길이를 구하시오.`,
  ].map((content, i) => ({
    content,
    number: i + 1,
    ...(i === 2 ? { figureSvg: triangle } : {}),
  }));
  const books = ["중등수학 중2-2", "개념 기본 중2-2", "중2-2 단원 복습"].map(
    (title, i) => {
      const page = ["28", "36", "42"][i]!;
      return {
        bookId: uid(7, i),
        editionId: uid(8, i),
        title,
        label: "학생용",
        publishedAt:
          ["2026-12-11", "2026-11-16", "2026-10-28"][i] + "T01:00:00.000Z",
        pages: [page],
        placements: [{ page, numbers: [1, 2, 3] }],
      };
    },
  );
  return { checks, books };
}

export function h3Example() {
  const byCode = new Map(HIFI_UNITS.map((u) => [u.code, u]));
  const middle = HIFI_UNITS.filter((u) => u.grade.startsWith("중"));
  const rank = (code: string) =>
    order.includes(code) ? order.indexOf(code) : order.length;
  const entries = middle
    .sort((a, b) => rank(a.code) - rank(b.code))
    .map((unit, i): ProductionEntry => {
      const code = unit.code,
        sha = (i + 1).toString(16).padStart(64, "0");
      const upload = uploaded.indexOf(code);
      return {
        lectureId: code,
        title: unit.section,
        unitCode: code,
        seconds: seconds[code] ?? 360 + i,
        videoSha256: sha,
        disclosure: "오늘 수학 개념 강의 · AI 음성으로 만든 보충 강의입니다.",
        upload:
          upload < 0
            ? null
            : {
                sha256: code === "J30501" ? "e".repeat(64) : sha,
                url: `https://www.youtube.com/watch?v=h3example${String(upload + 1).padStart(2, "0")}`,
                privacyStatus: "unlisted",
              },
      };
    });
  const anchors: Record<string, string> = {};
  const rows = [...published, "J30102", "J30301", "J30601"].map(
    (code, i): AdminLectureRowLike => {
      const e = entries.find((row) => row.unitCode === code)!;
      const id = uid(5, i);
      anchors[id] = e.videoSha256;
      const status = published.includes(code)
        ? "published"
        : code === "J30601"
          ? "archived"
          : "draft";
      return {
        id,
        unitId: byCode.get(code)!.id,
        title: e.title,
        sourceJobId: jobFor(code),
        status,
        seconds: e.seconds,
        disclosure: e.disclosure,
        sortOrder: 0,
        reviewedAt: null,
        publishedAt: status === "published" ? new Date(sent) : null,
        videoUrl: status === "draft" ? null : (e.upload?.url ?? null),
      };
    },
  );
  const plan = planProduction(
    { version: 1, generatedAt: sent, entries },
    middle.map((u) => ({ ...u, problemCodePrefix: u.code })),
    rows,
    anchors,
  );
  const production: ProductionView = {
    receivedAt: sent,
    revision: "a".repeat(64),
    rows: plan.rows.map((row) =>
      row.ready
        ? { ...row, checkCount: row.unitCode === "J20701" ? 3 : 4 }
        : row,
    ),
  };
  const units = {
    canEdit: true,
    units: withProduction(
      HIFI_UNITS.map((u) => ({ ...u, lectures: countLectures(rows, u.id) })),
      entries,
    ),
  };
  const lectures = rows.map((l): ConceptLectureAdmin => ({
    ...toAdminLecture(l),
    ...(l.videoUrl
      ? { uploadPrivacy: "unlisted" }
      : {
          productionAction:
            l.sourceJobId === jobFor("J30301") ? "attach" : "wait",
        }),
    ...(l.unitId === byCode.get("J20602")!.id ? linked() : {}),
  }));
  const classes = roster.map(([name, owner], i) => ({
    id: uid(2, i),
    name,
    grade: name.slice(0, 2),
    owner: { mine: owner === "내 반", name: owner },
  }));
  const students = roster.flatMap(([, , , total, , pending], i) =>
    Array.from({ length: total }, (_, j) => ({
      id: uid(3, i * 100 + j),
      name: pending[j] ?? `예시 학생 ${j + 1}`,
      classId: uid(2, i),
      eywaWithdrawnAt: null,
    })),
  );
  const latestProgress = roster.flatMap(([, , code, , day], i) =>
    code
      ? [
          {
            classId: uid(2, i),
            unitId: byCode.get(code)!.id,
            recordedAt: `2026-12-${String(day).padStart(2, "0")}`,
          },
        ]
      : [],
  );
  const views = roster.flatMap(([, , code, total, , pending], i) => {
    const row = rows.find(
      (l) => l.unitId === byCode.get(code)?.id && l.status === "published",
    );
    return row
      ? Array.from({ length: total - pending.length }, (_, j) => ({
          studentId: uid(3, i * 100 + j + pending.length),
          lectureId: row.id,
          completedAt: sent,
        }))
      : [];
  });
  const input: AssembleBoardInput = {
    today: "2026-12-13",
    canEdit: true,
    classes,
    students,
    latestProgress,
    views,
    lectures: rows,
    units: HIFI_UNITS,
  };
  const board = assembleConceptBoard(input);
  board.lectures = board.lectures.map((l) =>
    lectures.find((r) => r.id === l.id)!,
  );
  board.units = withProduction(board.units, entries);
  return { board, units, lectures, production };
}
export type H3Example = ReturnType<typeof h3Example>;

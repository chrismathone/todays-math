// @vitest-environment node
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { sha256 } from "@/lib/textbook/hash.server";
import { definitionText } from "@/lib/textbook/conceptRows";
import { codexRenderer } from "@/lib/textbook/publish/codexRenderer";
import { publishDeps } from "@/lib/textbook/publish/deps.server";
import { finalizePublish } from "@/lib/textbook/publish/finalize";
import { reservePublish } from "@/lib/textbook/publish/reserve";
import { runNextStep } from "@/lib/textbook/publish/step";
import { lecturePrivateFigures } from "@/lib/textbook/lectureChecks";
import { insertBankProblem, TEST_ORIGIN } from "../helpers/textbookServerWorld";
import {
  lectureWorld,
  type LectureWorld,
} from "../helpers/textbookLectureChecks";
import { fakeHash } from "../helpers/textbookPglite";

const run = process.env.TEXTBOOK_PDF_TEST === "1";
const save = process.env.TEXTBOOK_LECTURE_PROOF === "1";
const directory = ".qa-artifacts/lecture-checks";
const frequency = "m1-8-3-frequency-table";
const coordinate = "m1-4-1-coordinate",
  graph = "m1-4-3-graph";
const similar = "m2-6-2-similar-triangles",
  numberLine = "m2-2-2-solve";
const dispersion = "m3-7-1-dispersion",
  scatter = "m3-7-2-scatter";
const cases: { name: string; input: Parameters<LectureWorld["make"]> }[] = [
  { name: "중1-좌표", input: [coordinate, ["cover", "unitIntro"], 1, graph] },
  { name: "중1-도수분포표", input: [frequency, ["cover", "concepts"]] },
  { name: "중2-닮음", input: [similar, ["cover", "practice"], 2] },
  { name: "중2-수직선", input: [numberLine, ["cover", "unitIntro"]] },
  { name: "중3-통계", input: [dispersion, ["cover", "concepts"], 1, scatter] },
];
let w: LectureWorld;
beforeAll(async () => {
  if (!run) return;
  w = await lectureWorld();
  for (const id of [
    frequency,
    coordinate,
    graph,
    similar,
    numberLine,
    dispersion,
    scatter,
  ])
    await w.post(id);
  await insertBankProblem(w.pg, w.unit(similar).unitId, {
    content:
      "닮음비가 $2:3$이고 작은 도형의 대응변 길이가 $8$일 때 큰 도형의 대응변 길이를 구하시오.",
    answer: "$12$",
    solution: "$8\\times3\\div2=12$",
  });
  await insertBankProblem(w.pg, w.unit(similar).unitId, {
    content: "대응각이 두 쌍 같을 때의 닮음 조건은?",
    answer: "두 각의 크기가 각각 같은 조건",
    solution: "남은 한 각의 크기도 서로 같으므로 두 삼각형은 닮은 도형이다.",
  });
  vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
  if (save) await mkdir(directory, { recursive: true });
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await w?.pg.close();
});

async function publish(editionId: string, publicationContract: 1 | 2) {
  const deps = {
    ...publishDeps(codexRenderer),
    officialOrigin: TEST_ORIGIN,
    publicationContract,
  };
  const exchange = await w.read(editionId);
  const requestId = randomUUID();
  let job = await reservePublish(
    w.db,
    w.actor,
    editionId,
    { requestId, expectedRevision: exchange.edition.revision },
    fakeHash(requestId),
    deps,
  ).catch((error) => {
    throw new Error(JSON.stringify(error.details?.issues ?? error.message));
  });
  for (
    let i = 0;
    i < 48 && ["reserved", "rendering", "verifying"].includes(job.status);
    i++
  )
    job = await runNextStep(w.db, w.actor, editionId, requestId, deps);
  expect(job.issues.filter((entry) => entry.severity === "error")).toEqual([]);
  expect(job.status).toBe("ready");
  const done = await finalizePublish(
    w.db,
    w.actor,
    editionId,
    requestId,
    deps,
  ).catch((error) => {
    throw new Error(JSON.stringify(error.details?.issues ?? error.message));
  });
  expect(done.status).toBe("published");
  return done;
}

describe.skipIf(!run)(
  "격리 데이터베이스에서 실제 글꼴·도형·강의 코드로 발행",
  () => {
    it("기존 두 지면 발행에서도 학생용의 강의 코드와 해설판의 완성 그림을 보존한다", async () => {
      const { editionId } = await w.make(coordinate, ["cover", "unitIntro"]);
      const done = await publish(editionId, 1);
      expect(done.artifacts.some((entry) => entry.kind === "answer-pdf")).toBe(
        true,
      );
      const validation = done.artifacts.find(
        (entry) => entry.kind === "validation-json",
      )!;
      const [row] = await w.db.query<{ bytes: Uint8Array }>(
        "SELECT bytes FROM textbook_blob WHERE sha256=$1",
        [validation.sha256],
      );
      const { steps } = JSON.parse(Buffer.from(row.bytes).toString("utf8"));
      const codes = (view: string) =>
        steps.find(
          (s: { kind: string; view: string }) =>
            s.kind === "merge" && s.view === view,
        ).qrChecks;
      expect(codes("student")).toHaveLength(1);
      expect(codes("answers")).toHaveLength(0);
    }, 120_000);
    it.each(cases)(
      "$name 학생용 · 교사용 · 별책",
      async ({ name, input }) => {
        // 코드 그림을 만들고 화소에서 문자열만 읽는다. 주소를 열지 않는다.
        const { editionId } = await w.make(...input);
        if (input[0] === frequency) {
          // 지면 064·065의 문항 경계를 보도록 이 차시의 개념 세 개만 고른 격리 원고다.
          const source = (await w.read(editionId)).conceptIntegration!
            .concepts[0];
          const entries = source.frozen!.entries.filter((_, i) =>
            [1, 2, 4].includes(i),
          );
          const definitions = entries.flatMap((e) =>
            e.entryKind === "concept" ? [definitionText(e.payload)] : [],
          );
          const body = { ...source.body, definition: definitions.join("\n\n") };
          const refs = source.blankItems.filter((ref) =>
            entries.some((e) => e.payload.id === ref.entryId),
          );
          await w.db.execute(
            "UPDATE textbook_concept SET body=$1::jsonb, blank_items=$2::jsonb, frozen=NULL WHERE edition_id=$3",
            [JSON.stringify(body), JSON.stringify(refs), editionId],
          );
        }
        const done = await publish(editionId, 2);
        const e = await w.read(editionId);
        const checks = e.snapshots.flatMap((s) => s.payload.lectureCheck ?? []);
        const heads = checks.filter((c) => c.ordinal === 1);
        expect(e.pageMap.length).toBe(e.items.length);
        expect(e.qrTargets.length).toBe(
          heads.length + e.items.length - checks.length,
        );
        expect(e.conceptQrTargets ?? []).toHaveLength(0);
        const find = (kind: string) =>
          done.artifacts.find((a) => a.kind === kind)!;
        async function bytesOf(kind: string) {
          const artifact = find(kind);
          const [{ bytes }] = await w.db.query<{ bytes: Uint8Array }>(
            "SELECT bytes FROM textbook_blob WHERE sha256=$1",
            [artifact.sha256],
          );
          expect(sha256(bytes)).toBe(artifact.sha256);
          return Buffer.from(bytes);
        }
        expect(find("student-pdf").pageCount).toBe(
          find("teacher-pdf").pageCount,
        );
        const student = (await bytesOf("offline-html")).toString("utf8");
        expect(student).not.toMatch(
          /teacherOverlay|answerFigures|writingEvidence|solutionCandidates|data-solution-item/,
        );
        for (const check of checks)
          for (const ref of lecturePrivateFigures(check)) {
            const [{ bytes }] = await w.db.query<{ bytes: Uint8Array }>(
              "SELECT bytes FROM textbook_blob WHERE sha256=$1",
              [ref.sha256],
            );
            expect(
              student.includes(Buffer.from(bytes).toString("base64")),
            ).toBe(false);
            expect(student.includes(ref.assetId)).toBe(false);
          }
        const proof = JSON.parse(
          (await bytesOf("validation-json")).toString("utf8"),
        );
        expect(proof.lectureChecks.length).toBe(heads.length);
        const solutions = proof.steps.find(
          (s: { kind: string; view: string }) =>
            s.kind === "merge" && s.view === "solutions",
        );
        expect(solutions.qrChecks).toHaveLength(0);
        for (const [kind, label] of [
          ["student-pdf", "학생용"],
          ["teacher-pdf", "교사용"],
          ["solutions-pdf", "별책"],
        ]) {
          const bytes = await bytesOf(kind);
          expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
          if (save)
            await writeFile(
              directory + "/" + name + "-" + label + ".pdf",
              bytes,
            );
        }
        if (save)
          await writeFile(
            directory + "/" + name + "-대조.json",
            JSON.stringify(
              {
                pageMap: e.pageMap,
                steps: proof.steps.filter(
                  (s: { kind: string }) => s.kind === "merge",
                ),
              },
              null,
              2,
            ),
          );
        const pages = e.pageMap.map((p) => p.physicalPageIndex);
        if (input[0] === similar) {
          expect(pages).toHaveLength(5);
          expect(new Set(pages).size).toBe(1);
        }
        if (input[0] === frequency) {
          expect(pages).toEqual([pages[0], pages[0] + 1, pages[0] + 1]);
          // 실제로 쪽을 나눈 학생용 발행본에서도 2·3번이 같은 표 하나를 읽는다.
          const sheets = student.split(/data-textbook-page="\d+"/);
          const first = sheets[pages[0]];
          const next = sheets[pages[1]];
          for (const sheet of [first, next]) {
            expect(sheet.match(/data-material="table-1"/g)).toHaveLength(1);
            expect(sheet.match(/통학 시간\(분\)/g)).toHaveLength(1);
          }
          expect(next.includes("계속")).toBe(true);
          expect(next.includes("표를 함께 보세요")).toBe(false);
        }
      },
      300_000,
    );
  },
);

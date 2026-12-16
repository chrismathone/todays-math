import "server-only";
import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import type {
  TextbookLecturePlan,
  TextbookLectureCheck,
} from "@/contracts/textbookLectureCheck.contract";
import type { TextbookIssue } from "@/contracts/textbookPrimitives.contract";
import { isLectureCheck } from "@/lib/problem/lectureCheck";
import { snapshotHash } from "../hash.server";
import { lectureQrPolicy } from "../lectureChecks";
import { TextbookError, issue } from "./errors";
import { captureLectures, type CapturedLecture } from "./lectureChecks";
import type { TextbookSql } from "./sql";

interface LectureEvidence extends TextbookLecturePlan {
  video: TextbookLectureCheck["video"];
  qrTargetId: string | null;
  snapshots: {
    snapshotId: string;
    snapshotHash: string;
    contentHash: string;
    assetHashes: string[];
  }[];
}

type Comparison = { issues: TextbookIssue[]; evidence: LectureEvidence[] };

/** 차시별로 담기로 한 수와 실제 원고, 은행에서 독립적으로 다시 만든 승인 판을 대조한다. */
export function compareLectures(
  exchange: TextbookExchange,
  expected: Map<string, CapturedLecture>,
  reserved = false,
): Comparison {
  const issues: TextbookIssue[] = [];
  const evidence: LectureEvidence[] = [];
  const snapshots = new Map(exchange.snapshots.map((s) => [s.snapshotId, s]));
  const seen = new Set<string>();
  const checked = new Set<string>();
  const hashes = new Map(exchange.assets.map((a) => [a.assetId, a.sha256]));
  const { skipConcepts } = lectureQrPolicy(exchange);
  for (const unit of exchange.units) {
    for (const plan of unit.lectureChecks ?? []) {
      const { unitId, sectionKey, title } = plan;
      const reject = (reason: string) => {
        issues.push(
          issue(
            "lecture-check",
            `«${title}» 강의 확인 문제를 확인하세요. ${reason}`,
            {
              path: ["units", unit.unitKey, "sections", sectionKey],
            },
          ),
        );
      };
      const lecture = expected.get(unitId);
      if (!lecture) {
        reject("원천과 일감이 일치하는 게시 강의가 없습니다.");
        continue;
      }
      const first = lecture.snapshots[0].payload.lectureCheck!;
      if (
        seen.has(unitId) ||
        !unit.sourceUnitIds.includes(unitId) ||
        lecture.section !== title ||
        first.lectureId !== plan.lectureId ||
        first.editionRevision !== plan.editionRevision ||
        lecture.snapshots.length !== plan.questionCount
      )
        reject(
          "중복된 차시이거나 수록 판과 차시별 문항 수가 승인 원천과 다릅니다.",
        );
      seen.add(unitId);
      // 긴 자동 차시를 나눈 뒤에도 같은 차시의 일반 문항 수와 배치 순서를 함께 센다.
      const parts = unit.sections.filter(
        (s) =>
          s.sectionKey === sectionKey ||
          (s.sectionKey.startsWith(sectionKey + ".part-") &&
            s.templateKey === "auto-lesson-part"),
      );
      const items = exchange.items.filter(
        (item) =>
          item.unitKey === unit.unitKey &&
          parts.some((s) => s.sectionKey === item.sectionKey),
      );
      const checks = items.filter(
        (item) => snapshots.get(item.snapshotId)?.payload.lectureCheck,
      );
      if (
        items.length - checks.length !==
          plan.generalCount + (plan.pageFillCount ?? 0) ||
        plan.generalCount > plan.generalLimit
      )
        reject("일반 문항 수가 초안에서 확정한 수와 다릅니다.");
      const blocks = parts.flatMap((s) => s.blocks);
      const start = blocks.findLastIndex((b) => b.kind === "concept") + 1;
      const inOrder = checks.every((item, index) => {
        const block = blocks[start + index];
        return block?.kind === "problem" && block.itemId === item.itemId;
      });
      if (
        !inOrder ||
        checks.length !== lecture.snapshots.length ||
        new Set(checks.map((item) => item.snapshotId)).size !== checks.length
      ) {
        reject(
          "차시 제목 또는 개념 뒤의 강의 문항이 빠졌거나 중복되었거나 순서가 다릅니다.",
        );
        continue;
      }
      const qr = exchange.qrTargets.filter((target) =>
        checks.some((i) => i.itemId === target.itemId),
      );
      if (
        ((reserved || qr.length) &&
          (qr.length !== 1 ||
            qr[0].itemId !== checks[0].itemId ||
            checks[0].qrTargetId !== qr[0].qrTargetId)) ||
        checks.slice(1).some((item) => item.qrTargetId) ||
        exchange.conceptQrTargets?.some(
          (target) =>
            skipConcepts.has(target.conceptKey) &&
            unit.conceptLectureRefs.some(
              (ref) =>
                ref.conceptKey === target.conceptKey &&
                ref.lectureId === first.video.conceptLectureId,
            ),
        )
      )
        reject("영상 연결 코드는 상자 첫머리에 한 번만 있어야 합니다.");
      const records: LectureEvidence["snapshots"] = [];
      for (const [index, item] of checks.entries()) {
        const source = lecture.snapshots[index];
        const snapshot = snapshots.get(item.snapshotId)!;
        const check = source.payload.lectureCheck!;
        if (
          checked.has(snapshot.snapshotId) ||
          item.linkStatus !== "linked" ||
          item.learningStage !== "concept-check" ||
          item.layout.columnSpan !== 2 ||
          item.displayNumber !==
            (check.displayNumber ?? String(check.ordinal)) ||
          snapshot.unitId !== unitId ||
          snapshot.familyKey !== source.familyKey ||
          snapshot.difficulty !== source.difficulty ||
          snapshot.problemType !== source.problemType ||
          snapshot.contentHash !== source.contentHash ||
          snapshot.snapshotHash !== source.snapshotHash ||
          snapshotHash(snapshot) !== source.snapshotHash ||
          source.assets.some(
            (asset) => hashes.get(asset.assetId) !== asset.assetId,
          )
        )
          reject(
            `${index + 1}번의 순서, 영상, 자산 또는 확정본이 승인한 판과 다릅니다.`,
          );
        checked.add(snapshot.snapshotId);
        records.push({
          snapshotId: snapshot.snapshotId,
          snapshotHash: source.snapshotHash,
          contentHash: source.contentHash,
          assetHashes: source.assets.map((asset) => asset.assetId),
        });
      }
      evidence.push({
        ...plan,
        video: first.video,
        qrTargetId: qr[0]?.qrTargetId ?? null,
        snapshots: records,
      });
    }
  }
  for (const snapshot of exchange.snapshots)
    if (
      (snapshot.payload.lectureCheck || isLectureCheck(snapshot)) &&
      !checked.has(snapshot.snapshotId)
    )
      issues.push(
        issue(
          "lecture-check",
          `«${snapshot.sourceMetadata?.section ?? "차시"}»의 강의 문항이 승인 묶음 밖에 있습니다.`,
        ),
      );
  if (
    exchange.items.filter(
      (i) => snapshots.get(i.snapshotId)?.payload.lectureCheck,
    ).length !== checked.size
  )
    issues.push(
      issue(
        "lecture-check",
        "강의 확인 문제가 다른 차시에도 중복 배치되어 있습니다.",
      ),
    );
  return { issues, evidence };
}

/** 스위치를 내린 뒤에도 저장된 확정본은 읽고 다시 대조한다. 예약과 확정에서는 같은 거래 안에서 행을 잠근다. */
export async function inspectLectures(
  sql: TextbookSql,
  exchange: TextbookExchange,
  options: { lock?: boolean; reserved?: boolean } = {},
): Promise<Comparison> {
  const ids = exchange.units.flatMap((u) =>
    (u.lectureChecks ?? []).map((p) => p.unitId),
  );
  if (
    !ids.length &&
    !exchange.snapshots.some((s) => s.payload.lectureCheck || isLectureCheck(s))
  )
    return { issues: [], evidence: [] };
  try {
    const savedContentHashes = new Map(
      exchange.snapshots.flatMap((snapshot) =>
        snapshot.payload.lectureCheck &&
        snapshot.source.system === "todays-math"
          ? [[snapshot.source.problemId, snapshot.contentHash] as const]
          : [],
      ),
    );
    return compareLectures(
      exchange,
      await captureLectures(sql, ids, { ...options, savedContentHashes }),
      options.reserved,
    );
  } catch (error) {
    if (!(error instanceof TextbookError)) throw error;
    return { issues: [issue("lecture-check", error.message)], evidence: [] };
  }
}

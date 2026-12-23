/**
 * 결과 화면의 부품(Hi-fi H1 final-7 «회차 끝» · final-8 의 16 «실전처럼 끝») — 같은 꼴을 두 화면이 쓴다.
 * 큰 숫자 하나(«한 번에 맞힌 문항» · «맞힌 문항») · 칸 둘 · 유형별 막대.
 */
import { typeLabel } from "./labels";
import type {
  PracticeItemRecord,
  PracticeRoundItem,
  PracticeRoundRecord,
} from "./types";
import s from "./practice.module.css";

export function ResultTop({
  eyebrow,
  label,
  value,
  total,
}: {
  eyebrow: string;
  label: string;
  value: number;
  total: number;
}) {
  return (
    <>
      <p className={s.eyebrow}>{eyebrow}</p>
      <div className={s.rtop}>
        <p className={s.rlab}>{label}</p>
        <p className={s.rnum}>
          {value}
          <small>/ {total}</small>
        </p>
      </div>
    </>
  );
}

export interface TileSpec {
  label: string;
  value: string;
  unit: string;
  sub: string;
  /** 합격선 미달처럼 눈여겨볼 줄 */
  warn?: boolean;
}

export function Tiles({ tiles }: { tiles: readonly TileSpec[] }) {
  return (
    <div className={s.tiles}>
      {tiles.map((tile) => (
        <div key={tile.label}>
          <small>{tile.label}</small>
          <b>
            {tile.value}
            <em>{tile.unit}</em>
          </b>
          <span className={tile.warn ? s.lowmark : undefined}>{tile.sub}</span>
        </div>
      ))}
    </div>
  );
}

/** 유형별 막대 — «한 번에 / 문항» 또는 «맞힘 / 문항» */
export function TypeBars({
  head,
  rows,
}: {
  head: string;
  rows: readonly { type: string; correct: number; total: number }[];
}) {
  if (!rows.length) return null;
  return (
    <div className={s.tcard}>
      <p className={s.tcardHead}>
        유형별 <span>{head}</span>
      </p>
      <ul className={s.tbars} aria-label="유형별">
        {rows.map((row) => (
          <li key={row.type} className={s.mini}>
            <span>{typeLabel(row.type)}</span>
            <span className={s.bar} aria-hidden="true">
              <i
                style={{
                  width: `${row.total ? (row.correct / row.total) * 100 : 0}%`,
                }}
              />
            </span>
            <span className={s.v}>
              {row.correct} / {row.total}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface RoundEntry {
  type: string;
  record: PracticeItemRecord;
}

export interface RoundSummary {
  firstTry: number;
  total: number;
  /** 처음 받아쓰기 점수의 평균(받아쓰기 한 문항이 없으면 null) */
  dictationAverage: number | null;
  /** 처음 받아쓰기가 합격선에 못 미친 문항 */
  belowPass: number;
  sentencePlays: number;
  /** 다시 듣기를 한 문항 */
  relistened: number;
  minutes: number;
  byType: { type: string; correct: number; total: number }[];
}

/** 이번에 푼 문항의 기록으로 회차 끝의 숫자를 짓는다 — «한 번에»는 그 판의 첫 답 */
export function summarizeRound(
  entries: readonly RoundEntry[],
  total: number,
): RoundSummary {
  const scores = entries
    .map((e) => e.record.dictationFirstScore)
    .filter((x): x is number => x !== null);
  const byType = new Map<string, { correct: number; total: number }>();
  for (const { type, record } of entries) {
    const tally = byType.get(type) ?? { correct: 0, total: 0 };
    tally.total++;
    if (record.firstTryCorrect) tally.correct++;
    byType.set(type, tally);
  }
  return {
    firstTry: entries.filter((e) => e.record.firstTryCorrect).length,
    total,
    dictationAverage: scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null,
    belowPass: entries.filter((e) => e.record.dictationFirstPassed === false)
      .length,
    sentencePlays: entries.reduce((n, e) => n + e.record.sentencePlays, 0),
    relistened: entries.filter((e) => e.record.sentencePlays > 0).length,
    minutes: Math.round(
      entries.reduce((n, e) => n + (e.record.elapsedMs ?? 0), 0) / 60_000,
    ),
    byType: [...byType].map(([type, tally]) => ({ type, ...tally })),
  };
}

/**
 * 서버 회차 기록(`GET records?setId=`)으로 회차 끝의 숫자를 짓는다(검토 F8) — 큰 숫자 · 유형별 · 받아쓰기 평균 · 다시 들은
 * 횟수는 서버의 셈 그대로(«한 번에» = 첫 실행의 첫 답 · 답한 시각). 서버 기록에 없는 아랫줄(받아쓰기 미달 문항 · 다시 들은
 * 문항 · 걸린 분)만 이번에 푼 판의 기록으로 — 연습 서버에 문항별 칸을 묻는 중(보고서).
 */
export function roundSummaryOfItems(
  items: readonly PracticeRoundItem[],
): RoundSummary {
  const scores = items
    .map((i) => i.dictationFirstScore)
    .filter((x): x is number => x !== null);
  const byType = new Map<string, { correct: number; total: number }>();
  for (const i of items) {
    const tally = byType.get(i.type) ?? { correct: 0, total: 0 };
    tally.total++;
    if (i.firstTryCorrect) tally.correct++;
    byType.set(i.type, tally);
  }
  return {
    firstTry: items.filter((i) => i.firstTryCorrect).length,
    total: items.length,
    dictationAverage: scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null,
    ...underLine(items),
    sentencePlays: items.reduce((n, i) => n + i.sentencePlays, 0),
    byType: [...byType].map(([type, t]) => ({ type, ...t })),
  };
}

/** 회차 끝의 아랫줄 — 받아쓰기 미달 · 다시 들은 문항 · 걸린 분(문항 칸 그대로) */
function underLine(items: readonly PracticeRoundItem[]) {
  return {
    belowPass: items.filter((i) => i.dictationFirstPassed === false).length,
    relistened: items.filter((i) => i.sentencePlays > 0).length,
    minutes: Math.round(
      items.reduce((n, i) => n + (i.elapsedMs ?? 0), 0) / 60_000,
    ),
  };
}

/**
 * 혼자 연습의 회차 끝 — 서버 회차 줄(`GET records?setId=`)의 숫자 그대로(«한 번에»는 첫 실행의 첫 답 · 검토 F8).
 * 큰 숫자 · 유형별 · 받아쓰기 평균 · 다시 들은 횟수는 줄의 값, 아랫줄은 문항 칸. 화면이 판 응답을 모아 다시 세지 않는다.
 */
export function roundSummaryFrom(record: PracticeRoundRecord): RoundSummary {
  return {
    firstTry: record.firstTryCorrect,
    total: record.total,
    dictationAverage: record.dictationAverage,
    ...underLine(record.items),
    sentencePlays: record.sentencePlays,
    byType: Object.entries(record.byType).map(([type, tally]) => ({
      type,
      correct: tally.firstTryCorrect,
      total: tally.total,
    })),
  };
}

/**
 * 숙제의 회차 끝 — 숙제는 세트의 일부(하루가 회차 여럿에 걸칠 수 있다)라 그 문항의 서버 칸만 모아 같은 셈(§10.8 학생 3).
 * 칸을 다 찾지 못하면 null(부르는 쪽이 이번 판의 기록으로).
 */
export function homeworkSummaryFrom(
  records: readonly PracticeRoundRecord[],
  items: readonly { setId: string; itemId: string }[],
): RoundSummary | null {
  const found = items.map((want) =>
    records
      .find((r) => r.setId === want.setId)
      ?.items.find((i) => i.itemId === want.itemId),
  );
  return found.every((x): x is PracticeRoundItem => !!x)
    ? roundSummaryOfItems(found)
    : null;
}

/** 회차 끝(final-7 의 13) — 밝은 판 · 한 번에 맞힌 문항 · 받아쓰기 평균 · 다시 들은 횟수 · 유형별 */
export function RoundEnd({
  title,
  noRelisten = false,
  summary,
  listLabel = "회차 목록으로",
  onList,
}: {
  title: string;
  /** 다시 듣기 칸이 없는 과제 — «다시 들은 횟수 0번» 대신 «다시 듣기 없음» */
  noRelisten?: boolean;
  /** null — 서버 기록을 받는 중 */
  summary: RoundSummary | null;
  /** 돌아가는 단추의 글 — 과제만 여는 학생 화면은 «과제 목록으로»(회차 목록이 없다) */
  listLabel?: string;
  onList: () => void;
}) {
  if (!summary)
    return (
      <main className={s.app} aria-label="회차 끝">
        <p className={s.eyebrow}>{title}</p>
        <p className={s.listenNote} role="status">
          기록을 불러오는 중입니다.
        </p>
      </main>
    );
  return (
    <main className={s.app} aria-label="회차 끝">
      <ResultTop
        eyebrow={title}
        label="한 번에 맞힌 문항"
        value={summary.firstTry}
        total={summary.total}
      />
      <Tiles
        tiles={[
          summary.dictationAverage === null
            ? {
                label: "받아쓰기 평균",
                value: "–",
                unit: "",
                sub: "받아쓰기 없음",
              }
            : {
                label: "받아쓰기 평균",
                value: String(summary.dictationAverage),
                unit: "점",
                sub: summary.belowPass
                  ? `미달 ${summary.belowPass}문항`
                  : "미달 없음",
                warn: summary.belowPass > 0,
              },
          noRelisten
            ? {
                label: "다시 들은 횟수",
                value: "–",
                unit: "",
                sub: `다시 듣기 없음 · ${summary.minutes}분`,
              }
            : {
                label: "다시 들은 횟수",
                value: String(summary.sentencePlays),
                unit: "번",
                sub: `${summary.relistened}문항 · ${summary.minutes}분`,
              },
        ]}
      />
      <TypeBars head="한 번에 / 문항" rows={summary.byType} />
      <div className={s.btns}>
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide}`}
          onClick={onList}
        >
          {listLabel}
        </button>
      </div>
    </main>
  );
}

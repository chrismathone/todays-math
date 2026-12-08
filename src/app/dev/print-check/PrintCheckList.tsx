"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import type { PrintCheckItem } from "./items";
import { PAPER_SETTING, PAPER_SHEET, type PaperSheetLine } from "./paperSheet";
import {
  SHEET_LABEL,
  SHEET_ORDER,
  TRIAGE,
  idsOnLine,
  partitionItems,
  type PaperLineNo,
  type TriageEntry,
} from "./triage";

/**
 * 실물 출력 검수 화면의 본문 — **확인표 한 장** + 그 아래 접힌 목록.
 *
 * 원장님 지시(2026-12-08): «너무 어렵게 되어있는데 정리해줘 프린트해서 한번에 알아보게.»
 * 그래서 맨 위가 확인표(종이로만 볼 것 여섯 줄)이고, 브라우저로 인쇄하면 **확인표만** A4 한 장에
 * 나온다(`print:hidden` — 나머지는 전부 숨긴다). 체크 칸은 종이에 펜으로 쓰는 빈 칸이다.
 *
 * 검수 진행 메모를 브라우저에 남긴다. **완료 기록이 아니다** — 완료는 `items.ts` 의
 * `status` 를 고쳐 코드에 남긴다. 여기 체크는 종이를 넘기며 「어디까지 봤나」를
 * 잃지 않기 위한 것이다.
 *
 * `useEffect` + `setState` 로 초기값을 읽으면 ESLint `react-hooks/set-state-in-effect`
 * 가 막는다(그리고 서버·클라이언트 첫 그림이 어긋난다). 그래서 저장소 자체를
 * 외부 스토어로 보고 `useSyncExternalStore` 로 읽는다 — 로그인 폼의 수화 가드와 같은 수법.
 */
const KEY = "print-check-v1";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** localStorage 의 문자열을 그대로 돌려준다 — 내용이 같으면 같은 문자열이라 재렌더가 안 돈다. */
function getSnapshot(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

/** 서버에는 저장소가 없다. 첫 그림은 «아무것도 체크 안 됨» 으로 맞춘다. */
function getServerSnapshot(): string {
  return "{}";
}

function write(next: Record<string, boolean>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* 저장이 막혀 있어도 화면은 계속 쓸 수 있어야 한다 */
  }
  listeners.forEach((l) => l());
}

const MICRO = "text-[10px] font-extrabold tracking-[1.2px]";
const CIRCLED = ["", "①", "②", "③", "④", "⑤", "⑥"] as const;

const passKey = (no: PaperLineNo) => `sheet-${no}-pass`;
const failKey = (no: PaperLineNo) => `sheet-${no}-fail`;

/** 통과와 이상은 한 줄에 둘 다 서지 않는다 — 하나를 켜면 다른 하나는 꺼진다. */
function toggleMark(
  checked: Record<string, boolean>,
  no: PaperLineNo,
  which: "pass" | "fail",
) {
  const on = which === "pass" ? passKey(no) : failKey(no);
  const off = which === "pass" ? failKey(no) : passKey(no);
  write({ ...checked, [on]: !checked[on], [off]: false });
}

/** 종이에 펜으로 쓰는 빈 네모 — 화면에서는 안 보이고 인쇄에서만 그린다. */
function PrintBox() {
  return (
    <span
      aria-hidden
      className="hidden size-[3.6mm] shrink-0 border-[1.2px] border-ink print:inline-block"
    />
  );
}

function Blank({ width }: { width: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-[1em] border-b border-ink align-baseline ${width}`}
    />
  );
}

function MarkBox({
  name,
  label,
  checked,
  onChange,
}: {
  name: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-bold text-ink print:min-h-0 print:cursor-auto print:text-[9pt]">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={`${name} ${label}`}
        className="size-4 cursor-pointer accent-[var(--blue)] print:hidden"
      />
      <PrintBox />
      <span>{label}</span>
    </label>
  );
}

function SheetLine({
  line,
  checked,
}: {
  line: PaperSheetLine;
  checked: Record<string, boolean>;
}) {
  const ids = idsOnLine(line.no);
  const extras = idsOnLine(line.no, "paperExtra");
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)_6.5rem] gap-x-3 border-t border-ink px-4 py-3 print:grid-cols-[7mm_minmax(0,1fr)_24mm] print:gap-x-[3mm] print:break-inside-avoid print:px-0 print:py-[1.8mm]">
      <span
        aria-hidden
        className="text-[22px] font-black leading-none text-ink print:text-[15pt]"
      >
        {CIRCLED[line.no]}
      </span>

      <div className="min-w-0">
        <h3 className="text-[14px] font-black text-ink print:text-[10.5pt]">
          {line.name}
        </h3>
        <ul className="mt-1 flex flex-col gap-0.5">
          {line.sources.map((s) => (
            <li
              key={s.what}
              className="text-[12px] leading-[1.65] text-ink print:text-[8pt] print:leading-[1.35]"
            >
              {s.what}
              <span className="text-text-2 print:text-black"> · {s.where}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 border-l-[3px] border-ink pl-2 text-[12.5px] font-bold leading-[1.65] text-ink print:mt-1 print:text-[8.5pt] print:leading-[1.35]">
          {line.check}
        </p>
        {line.fill ? (
          <p className="mt-1.5 text-[11.5px] text-ink print:mt-1 print:text-[8pt]">
            {line.fill} <Blank width="w-40" />
          </p>
        ) : null}
        <p className="mt-1.5 break-words text-[10px] leading-[1.55] text-faint print:mt-1 print:text-[6pt] print:leading-[1.4] print:text-black">
          묶인 항목{" "}
          {ids.map((id, i) => (
            <span key={id}>
              {i > 0 ? " · " : ""}
              <span className="font-mono">{id}</span>
            </span>
          ))}
          {extras.length > 0 ? (
            <>
              {" "}
              / 덤(선택){" "}
              {extras.map((id, i) => (
                <span key={id}>
                  {i > 0 ? " · " : ""}
                  <span className="font-mono">{id}</span>
                </span>
              ))}
            </>
          ) : null}
        </p>
      </div>

      <div className="flex flex-col print:gap-[1.2mm]">
        <MarkBox
          name={`${CIRCLED[line.no]} ${line.name}`}
          label="통과"
          checked={Boolean(checked[passKey(line.no)])}
          onChange={() => toggleMark(checked, line.no, "pass")}
        />
        <MarkBox
          name={`${CIRCLED[line.no]} ${line.name}`}
          label="이상"
          checked={Boolean(checked[failKey(line.no)])}
          onChange={() => toggleMark(checked, line.no, "fail")}
        />
        <div
          aria-hidden
          className="mt-1 hidden h-[8mm] border-b border-ink print:block"
        />
      </div>
    </li>
  );
}

function PaperSheet({ checked }: { checked: Record<string, boolean> }) {
  return (
    <section
      id="paper-sheet"
      aria-label="원장님 확인표"
      data-print="sheet"
      className="mb-6 border-[3px] border-ink bg-surface print:mb-0 print:border-0 print:bg-white"
    >
      <header className="px-4 pt-4 print:px-0 print:pt-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="text-[20px] font-black tracking-tight text-ink print:text-[15pt]">
            원장님 확인표
          </h2>
          <span className="text-[11px] text-text-2 print:text-[8pt] print:text-black">
            실물 출력 검수 · 종이 · 폰 · 한글 화면으로만 볼 것
          </span>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-[1.7] text-text-2 print:mt-1 print:text-[8.5pt] print:leading-[1.35] print:text-black">
          줄마다 뽑을 지면을 100% 배율로 뽑아 아래 확인 문구와 맞는지 본다.
          맞으면 통과, 아니면 이상에 표시하고 옆에 지면과 증상을 적는다.
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-ink py-1.5 text-[12.5px] font-bold text-ink print:mt-1.5 print:gap-x-[5mm] print:py-[1.2mm] print:text-[8.5pt]">
          <span>{PAPER_SETTING.scale}</span>
          <span className="inline-flex items-center gap-1.5">
            {PAPER_SETTING.background} <PrintBox /> 켬 <PrintBox /> 끔
          </span>
          <span>
            {PAPER_SETTING.printer} <Blank width="w-28 print:w-[26mm]" />
          </span>
          <span>
            {PAPER_SETTING.date} <Blank width="w-24 print:w-[22mm]" />
          </span>
        </p>
      </header>

      <ol className="mt-2 print:mt-1">
        {PAPER_SHEET.map((line) => (
          <SheetLine key={line.no} line={line} checked={checked} />
        ))}
      </ol>

      <p className="border-t border-ink px-4 py-2 text-[11px] leading-[1.6] text-text-2 print:px-0 print:py-[1.2mm] print:text-[7pt] print:leading-[1.35] print:text-black">
        배율이 100% 가 아니면 이 표의 판정은 쓸 수 없다. 서로 다른 지면을 한
        장에 줄여 모으지 않는다 — 쓰기 · 가독 · QR 판정이 달라진다. 줄 ⑥ 은 인쇄
        없이 화면으로 봐도 된다.
      </p>
    </section>
  );
}

/** 항목 한 칸의 접힌 본문 — 길어서 펼치기 안에 둔다. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-2">
      <dt className={`${MICRO} text-g-blue`}>{label}</dt>
      <dd className="mt-0.5 text-[12px] leading-[1.75] text-ink">{children}</dd>
    </div>
  );
}

const HOW_LABEL: Record<TriageEntry["verdict"], string> = {
  내부: "내부 확인 방법",
  실물: "종이에 앞서 내부로 할 것",
  낡음: "처리",
};

function ItemBody({
  item,
  entry,
}: {
  item: PrintCheckItem;
  entry: TriageEntry | undefined;
}) {
  return (
    <dl className="mt-1 border-l-[3px] border-divider pl-3">
      {entry?.codex ? (
        <Field label="판정을 바꾼 까닭">{entry.codex}</Field>
      ) : null}
      {entry ? (
        <>
          <Field label={HOW_LABEL[entry.verdict]}>{entry.how}</Field>
          <Field label="준비">{entry.prep}</Field>
          {entry.remainder ? (
            <Field label="내부로 끝낸 뒤 종이에 남는 것">
              {entry.remainder}
            </Field>
          ) : null}
          {entry.hold ? (
            <Field label="확인표 밖인 까닭">{entry.hold}</Field>
          ) : null}
          {entry.notes ? <Field label="비고">{entry.notes}</Field> : null}
        </>
      ) : null}
      <Field label="바뀐 것">{item.changed}</Field>
      <Field label={`종이에서 볼 것${item.lookFromSource ? "" : " (제안)"}`}>
        {item.look}
      </Field>
      {item.needs ? <Field label="표본 조건">{item.needs}</Field> : null}
      {item.scale ? <Field label="규모">{item.scale}</Field> : null}
      {item.blockedBy ? (
        <Field label="막혀 있는 까닭">{item.blockedBy}</Field>
      ) : null}
      <Field label="근거">{item.evidence.join(" · ")}</Field>
    </dl>
  );
}

function ItemRow({ item, tag }: { item: PrintCheckItem; tag?: ReactNode }) {
  const entry = TRIAGE[item.id];
  return (
    <li className="border-b border-divider py-2.5 last:border-b-0">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <h3 className="text-[13px] font-black text-ink">{item.title}</h3>
        {tag}
      </div>
      <p className="mt-0.5 text-[12px] leading-[1.7] text-text-2">
        {entry
          ? entry.line
          : item.status === "통과"
            ? `검수 통과 ${item.verifiedOn ?? ""}`
            : "판정 칸이 없다 — triage.ts 에 더한다."}
      </p>
      <code className="text-[10.5px] text-faint">{item.id}</code>
      <details className="mt-1">
        <summary className="inline-block cursor-pointer text-[11.5px] font-bold text-g-blue underline-offset-2 hover:underline">
          자세히
        </summary>
        <ItemBody item={item} entry={entry} />
      </details>
    </li>
  );
}

function Group({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <details className="border-t border-divider">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 py-2 text-[13px] font-black text-ink">
        {title}
        <span className={`${MICRO} text-faint tabular-nums`}>{count}건</span>
      </summary>
      <ul className="pb-2 pl-3">{children}</ul>
    </details>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-1 mt-8 border-b-[3px] border-ink pb-1 text-[15px] font-black text-ink">
      {children}
    </h2>
  );
}

function Stat({
  value,
  label,
  tone,
}: {
  value: number;
  label: string;
  tone: string;
}) {
  return (
    <div>
      <div
        className={`text-[26px] font-black leading-none tabular-nums ${tone}`}
      >
        {value}
      </div>
      <div className={`mt-1 ${MICRO} text-faint`}>{label}</div>
    </div>
  );
}

export function PrintCheckList({ items }: { items: PrintCheckItem[] }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // `JSON.parse("null")` 은 **예외를 안 던지고 null 을 준다** — catch 가 안 걸리고
  // 다음 줄에서 `checked[id]` 가 터져 화면 전체가 죽는다(적대적 리뷰 실증).
  // 배열·문자열도 마찬가지로 통과하므로 «객체인지»까지 확인한다.
  let checked: Record<string, boolean> = {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      checked = parsed as Record<string, boolean>;
    }
  } catch {
    checked = {};
  }

  const marked = PAPER_SHEET.filter(
    (l) => checked[passKey(l.no)] || checked[failKey(l.no)],
  ).length;

  const parts = partitionItems(items);

  // 확인표에 묶인 항목은 처음 드는 줄 아래에 한 번만 보인다(여러 줄에 드는 것은 표지로 알린다).
  const byLine = new Map<number, PrintCheckItem[]>();
  for (const item of parts.onSheet) {
    const first = TRIAGE[item.id]?.paper?.[0] ?? 0;
    byLine.set(first, [...(byLine.get(first) ?? []), item]);
  }

  const bySheet = new Map<string, PrintCheckItem[]>();
  for (const item of parts.internal) {
    const key = TRIAGE[item.id]?.sheet ?? "other";
    bySheet.set(key, [...(bySheet.get(key) ?? []), item]);
  }

  return (
    <>
      <div
        data-print="hide"
        className="mb-3 flex flex-wrap items-center gap-4 border-y-[3px] border-ink py-2 print:hidden"
      >
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-11 cursor-pointer bg-ink px-4 text-[13px] font-bold text-white"
        >
          확인표 인쇄
        </button>
        <span className={MICRO}>표시한 줄</span>
        <span className="text-[22px] font-black tabular-nums text-g-blue">
          {marked}
          <span className="text-[13px] text-faint">
            {" "}
            / {PAPER_SHEET.length}
          </span>
        </span>
        <button
          type="button"
          onClick={() => write({})}
          className="ml-auto min-h-11 cursor-pointer px-3 text-[12px] font-bold text-ink underline-offset-2 hover:underline"
        >
          체크 지우기
        </button>
      </div>

      <PaperSheet checked={checked} />

      <div data-print="hide" className="print:hidden">
        <section className="mb-2 flex flex-wrap gap-6 border-t-[3px] border-ink pt-3">
          <Stat
            value={parts.onSheet.length}
            label="종이로 볼 항목"
            tone="text-g-red-text"
          />
          <Stat
            value={parts.internal.length}
            label="코드로 확인할 항목"
            tone="text-g-blue"
          />
          <Stat
            value={parts.stale.length}
            label="정리 대기"
            tone="text-g-yellow-text"
          />
          <Stat
            value={parts.passed.length}
            label="검수 통과"
            tone="text-g-green"
          />
        </section>
        <p className="text-[12px] leading-[1.75] text-text-2">
          종이가 필요한 것은 위 확인표 여섯 줄이다. 아래는 그 줄에 묶인 항목과,
          종이 없이 코드로 확인하는 항목이다. 접힌 곳을 눌러 열면 된다.
        </p>

        {parts.undecided.length > 0 ? (
          <section className="mt-6 border-[3px] border-g-red-text px-4 py-3">
            <h2 className="text-[14px] font-black text-g-red-text">
              판정 없는 항목 {parts.undecided.length}건
            </h2>
            <p className="mt-1 text-[12px] leading-[1.75] text-ink">
              새로 들어온 항목이다. <code>triage.ts</code> 에 판정 칸을 더해야
              확인표 또는 내부 목록에 든다.
            </p>
            <ul className="mt-1">
              {parts.undecided.map((item) => (
                <ItemRow key={item.id} item={item} />
              ))}
            </ul>
          </section>
        ) : null}

        <SectionTitle>확인표에 묶인 항목 {parts.onSheet.length}건</SectionTitle>
        {PAPER_SHEET.map((line) => {
          const rows = byLine.get(line.no) ?? [];
          if (rows.length === 0) return null;
          return (
            <Group
              key={line.no}
              title={`${CIRCLED[line.no]} ${line.name}`}
              count={rows.length}
            >
              {rows.map((item) => {
                const lines = TRIAGE[item.id]?.paper ?? [];
                const also = lines.slice(1);
                return (
                  <ItemRow
                    key={item.id}
                    item={item}
                    tag={
                      also.length > 0 ? (
                        <span className={`${MICRO} text-text-2`}>
                          {also.map((n) => CIRCLED[n]).join(" ")} 에도 든다
                        </span>
                      ) : null
                    }
                  />
                );
              })}
            </Group>
          );
        })}
        {(byLine.get(0) ?? []).length > 0 ? (
          <Group title="확인표 밖의 실물" count={(byLine.get(0) ?? []).length}>
            {(byLine.get(0) ?? []).map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                tag={
                  <span className={`${MICRO} text-text-2`}>
                    {TRIAGE[item.id]?.hold}
                  </span>
                }
              />
            ))}
          </Group>
        ) : null}

        <SectionTitle>내부로 확인할 것 {parts.internal.length}건</SectionTitle>
        {SHEET_ORDER.map((key) => {
          const rows = bySheet.get(key) ?? [];
          if (rows.length === 0) return null;
          return (
            <Group key={key} title={SHEET_LABEL[key]} count={rows.length}>
              {rows.map((item) => {
                const extra = TRIAGE[item.id]?.paperExtra ?? [];
                return (
                  <ItemRow
                    key={item.id}
                    item={item}
                    tag={
                      extra.length > 0 ? (
                        <span className={`${MICRO} text-text-2`}>
                          덤 {extra.map((n) => CIRCLED[n]).join(" ")}
                        </span>
                      ) : null
                    }
                  />
                );
              })}
            </Group>
          );
        })}

        {parts.stale.length > 0 ? (
          <>
            <SectionTitle>정리 대기 {parts.stale.length}건</SectionTitle>
            <Group
              title="낡음 — 목록에서 지울 수 있다"
              count={parts.stale.length}
            >
              {parts.stale.map((item) => (
                <ItemRow key={item.id} item={item} />
              ))}
            </Group>
          </>
        ) : null}

        <SectionTitle>검수 통과 {parts.passed.length}건</SectionTitle>
        <Group title="통과한 항목" count={parts.passed.length}>
          {parts.passed.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </Group>
      </div>
    </>
  );
}

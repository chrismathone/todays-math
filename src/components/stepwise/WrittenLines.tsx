import {
  type CSSProperties,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { sideLatex, type Eq } from "@/lib/stepwise/equation";
import { STEP_KIND_LABEL, STEP_RULE } from "@/lib/stepwise/generate";
import { MAX_WRITTEN_LENGTH } from "@/lib/stepwise/readEquation";
import {
  nextWritingHints,
  WRITING_HINT_NAMES,
  writtenHintLabel,
  type WritingSession,
} from "@/lib/stepwise/writing";
import { AiLabel, Ink, type BoardFont } from "./boardInk";
import s from "./stepwise.module.css";

function EquationRow({ equation }: { equation: Eq }) {
  return (
    <span className={s.equationRow} data-equation>
      <span className={s.equationLeft}>
        <span>
          <Ink text={`$${sideLatex(equation.l)}$`} />
        </span>
      </span>
      <span className={s.equationEquals}>
        <Ink text="$=$" />
      </span>
      <span className={s.equationRight}>
        <span>
          <Ink text={`$${sideLatex(equation.r)}$`} />
        </span>
      </span>
    </span>
  );
}

/** 실제 글 폭으로 등호 자리 한 곳을 잡고, 공간이 부족한 식만 넓히거나 줄을 바꿔요. */
function alignEquations(board: HTMLElement) {
  const rows = [...board.querySelectorAll<HTMLElement>("[data-equation]")];
  for (const row of rows) {
    row.classList.remove(s.equationWide, s.equationWrap);
    row.style.removeProperty("--axis");
  }
  const sizes = rows.map((row) => {
    const [left, equals, right] = Array.from(row.children) as HTMLElement[];
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    return {
      row,
      left: left!.firstElementChild!.getBoundingClientRect().width,
      middle: equals!.getBoundingClientRect().width + gap * 2,
      right: right!.firstElementChild!.getBoundingClientRect().width,
    };
  });
  const fits = ({ row, left, middle, right }: (typeof sizes)[number]) =>
    left + middle + right <= row.clientWidth + 0.5;
  const shared = sizes.filter((sizes) => {
    if (fits(sizes)) return true;
    if (sizes.row.parentElement?.classList.contains(s.writtenProblem)) {
      sizes.row.classList.add(s.equationWide);
      if (fits(sizes)) return false;
    }
    sizes.row.classList.add(s.equationWrap);
    return false;
  });
  if (!shared.length) return;
  const left = Math.max(...shared.map((size) => size.left));
  const right = Math.max(...shared.map((size) => size.right));
  const middle = Math.max(...shared.map((size) => size.middle));
  const width = Math.min(...shared.map((size) => size.row.clientWidth));
  const axis = left + Math.max(0, (width - left - middle - right) / 2);
  for (const size of shared) {
    if (axis + size.middle + size.right <= size.row.clientWidth + 0.5)
      size.row.style.setProperty("--axis", `${axis}px`);
    else size.row.classList.add(s.equationWrap);
  }
}

export function WritingBoard({
  session,
  font,
}: {
  session: WritingSession;
  font: BoardFont;
}) {
  const twin = session.phase === "twin" ? session.twin : undefined;
  const problem = twin?.problem.eq ?? session.item.problem.eq;
  const lines = twin?.lines ?? session.lines;
  const done = session.phase === "done";
  const board = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    const node = board.current;
    if (!node) return;
    const measure = () => alignEquations(node);
    measure();
    let width = node.clientWidth;
    let trailWidth = trail.current?.clientWidth;
    const observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => {
            if (
              width === node.clientWidth &&
              trailWidth === trail.current?.clientWidth
            )
              return;
            width = node.clientWidth;
            trailWidth = trail.current?.clientWidth;
            measure();
          })
        : undefined;
    observer?.observe(node);
    if (trail.current) observer?.observe(trail.current);
    document.fonts?.addEventListener("loadingdone", measure);
    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, [font.id, lines, problem, done]);

  useLayoutEffect(() => {
    if (trail.current)
      trail.current.scrollTop = done ? 0 : trail.current.scrollHeight;
  }, [lines, done]);

  // 풀이 줄이 들어갈 자리를 처음부터 잡아 둬요 — 줄이 늘어도 판이 커지지 않고,
  // 쓸 줄보다 높게 늘이지도 않아요(원장님 2026-12-14 «필요없이 칠판이 높아지게 하지 않으면»).
  const rows = Math.max(session.item.steps.length, lines.length);
  return (
    <div
      className={s.writtenBoard}
      ref={board}
      style={{ "--rows": rows } as CSSProperties}
    >
      {/* 쌍둥이 안내는 제목 줄에 — 판 높이를 바꾸지 않아요. */}
      <div className={s.writtenHead}>
        <h2 className={s.sourceLabel}>
          {done ? "줄마다 쓴 힌트" : "풀 방정식"}
        </h2>
        {twin && <p className={s.twinNote}>이번엔 힌트 없이 한 번 더</p>}
      </div>
      <div className={s.writtenProblem}>
        <EquationRow equation={problem} />
      </div>
      <div className={s.writtenTrailArea}>
        {lines.length > 0 && (
          <ol
            className={s.writtenTrail}
            ref={trail}
            aria-label={done ? "줄마다 쓴 힌트" : "풀이"}
          >
            {lines.map((line, index) => (
              <li key={index} className={s.writtenLine}>
                <span
                  className={s.writtenNumber}
                  aria-label={`${index + 1}번째 줄`}
                >
                  {index + 1}
                </span>
                <EquationRow equation={line.equation} />
                <span className={s.writtenLabel}>
                  {line.autoFilled && <AiLabel />}
                  {!done && line.shown && (
                    <span className={s.viewedTag}>본 줄</span>
                  )}
                  {done && (
                    <span className={s.hintTag} data-hint={line.hint}>
                      {writtenHintLabel(line.hint)}
                    </span>
                  )}
                  {line.note && (
                    <>
                      <span>{line.note.rule}</span> <Ink text={line.note.act} />
                    </>
                  )}
                  {line.rules.length > 0 && (
                    <>
                      <span className={s.writtenKind}>
                        {line.rules
                          .map((kind) => STEP_KIND_LABEL[kind])
                          .join(" · ")}
                      </span>
                      <span className={s.writtenRule}>
                        {[
                          ...new Set(line.rules.map((kind) => STEP_RULE[kind])),
                        ].join(" · ")}
                      </span>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

const keys = [
  "1",
  "2",
  "3",
  "x",
  "(",
  ")",
  "4",
  "5",
  "6",
  "+",
  "−",
  "=",
  "7",
  "8",
  "9",
  "0",
  "지우기",
];
const coarseQuery = "(pointer: coarse)";
const readCoarsePointer = () =>
  window.matchMedia?.(coarseQuery).matches ?? false;
function subscribeCoarsePointer(update: () => void) {
  const query = window.matchMedia?.(coarseQuery);
  query?.addEventListener("change", update);
  return () => query?.removeEventListener("change", update);
}

function tidyTyped(field: HTMLInputElement) {
  const matches = [
    ...field.value.matchAll(/[ㅌX]|-|(\d)\s*[*×·]\s*(?=[xXㅌ(])/g),
  ];
  if (!matches.length) return;
  const direction = field.selectionDirection ?? "none";
  let value = field.value;
  let start = field.selectionStart ?? value.length;
  let end = field.selectionEnd ?? value.length;
  for (const match of matches.reverse()) {
    const replacement = match[1] ?? (match[0] === "-" ? "−" : "x");
    const from = match.index;
    const to = from + match[0].length;
    const move = (position: number) =>
      position >= to
        ? position + replacement.length - (to - from)
        : Math.min(position, from + replacement.length);
    value = value.slice(0, from) + replacement + value.slice(to);
    start = move(start);
    end = move(end);
  }
  field.value = value;
  field.setSelectionRange(start, end, direction);
}

function HintLadder({
  session,
  onHint,
}: {
  session: WritingSession;
  onHint: () => void;
}) {
  const { hint, attempts } = session.step;
  const info = nextWritingHints(session.before);
  return (
    <section className={s.hintLadder} aria-label="힌트 사다리">
      {[1, 2, 3].map((level) => {
        const status =
          !attempts.length && level > 1
            ? "한 번 써 보면 열려요"
            : level === hint + 1
              ? "열 수 있어요"
              : "앞 힌트부터 열어요";
        return (
          <div key={level} className={s.hintRow} data-open={level <= hint}>
            <span>{WRITING_HINT_NAMES[level]}</span>
            <div>
              {level <= hint ? (
                <Ink text={level === 1 ? info.goal : info.method} />
              ) : (
                status
              )}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className={s.writeControl}
        disabled={hint > 0 && !attempts.length}
        onClick={onHint}
      >
        힌트 {hint + 1} 열기
      </button>
    </section>
  );
}

export function WritingEditor({
  session,
  font,
  onSubmit,
  onHint,
  onStop,
}: {
  session: WritingSession;
  font: BoardFont;
  onSubmit: (value: string) => void;
  onHint: () => void;
  onStop: () => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const coarse = useSyncExternalStore(
    subscribeCoarsePointer,
    readCoarsePointer,
    () => false,
  );
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const before = session.before;
  const showKeys = coarse || expanded;
  useLayoutEffect(() => {
    const input = field.current;
    if (!input) return;
    input.value = "";
    // 터치에서는 자판이나 입력칸을 누르기 전에 화면을 밀지 않아요.
    if (!readCoarsePointer()) input.focus({ preventScroll: true });
  }, [before]);

  function insertKey(key: string, focusField: boolean) {
    const input = field.current;
    if (!input || composing.current) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    if (key === "지우기") {
      input.setRangeText(
        "",
        start === end ? Math.max(0, start - 1) : start,
        end,
        "end",
      );
    } else if (input.value.length - (end - start) < input.maxLength) {
      input.setRangeText(key, start, end, "end");
    }
    tidyTyped(input);
    if (focusField) input.focus({ preventScroll: true });
  }

  return (
    <div className={s.writingEditor}>
      <form
        className={s.writingForm}
        onSubmit={(event) => {
          event.preventDefault();
          const input = field.current;
          if (!input || composing.current) return;
          tidyTyped(input);
          onSubmit(input.value);
          input.focus({ preventScroll: true });
        }}
      >
        <label htmlFor={id}>다음 줄을 써요</label>
        <div className={s.writeInputRow}>
          <input
            ref={field}
            id={id}
            className={s.writeInput}
            style={
              font.family
                ? {
                    fontFamily: `${font.family}, KaTeX_Main, serif`,
                    fontSize: `${25 * font.scale}px`,
                  }
                : undefined
            }
            type="text"
            inputMode={coarse ? "none" : undefined}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={MAX_WRITTEN_LENGTH}
            aria-describedby={coarse ? undefined : `${id}-help`}
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={(event) => {
              composing.current = false;
              tidyTyped(event.currentTarget);
            }}
            onInput={(event) => {
              if (
                !composing.current &&
                !(event.nativeEvent as InputEvent).isComposing
              )
                tidyTyped(event.currentTarget);
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                (composing.current ||
                  event.nativeEvent.isComposing ||
                  event.keyCode === 229)
              )
                event.preventDefault();
            }}
          />
          <button
            type="submit"
            className={`${s.writeControl} ${s.writeSubmit}`}
          >
            줄 넣기
          </button>
        </div>
        <div
          className={s.writeFeedback}
          data-tone={session.feedback?.tone}
          role="status"
        >
          {session.feedback && <Ink text={session.feedback.text} />}
        </div>
        {!coarse && (
          <div className={s.keyboardOptions}>
            <p id={`${id}-help`}>자판으로 쳐요 · Enter로 넣어요</p>
            <button
              type="button"
              className={s.writeControl}
              aria-controls={`${id}-keys`}
              aria-expanded={showKeys}
              onClick={() => setExpanded((value) => !value)}
            >
              화면 자판
            </button>
          </div>
        )}
        <div
          id={`${id}-keys`}
          className={s.writeKeypad}
          role="group"
          aria-label="수식 자판"
          hidden={!showKeys}
        >
          {keys.map((key) => (
            <button
              key={key}
              type="button"
              className={s.writeControl}
              onPointerDown={(event) => event.preventDefault()}
              onClick={(event) => insertKey(key, event.detail > 0)}
            >
              {key}
            </button>
          ))}
        </div>
      </form>
      {session.phase === "twin" ? (
        <button className={s.writeControl} type="button" onClick={onStop}>
          아직 모르겠어요
        </button>
      ) : (
        <HintLadder session={session} onHint={onHint} />
      )}
    </div>
  );
}

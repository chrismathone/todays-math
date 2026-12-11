import { arcadeRng } from "./rng";
import { answeredInTime, readingTargetMs, streakNext } from "./streak";
import type {
  ArcadeBoardCard,
  ArcadeMark,
  ArcadeSummary,
  ArcadeWrongItem,
} from "./types";

/**
 * 수학 오락실 C «복습판 뒤집기»의 계산 (꼴 · 근거는 `types.ts` 머리말).
 *
 * 3칸 × 4줄의 판. 칸마다 배운 개념 카드 한 장이 놓이고, 칸을 누르면 그 카드에 대한 «한 번 누르는 물음» 하나가 열린다.
 * 맞히면 칸이 뒤집히고, 틀리거나 «아직 모르겠어요»면 «다시 볼 칸»이 되어 다시 열 때 같은 카드의 다른 물음이 나온다.
 * 가로 세 칸이 다 뒤집히면 줄 완성, 열두 칸이 다 뒤집히면 판이 끝난다.
 *
 * 재료는 탐험 카드다 — 물음도 보기도 사람이 쓴 글에서만 나온다(보기를 기계로 지어내지 않는다 · 합의 2차).
 * 그래서 물음은 둘뿐이다: 뜻 문장의 빈칸 하나(다른 빈칸은 원래 낱말로 채워 보인다) · 함정 문장 ○×.
 * «예 모으기»는 여럿을 골라 확인하는 물음이라 넣지 않는다 — 한 번 누르기가 아니다.
 *
 * 이 판의 맞음 · 틀림은 그 판의 기록으로만 남는다(복습 일정 · 별을 건드리지 않는다). 계산은 전부 순수 함수이고
 * 상태는 그대로 직렬화된다 — 씨앗과 누른 차례가 같으면 같은 판이다. 난수는 `arcadeRng`, 시간은 인자로만 받는다.
 */

/** 판의 크기 — 폰도 PC 도 3칸 × 4줄이다(«줄 완성»의 뜻이 기기마다 달라지지 않게). */
export const BOARD_COLS = 3;
export const BOARD_ROWS = 4;
export const BOARD_SIZE = 12;

/** 판에 놓는 칸 수 — 12칸까지, 줄(세 칸)을 채우는 만큼만. 줄이 모자란 칸으로 끝나면 «줄 완성»을 셀 수 없다. */
const boardCount = (available: number) =>
  Math.min(BOARD_SIZE, Math.floor(available / BOARD_COLS) * BOARD_COLS);

/**
 * 씨앗 하나에서 쓰임새마다 다른 난수 줄기를 낸다(FNV-1a). 카드 · 몇 번째 · 쓰임새를 섞지 않으면 한 판의 열두 칸이
 * 모두 같은 물음 차례 · 같은 보기 자리로 나온다. 씨앗은 `arcadeRng` 와 같이 32비트 정수로 읽는다.
 */
function mixSeed(seed: number, ...parts: (string | number)[]): number {
  const text = [seed >>> 0, ...parts].join("|");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++)
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/**
 * 판에 올릴 카드 — 씨앗으로 시작 자리를 정해 이어진 차례로 12장. 낱장으로 뽑지 않는 것은 같은 단원의 카드가
 * 흩어지지 않게 하려는 것이다. 카드가 12장보다 적으면 3의 배수로 내려 있는 만큼.
 *
 * 목록은 고리로 본다(끝에 닿으면 처음으로 돌아가 잇는다 — 그때 판에는 목록의 끝 토막과 앞 토막이 함께 오른다).
 * 끝에서 멈추면 맨 앞 · 맨 뒤 카드는 가운데 카드의 1/12 만큼만 나온다(30장이면 19판에 한 번 대 열두 번) —
 * 첫 단원이 거의 안 나오는 복습판이 된다.
 * 고른 카드는 목록의 차례대로 놓는다(섞지 않는다) — 한 줄이 비슷한 개념으로 모이고, 꼭 12장인 목록은 늘 같은 자리다.
 */
export function pickBoardCards(
  cards: readonly ArcadeBoardCard[],
  seed: number,
): ArcadeBoardCard[] {
  const count = boardCount(cards.length);
  if (count === 0) return [];
  const start = arcadeRng(mixSeed(seed, "pick")).int(0, cards.length - 1);
  return cards.filter(
    (_, index) => (index - start + cards.length) % cards.length < count,
  );
}

export type BoardQuestion =
  | {
      kind: "blank";
      /** 묻는 빈칸 — 0 은 첫 빈칸, 1 은 둘째 빈칸. */
      blank: 0 | 1;
      /** 빈칸 앞뒤의 글 — 다른 빈칸은 원래 낱말로 채워져 있다. */
      before: string;
      after: string;
      /** 카드의 낱말 넷을 섞은 것. */
      choices: string[];
      answerIndex: number;
      /** 뜻 문장 전체 — `before + 정답 + after`. */
      why: string;
    }
  | { kind: "trap"; statement: string; answer: boolean; why: string };

/** 한 카드의 물음 셋 — 첫 빈칸 · 둘째 빈칸 · 함정 문장. */
const QUESTION_SLOTS = ["blank0", "blank1", "trap"] as const;

/**
 * 빈칸 하나를 묻는 물음. 보기는 카드의 낱말 넷 그대로다(맞는 낱말 둘 + 틀린 낱말 둘).
 * 다른 빈칸을 원래 낱말로 채워 보이므로 두 빈칸의 차례가 자유인 카드(`conceptOrderFree.ts`)도 정답이 하나다 —
 * 맞바꾼 답은 한 칸이 이미 채워져 있어 나올 수 없다.
 * 🔴 보기 넷 가운데 하나는 문장에 이미 보이는 낱말(다른 빈칸의 정답)이다. 틀린 낱말 둘은 채움 원장
 *    (`docs/reference/concept-terms/card-fillings-audit.json`)이 «거짓»으로 읽은 채움이지만, 이미 보이는 낱말을
 *    한 번 더 넣는 채움은 원장에 없다(문장 조립은 같은 조각을 두 번 못 쓴다). 그렇게 넣어도 참인 카드가 있다
 *    (2026-12-11 에 230장을 읽음) — 같은 말 되풀이: g3-length · g3-kilometer · g3-capacity · g3-mass ·
 *    g4-quarter-turn · g4-half-turn · g6-cross-product / 말이 된다: g3-segment · g3-table.
 *    이 카드들은 그 낱말을 고른 학생을 틀렸다고 한다. 막으려면 아래 `choices` 에서 그 낱말을 빼면(보기 셋)
 *    남는 오답이 모두 원장이 읽은 채움이 된다 — 보기 수는 합의(넷)라 여기서 바꾸지 않았다.
 */
function blankQuestion(
  card: ArcadeBoardCard,
  blank: 0 | 1,
  shuffleSeed: number,
): BoardQuestion {
  const [head, middle, tail] = card.pieces;
  const [first, second] = card.words;
  const choices = arcadeRng(shuffleSeed).shuffle(card.words);
  return {
    kind: "blank",
    blank,
    before: blank === 0 ? head : head + first + middle,
    after: blank === 0 ? middle + second + tail : tail,
    choices,
    answerIndex: choices.indexOf(blank === 0 ? first : second),
    why: head + first + middle + second + tail,
  };
}

/**
 * attempt(0부터 — 그 칸을 몇 번째 여는가)마다 물음 셋을 씨앗으로 정한 차례로 돌린다 — 다시 열면 다른 물음이다.
 * 넷째부터는 처음 물음으로 돌아간다. 차례는 카드마다 다르다(한 판의 첫 물음이 한 가지로 쏠리지 않게).
 * 보기는 열 때마다 새로 섞는다 — 같은 물음으로 돌아왔을 때 자리로 외워 맞히지 않게
 * (탐험의 `definitionOptions` 도 다시 묻는 판마다 새로 섞는다).
 */
export function boardQuestion(
  card: ArcadeBoardCard,
  attempt: number,
  seed: number,
): BoardQuestion {
  const turn =
    Number.isFinite(attempt) && attempt > 0 ? Math.floor(attempt) : 0;
  const order = arcadeRng(mixSeed(seed, card.id, "order")).shuffle(
    QUESTION_SLOTS,
  );
  const slot = order[turn % order.length];
  if (slot === "trap")
    return {
      kind: "trap",
      statement: card.trap,
      answer: card.truth,
      why: card.explanation,
    };
  return blankQuestion(
    card,
    slot === "blank0" ? 0 : 1,
    mixSeed(seed, card.id, "choices", turn),
  );
}

/**
 * 연속 정답의 «제때»를 가르는 목표 시간 — 보이는 글을 읽는 시간(`readingTargetMs`).
 * 빈칸 물음은 문장에 보기 넷까지 읽어야 고를 수 있으므로 보기의 글자도 센다.
 */
export function boardTargetMs(question: BoardQuestion): number {
  return readingTargetMs(
    question.kind === "blank"
      ? [question.before, question.after, ...question.choices].join(" ")
      : question.statement,
  );
}

export type BoardCellState = "closed" | "flipped" | "retry";
export type BoardCell = {
  card: ArcadeBoardCard;
  state: BoardCellState;
  /**
   * 이 칸을 연 횟수 — 여는 순간 오르고 답할 때는 그대로다. 묻는 동안과 풀이를 보는 동안 값이 같아서 화면이
   * «칸 번호 + 이 값»을 물음 하나의 열쇠(시간 재기 · 시간 막대)로 쓸 수 있다. 다음에 열 때 몇 번째 물음인지도 정한다.
   */
  attempts: number;
  /** 이 칸의 첫 답 — 다시 열어 맞혀도 바뀌지 않는다(점수 · 눈금 줄은 첫 답으로 센다). */
  firstMark: ArcadeMark | null;
};
/** 빈칸은 보기 번호(0 ~ 3) · 함정은 참/거짓 · null 은 «아직 모르겠어요». */
export type BoardPick = number | boolean | null;
export type BoardState = {
  seed: number;
  cells: BoardCell[];
  /** 열려 있는 칸(없으면 null)과 그 물음 — feedback 동안에도 남아 화면이 정답과 까닭을 보인다. */
  open: number | null;
  question: BoardQuestion | null;
  /** 방금 낸 답 — feedback 동안만. */
  feedback: { pick: BoardPick; mark: ArcadeMark } | null;
  /** 첫 답을 낸 칸의 차례 — 눈금 줄. */
  order: number[];
  streak: number;
  bestStreak: number;
  /** 방금 낸 답으로 연속 정답이 늘었나 — feedback 동안만 참일 수 있다(닫으면 내린다). */
  grew: boolean;
  /** 답하는 데 쓴 시간의 합 — 다시 연 칸의 답까지. */
  elapsedMs: number;
  /** 한 판 끝의 «틀린 것» — 첫 답이 틀렸거나 모른 칸마다 한 줄(그때의 물음으로). */
  missed: ArcadeWrongItem[];
  phase: "board" | "asking" | "feedback" | "done";
};

/**
 * 새 판 — 받은 차례대로 칸을 놓는다(고르는 것은 `pickBoardCards`). 12장을 넘으면 앞의 12장만, 줄을 못 채우는
 * 나머지는 버린다. 한 줄도 못 채우면 열 칸이 없으므로 처음부터 끝난 판이다(«board» 에 머물면 영영 못 끝난다).
 */
export function boardStart(
  cards: readonly ArcadeBoardCard[],
  seed: number,
): BoardState {
  const cells = cards
    .slice(0, boardCount(cards.length))
    .map((card): BoardCell => ({
      card,
      state: "closed",
      attempts: 0,
      firstMark: null,
    }));
  return {
    seed,
    cells,
    open: null,
    question: null,
    feedback: null,
    order: [],
    streak: 0,
    bestStreak: 0,
    grew: false,
    elapsedMs: 0,
    missed: [],
    phase: cells.length > 0 ? "board" : "done",
  };
}

/**
 * 칸을 연다 — 판을 보는 동안, 닫힌 칸과 «다시 볼 칸»만. 뒤집은 칸 · 없는 칸이면 상태 그대로.
 * 물음은 지금까지 연 횟수가 정하고(처음이면 0번째), 그 칸의 연 횟수가 하나 오른다.
 */
export function boardOpen(state: BoardState, cellIndex: number): BoardState {
  if (state.phase !== "board") return state;
  const cell = state.cells[cellIndex];
  if (!cell || cell.state === "flipped") return state;
  return {
    ...state,
    cells: state.cells.map((each, index): BoardCell =>
      index === cellIndex ? { ...each, attempts: each.attempts + 1 } : each,
    ),
    open: cellIndex,
    question: boardQuestion(cell.card, cell.attempts, state.seed),
    phase: "asking",
  };
}

/** 채점 — null 은 «아직 모르겠어요». 물음의 꼴과 답의 꼴이 안 맞으면(없는 보기 번호 포함) null. */
function markOf(question: BoardQuestion, pick: BoardPick): ArcadeMark | null {
  if (pick === null) return "pass";
  if (question.kind === "blank") {
    if (
      typeof pick !== "number" ||
      !Number.isInteger(pick) ||
      pick < 0 ||
      pick >= question.choices.length
    )
      return null;
    return pick === question.answerIndex ? "right" : "wrong";
  }
  if (typeof pick !== "boolean") return null;
  return pick === question.answer ? "right" : "wrong";
}

const PASS_LABEL = "모르겠어요";
const truthLabel = (value: boolean) => (value ? "맞다" : "틀리다");

/** 한 판 끝의 «틀린 것» 한 줄 — 그때 본 물음 그대로. 빈칸은 «( )»로 비워 적는다. */
function wrongItem(
  card: ArcadeBoardCard,
  question: BoardQuestion,
  pick: BoardPick,
): ArcadeWrongItem {
  if (question.kind === "blank")
    return {
      id: card.id,
      prompt: `${question.before}( )${question.after}`,
      mine:
        typeof pick === "number"
          ? (question.choices[pick] ?? PASS_LABEL)
          : PASS_LABEL,
      correct: question.choices[question.answerIndex] ?? "",
      why: question.why,
    };
  return {
    id: card.id,
    prompt: question.statement,
    mine: typeof pick === "boolean" ? truthLabel(pick) : PASS_LABEL,
    correct: truthLabel(question.answer),
    why: question.why,
  };
}

/**
 * 답을 낸다 — 묻는 동안에만. 맞으면 칸이 뒤집히고, 틀리거나 모르면 «다시 볼 칸»이 된다.
 * 연속 정답은 한 걸음 복습의 규칙 그대로(`streak.ts`)다. 점수 · 눈금 · 연속 정답 · «틀린 것»은 칸의 첫 답으로만 센다.
 * 걸린 시간은 화면이 잰 값이다. 음수 · 잴 수 없는 값(NaN · 무한대)이 와도 합이 깨지지 않게 0으로 적고 답은 버리지 않는다.
 * 잴 수 없는 값은 제때로 치지 않는다(`truth.ts` 와 같은 규칙) — 재지 못한 답으로 연속 정답을 늘리지 않는다.
 */
export function boardAnswer(
  state: BoardState,
  pick: BoardPick,
  elapsedMs: number,
): BoardState {
  const { open, question } = state;
  if (state.phase !== "asking" || open === null || !question) return state;
  const cell = state.cells[open];
  const mark = markOf(question, pick);
  if (!cell || !mark) return state;

  const measured = Number.isFinite(elapsedMs);
  const spent = measured && elapsedMs > 0 ? elapsedMs : 0;
  const first = cell.firstMark === null;
  const { streak, grew } = first
    ? streakNext(
        state.streak,
        mark,
        measured && answeredInTime(spent, boardTargetMs(question)),
      )
    : { streak: state.streak, grew: false };
  return {
    ...state,
    cells: state.cells.map((each, index): BoardCell =>
      index === open
        ? {
            ...each,
            state: mark === "right" ? "flipped" : "retry",
            firstMark: each.firstMark ?? mark,
          }
        : each,
    ),
    feedback: { pick, mark },
    order: first ? [...state.order, open] : state.order,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    grew,
    elapsedMs: state.elapsedMs + spent,
    missed:
      first && mark !== "right"
        ? [...state.missed, wrongItem(cell.card, question, pick)]
        : state.missed,
    phase: "feedback",
  };
}

/** 정답 · 까닭을 본 뒤 판으로 돌아간다 — 칸이 다 뒤집혔으면 판이 끝난다. */
export function boardClose(state: BoardState): BoardState {
  if (state.phase !== "feedback") return state;
  return {
    ...state,
    open: null,
    question: null,
    feedback: null,
    grew: false,
    phase: state.cells.every((cell) => cell.state === "flipped")
      ? "done"
      : "board",
  };
}

/** «그만하기» — 지금까지로 끝낸다. 열어 두고 답하지 않은 물음은 답이 아니다(칸의 상태 · 첫 답 · 눈금은 그대로, 연 횟수만 남는다). */
export function boardFinish(state: BoardState): BoardState {
  if (state.phase === "done") return state;
  return {
    ...state,
    open: null,
    question: null,
    feedback: null,
    grew: false,
    phase: "done",
  };
}

/** 세 칸이 다 뒤집힌 줄의 번호(0부터). 답을 낸 순간(feedback)부터 센다 — 화면이 닫기 전에 줄 완성을 알릴 수 있다. */
export function completedRows(state: BoardState): number[] {
  const rows: number[] = [];
  for (let row = 0; (row + 1) * BOARD_COLS <= state.cells.length; row++) {
    const cells = state.cells.slice(row * BOARD_COLS, (row + 1) * BOARD_COLS);
    if (cells.every((cell) => cell.state === "flipped")) rows.push(row);
  }
  return rows;
}

/**
 * 한 판 끝 — 다섯 게임이 같은 꼴로 낸다(`ArcadeSummary`). 점수는 첫 답으로 맞힌 칸이고, «맞혀 뒤집은 칸»에는
 * 다시 열어 맞힌 칸도 든다 — 두 수가 다를 수 있다.
 */
export function boardSummary(state: BoardState): ArcadeSummary {
  const marks = state.order.flatMap((index) => {
    const mark = state.cells[index]?.firstMark;
    return mark ? [mark] : [];
  });
  const count = (cellState: BoardCellState) =>
    state.cells.filter((cell) => cell.state === cellState).length;
  const retry = count("retry");
  return {
    game: "board",
    score: state.cells.filter((cell) => cell.firstMark === "right").length,
    total: state.cells.length,
    bestStreak: state.bestStreak,
    elapsedMs: state.elapsedMs,
    marks,
    wrong: [...state.missed],
    extras: [
      {
        label: "맞혀 뒤집은 칸",
        value: `${count("flipped")} / ${state.cells.length}`,
      },
      { label: "줄 완성", value: `${completedRows(state).length}줄` },
      ...(retry > 0 ? [{ label: "다시 볼 칸", value: `${retry}칸` }] : []),
    ],
    retryOnly: false,
  };
}

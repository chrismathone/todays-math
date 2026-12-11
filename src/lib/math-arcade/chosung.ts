import { arcadeRng } from "./rng";
import { answeredInTime, readingTargetMs, streakNext } from "./streak";
import type { ArcadeClozeItem, ArcadeMark, ArcadeSummary } from "./types";

/**
 * B «초성 빈칸» — 개념 문장의 빈칸 하나를 초성만 보고 낱말로 채운다.
 *
 * 이 파일은 초성 뽑기 · 답 견주기 · «한 판을 고르는 일» · «한 판의 걸음»(묻기 → 풀이 → 다음 … → 끝)을 한다.
 * 전부 순수 함수이고 상태는 JSON 으로 옮길 수 있는 값이다 — 난수는 씨앗에서, 걸린 시간은 화면이 재서 넘긴다.
 * 자모를 모으는 중간 상태(IME 조합)는 화면의 일이다 — 여기는 다 쓴 글만 받는다.
 * 학생 화면이 부르는 파일이라 은행 · 계약을 가져오지 않는다(재료는 서버가 `ArcadeClozeItem` 으로 뽑아 보낸다).
 */

/** 초성 열아홉 자 — 유니코드 한글 음절의 초성 차례. 화면에 홀로 설 수 있는 호환 자모(U+3131 ~)다. */
const CHOSUNG = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const FIRST_SYLLABLE = 0xac00; // 가
const LAST_SYLLABLE = 0xd7a3; // 힣
/** 초성 하나에 딸린 음절 수 — 중성 21 × 종성 28. */
const SYLLABLES_PER_CHOSUNG = 21 * 28;

/**
 * 글자마다 초성 — 한글 음절이면 그 초성, 아니면 그 글자 그대로(글자 수가 바뀌지 않는다).
 * 풀어 적힌 한글(NFD)은 음절로 모아 읽는다.
 */
export function chosungOf(text: string): string[] {
  return [...text.normalize("NFC")].map((char) => {
    const code = char.codePointAt(0) ?? 0;
    return code >= FIRST_SYLLABLE && code <= LAST_SYLLABLE
      ? CHOSUNG.charAt(
          Math.floor((code - FIRST_SYLLABLE) / SYLLABLES_PER_CHOSUNG),
        )
      : char;
  });
}

/** 공백으로 치는 글자 — `\s`(전각 공백 포함)에 폭 없는 공백을 더했다(붙여 넣은 글에 딸려 온다). */
const SPACES = /[\s\u200b-\u200d\u2060]+/g;
/** 앞뒤에서 걷는 문장부호 — 마침표 · 쉼표 · 느낌표 · 물음표 · 따옴표 · 괄호(전각 꼴 포함). */
const EDGE_MARK = "[.,!?·…~。，．！？'\"`‘’“”()\\[\\]{}（）「」『』〈〉《》]";
const EDGE_MARKS = new RegExp(`^${EDGE_MARK}+|${EDGE_MARK}+$`, "g");

/**
 * 견주기 전에 다듬는다 — 풀어 적힌 한글을 모으고(NFC), 공백을 모두 지우고, 앞뒤 문장부호를 걷는다.
 * 띄어쓰기와 마침표는 이 게임이 묻는 것이 아니다(«자연 수» · «자연수.» 는 «자연수» 다).
 */
export function normalizeHangulAnswer(text: string): string {
  return text.normalize("NFC").replace(SPACES, "").replace(EDGE_MARKS, "");
}

/** 쓴 글이 인정 답 가운데 하나와 같은가 — 양쪽을 다듬은 뒤 견준다. 다듬어 빈 글은 어떤 답과도 같지 않다. */
export function clozeMatches(
  input: string,
  accepted: readonly string[],
): boolean {
  const mine = normalizeHangulAnswer(input);
  return (
    mine !== "" &&
    accepted.some((answer) => normalizeHangulAnswer(answer) === mine)
  );
}

export const CHOSUNG_ROUND_SIZE = 10;

/** 한 판에 같은 딱지는 셋까지 — 재료가 되는 한. */
const LABEL_CAP = 3;

/**
 * 답마다 딱지 하나를 짝짓는다 — 딱지 하나는 `cap` 개까지 받는다. `count` 개를 짝지으면 그 짝(답 → 딱지)을, 못 하면 null.
 *
 * 답은 받은 차례(섞인 풀에 처음 나온 차례)대로 놓는다. 자리가 찬 딱지에는 «거기 든 답을 다른 딱지로 옮겨» 자리를 낸다
 * (이분 짝짓기의 늘림길). 자리가 남은 딱지에 놓기만 하면 길이 있는데도 막힌다 — 한 딱지에만 있는 답들이 들어갈 자리를
 * 두 딱지에 다 있는 답이 먼저 차지한 경우다.
 */
function matchLabels(
  byAnswer: ReadonlyMap<string, readonly ArcadeClozeItem[]>,
  count: number,
  cap: number,
): Map<string, string> | null {
  const held = new Map<string, string[]>(); // 딱지 → 거기 놓은 답
  const labelOf = new Map<string, string>(); // 답 → 놓인 딱지
  const place = (answer: string, tried: Set<string>): boolean => {
    for (const { label } of byAnswer.get(answer) ?? []) {
      if (tried.has(label)) continue;
      tried.add(label);
      const answers = held.get(label) ?? [];
      held.set(label, answers);
      if (answers.length < cap) {
        answers.push(answer);
        labelOf.set(answer, label);
        return true;
      }
      for (let at = 0; at < answers.length; at++) {
        if (!place(answers[at]!, tried)) continue;
        answers[at] = answer;
        labelOf.set(answer, label);
        return true;
      }
    }
    return false;
  };
  let placed = 0;
  for (const answer of byAnswer.keys()) {
    if (placed === count) break;
    if (place(answer, new Set())) placed += 1;
  }
  return placed === count ? labelOf : null;
}

/**
 * 씨앗으로 한 판을 고른다 — 같은 씨앗이면 같은 판이다.
 *
 * ⑴ 한 판에 같은 답이 두 번 나오지 않는다. 앞에서 친 낱말이 또 나오면 초성을 볼 것도 없다. 그래서 풀에 있는 답의
 *    가짓수가 `size` 보다 적으면 **그 가짓수만큼만** 낸다(같은 답으로 채우지 않는다).
 * ⑵ 같은 딱지는 재료가 되는 한 셋까지. 안 되면 상한을 한 칸씩 푼다.
 *
 * 풀을 섞어 처음 나오는 답부터 고르므로 문장이 많은 답(그 대단원의 중심 낱말)이 더 자주 뽑힌다.
 * 낸 차례는 섞인 차례 그대로다.
 */
export function pickChosungRound(
  pool: readonly ArcadeClozeItem[],
  seed: number,
  size: number = CHOSUNG_ROUND_SIZE,
): ArcadeClozeItem[] {
  const order = arcadeRng(seed).shuffle(pool);
  const byAnswer = new Map<string, ArcadeClozeItem[]>();
  for (const item of order) {
    const same = byAnswer.get(item.answer);
    if (same) same.push(item);
    else byAnswer.set(item.answer, [item]);
  }
  const wanted = Number.isNaN(size) ? 0 : Math.max(0, Math.floor(size));
  const count = Math.min(wanted, byAnswer.size);
  if (count === 0) return [];

  // 상한이 `count` 면 딱지 하나가 판을 다 받으므로 반드시 짝이 나온다.
  let cap = Math.min(LABEL_CAP, count);
  let labelOf = matchLabels(byAnswer, count, cap);
  while (!labelOf) labelOf = matchLabels(byAnswer, count, ++cap);

  const chosen = new Set<ArcadeClozeItem>();
  for (const [answer, label] of labelOf) {
    const item = byAnswer.get(answer)?.find((each) => each.label === label);
    if (item) chosen.add(item);
  }
  return order.filter((item) => chosen.delete(item));
}

/** 한글 낱말을 치는 시간의 어림 — 음절마다 1.5초(폰 자판 · 초등 기준의 출발점이다. 재서 정한 값이 아니다). */
const TYPING_MS_PER_SYLLABLE = 1500;

/**
 * 이 문장의 목표 시간 — 빈칸 밖의 글을 읽는 시간(`readingTargetMs`) + 답을 치는 시간.
 * 빈칸 낱말은 읽는 글자가 아니라 치는 글자다.
 */
export function chosungTargetMs(item: ArcadeClozeItem): number {
  return readingTargetMs(
    item.before + item.after,
    [...item.answer].length * TYPING_MS_PER_SYLLABLE,
  );
}

export type ChosungAnswer = {
  item: ArcadeClozeItem;
  /** 쓴 글(앞뒤 공백만 걷은 것). `null` 은 «아직 모르겠어요». */
  input: string | null;
  mark: ArcadeMark;
  elapsedMs: number;
  /** 제때(목표 시간의 1.5배 안) 답했는가 — 연속 정답은 제때 맞힌 답으로만 는다. */
  inTime: boolean;
};

export type ChosungState = {
  items: ArcadeClozeItem[];
  /** 지금 묻는(풀이 중이면 방금 답한) 문장의 자리. 판이 끝나면 `items.length`. */
  index: number;
  /** 답한 차례대로 — 문장마다 첫 답 하나뿐이다. */
  answers: ChosungAnswer[];
  streak: number;
  bestStreak: number;
  /** 방금 답으로 연속 정답이 늘었는가 — 다음 문장으로 가면 꺼진다. */
  grew: boolean;
  phase: "asking" | "feedback" | "done";
  /** 틀린 것만 다시 하는 판인가 — 기록에 넣지 않는다. */
  retryOnly: boolean;
};

export function chosungStart(
  items: readonly ArcadeClozeItem[],
  opts?: { retryOnly?: boolean },
): ChosungState {
  return {
    items: [...items],
    index: 0,
    answers: [],
    streak: 0,
    bestStreak: 0,
    grew: false,
    phase: items.length > 0 ? "asking" : "done",
    retryOnly: opts?.retryOnly ?? false,
  };
}

/**
 * 지금 문장에 답한다(asking → feedback). `input` 이 `null` 이면 «아직 모르겠어요» 다.
 * 빈 글("" · 공백뿐)은 답으로 받지 않는다 — 빈 칸으로 «확인» 을 눌러도 판이 넘어가지 않는다(모르면 따로 누르는 단추가 있다).
 * 묻는 중이 아니면 상태를 그대로 돌려준다. 걸린 시간의 음수 · 잴 수 없는 값(NaN · ∞)은 0 으로 적고,
 * 잴 수 없는 값은 제때로 치지 않는다.
 */
export function chosungAnswer(
  state: ChosungState,
  input: string | null,
  elapsedMs: number,
): ChosungState {
  const item = state.items[state.index];
  if (state.phase !== "asking" || !item) return state;
  const typed = input === null ? null : input.normalize("NFC").trim();
  if (typed !== null && typed.replace(SPACES, "") === "") return state;
  const mark: ArcadeMark =
    typed === null
      ? "pass"
      : clozeMatches(typed, item.accepted)
        ? "right"
        : "wrong";
  const measured = Number.isFinite(elapsedMs);
  const spent = measured && elapsedMs > 0 ? elapsedMs : 0;
  const inTime = measured && answeredInTime(spent, chosungTargetMs(item));
  const next = streakNext(state.streak, mark, inTime);
  return {
    ...state,
    answers: [
      ...state.answers,
      { item, input: typed, mark, elapsedMs: spent, inTime },
    ],
    streak: next.streak,
    bestStreak: Math.max(state.bestStreak, next.streak),
    grew: next.grew,
    phase: "feedback",
  };
}

/** 풀이를 보고 다음으로(feedback → asking, 마지막 문장이면 done). 풀이 중이 아니면 상태를 그대로 돌려준다. */
export function chosungNext(state: ChosungState): ChosungState {
  if (state.phase !== "feedback") return state;
  const index = state.index + 1;
  return {
    ...state,
    index,
    grew: false,
    phase: index < state.items.length ? "asking" : "done",
  };
}

/** 다시 풀 문장 — 틀림 · «아직 모르겠어요» 였던 것만, 낸 차례대로. `chosungStart(…, { retryOnly: true })` 로 연다. */
export function chosungRetryItems(state: ChosungState): ArcadeClozeItem[] {
  return state.answers
    .filter((answer) => answer.mark !== "right")
    .map((answer) => answer.item);
}

/** 한 판 끝 — 판 중간에 불러도 답한 데까지로 낸다(`total` 은 판의 문항 수). */
export function chosungSummary(state: ChosungState): ArcadeSummary {
  return {
    game: "chosung",
    score: state.answers.filter((answer) => answer.mark === "right").length,
    total: state.items.length,
    bestStreak: state.bestStreak,
    elapsedMs: state.answers.reduce((sum, answer) => sum + answer.elapsedMs, 0),
    marks: state.answers.map((answer) => answer.mark),
    wrong: state.answers
      .filter((answer) => answer.mark !== "right")
      .map(({ item, input }) => ({
        id: item.id,
        // 물었던 꼴(초성으로 가린 문장)과 답을 채운 문장.
        prompt: item.before + chosungOf(item.answer).join("") + item.after,
        mine: input ?? "모르겠어요",
        correct: item.answer,
        why: item.before + item.answer + item.after,
      })),
    extras: [],
    retryOnly: state.retryOnly,
  };
}

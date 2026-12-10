/**
 * 합성 음원을 다시 받아 적은 글과 원고를 견준다 — 결정적인 부분만 여기에 둔다.
 *
 *   · `lineErrors` — 문항 대화 전체를 한 번에 받아 적은 글을 원고의 문장들과 정렬해,
 *     틀린 곳(바뀜 · 빠짐 · 더함)을 **어느 문장에서 났는지**까지 가린다(다시 살 문장을 고르려고).
 *   · `longestInnerSilenceMs` — 조각 안의 긴 쉼(앞뒤를 자른 뒤). 낱말 오류율이 못 보는 «말 사이 멈춤».
 *   · `koreanCer` — 한국어 발문의 글자 오류율(띄어쓰기 · 문장 부호는 안 센다 · 숫자는 한자어 읽기로).
 */
import { alignWords, werTokens, type WerResult } from "./textMetrics";
import { sinoKorean } from "./korean";

export interface LineErrors {
  index: number;
  errors: number;
  substitutions: { ref: string; hyp: string }[];
  deletions: string[];
  insertions: string[];
}

export interface ItemTranscriptCheck extends WerResult {
  lines: LineErrors[];
}

/**
 * 전사기가 한 이름을 둘로 나눠 적은 것(«Minsu» → «Min su» · «Ji-su»)을 이름 하나로 붙인다.
 * 이름 글자 사이에 띄어쓰기 · 붙임표가 한 번씩 끼는 것만 받는다(다른 낱말로 바뀐 것은 그대로 틀림).
 */
export function joinSplitNames(
  hypothesis: string,
  names: Iterable<string>,
): string {
  let out = hypothesis;
  for (const name of names) {
    if (!/^[a-z]{4,}$/.test(name)) continue;
    const pattern = new RegExp(`\\b${name.split("").join("[\\s-]?")}\\b`, "gi");
    out = out.replace(pattern, (match) => (/[\s-]/.test(match) ? name : match));
  }
  return out;
}

/**
 * 한국 이름의 로마자 표기 차이를 하나로 — «Jisu» · «Jisoo», «Eunji» · «Unji» 는 같은 소리다.
 * 전사기가 표기만 다르게 적은 것을 «이름이 틀리게 들림»으로 세지 않으려고 쓴다.
 */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/oo|ou/g, "u")
    .replace(/eu/g, "u")
    .replace(/ee/g, "i")
    .replace(/ai/g, "a")
    .replace(/y/g, "i");
}

/**
 * 문장들(`lines`)과 받아 적은 글(`hypothesis`)을 낱말로 정렬한다. 더해진 낱말은 바로 앞 원고 낱말의
 * 문장에 단다(맨 앞이면 첫 문장). `criticalWords` 와 수는 `criticalMisses` 로 따로 모은다.
 */
export function lineErrors(
  lines: string[],
  hypothesis: string,
  criticalWords: Iterable<string> = [],
): ItemTranscriptCheck {
  const critical = new Set(criticalWords);
  const refTokens: string[] = [];
  const refLine: number[] = [];
  lines.forEach((line, index) => {
    for (const token of werTokens(line)) {
      refTokens.push(token);
      refLine.push(index);
    }
  });
  const nameByKey = new Map(
    [...critical]
      .filter((word) => /^[a-z]{3,}$/.test(word))
      .map((word) => [nameKey(word), word]),
  );
  const rawHyp = werTokens(joinSplitNames(hypothesis, critical));
  const hyp: string[] = [];
  for (let i = 0; i < rawHyp.length; i++) {
    const token = rawHyp[i];
    if (critical.has(token)) {
      hyp.push(token);
      continue;
    }
    // «Ji hoon» 처럼 둘로 나뉘고 표기도 다른 이름 — 붙인 것이 이름과 같은 소리면 하나로.
    const next = rawHyp[i + 1];
    const joined =
      next !== undefined && /^[a-z]+$/.test(token) && /^[a-z]+$/.test(next)
        ? nameByKey.get(nameKey(token + next))
        : undefined;
    if (joined && !nameByKey.has(nameKey(token))) {
      hyp.push(joined);
      i++;
      continue;
    }
    hyp.push(
      /^[a-z]+$/.test(token) ? (nameByKey.get(nameKey(token)) ?? token) : token,
    );
  }
  const ops = alignWords(refTokens, hyp);
  const perLine: LineErrors[] = lines.map((_, index) => ({
    index,
    errors: 0,
    substitutions: [],
    deletions: [],
    insertions: [],
  }));
  const result: ItemTranscriptCheck = {
    refWords: refTokens.length,
    substitutions: 0,
    deletions: 0,
    insertions: 0,
    wer: 0,
    criticalMisses: [],
    lines: perLine,
  };
  let refPos = 0;
  const isCritical = (token: string) =>
    critical.has(token) || /^\d/.test(token);
  for (const op of ops) {
    if (op.op === "equal") {
      refPos++;
      continue;
    }
    if (op.op === "ins") {
      const line = perLine[refLine[Math.max(refPos - 1, 0)] ?? 0];
      if (line) {
        line.insertions.push(op.hyp);
        line.errors++;
      }
      result.insertions++;
      continue;
    }
    const line = perLine[refLine[refPos]];
    if (op.op === "sub") {
      line.substitutions.push({ ref: op.ref, hyp: op.hyp });
      result.substitutions++;
      if (isCritical(op.ref))
        result.criticalMisses.push({ ref: op.ref, hyp: op.hyp });
    } else {
      line.deletions.push(op.ref);
      result.deletions++;
      if (isCritical(op.ref))
        result.criticalMisses.push({ ref: op.ref, hyp: null });
    }
    line.errors++;
    refPos++;
  }
  // 붙여 쓴 합성어(«light bulb» ↔ «lightbulb»)는 표기 차이 — 바뀜 하나와 빠짐(또는 더함) 하나가 한 낱말을 이루면 지운다.
  for (const line of perLine) {
    for (let k = line.substitutions.length - 1; k >= 0; k--) {
      const { ref, hyp: heard } = line.substitutions[k];
      const del = line.deletions.findIndex(
        (d) => heard === d + ref || heard === ref + d,
      );
      const ins = line.insertions.findIndex(
        (i) => ref === heard + i || ref === i + heard,
      );
      if (del < 0 && ins < 0) continue;
      line.substitutions.splice(k, 1);
      result.substitutions--;
      line.errors -= 2;
      if (del >= 0) {
        const [dropped] = line.deletions.splice(del, 1);
        result.deletions--;
        const miss = result.criticalMisses.findIndex(
          (m) => m.ref === dropped && m.hyp === null,
        );
        if (miss >= 0) result.criticalMisses.splice(miss, 1);
      } else {
        line.insertions.splice(ins, 1);
        result.insertions--;
      }
      const miss = result.criticalMisses.findIndex(
        (m) => m.ref === ref && m.hyp === heard,
      );
      if (miss >= 0) result.criticalMisses.splice(miss, 1);
    }
  }
  result.wer = refTokens.length
    ? (result.substitutions + result.deletions + result.insertions) /
      refTokens.length
    : 0;
  return result;
}

/**
 * 조각 안에서 가장 긴 조용한 구간(ms). `frameMs` 마다 최대 진폭을 보고 `threshold` 아래가 이어진 길이.
 * 조각의 앞뒤 쉼은 세지 않는다(이미 잘라 낸 조각을 넣는다고 보고, 첫 · 끝 소리 사이만 잰다).
 */
export function longestInnerSilenceMs(
  samples: Int16Array,
  sampleRate: number,
  frameMs = 20,
  threshold = 300,
): number {
  const frame = Math.max(1, Math.round((sampleRate * frameMs) / 1000));
  const loud: boolean[] = [];
  for (let start = 0; start < samples.length; start += frame) {
    let peak = 0;
    const end = Math.min(start + frame, samples.length);
    for (let i = start; i < end; i++) {
      const value = Math.abs(samples[i]);
      if (value > peak) peak = value;
    }
    loud.push(peak >= threshold);
  }
  const first = loud.indexOf(true);
  const last = loud.lastIndexOf(true);
  if (first < 0) return 0;
  let longest = 0;
  let run = 0;
  for (let i = first; i <= last; i++) {
    if (loud[i]) run = 0;
    else {
      run++;
      if (run > longest) longest = run;
    }
  }
  return longest * frameMs;
}

/** 견줄 한국어 글자 — 숫자는 한자어 읽기로, 띄어쓰기 · 문장 부호 · 따옴표는 지운다. 영어 낱말은 소문자로 둔다. */
export function koreanCompareChars(text: string): string[] {
  const spelled = text
    .normalize("NFC")
    .replace(/\d+/g, (digits) => sinoKorean(Number(digits)));
  return [...spelled.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")];
}

/**
 * 한국어 글자 오류율 — 레벤시테인 거리 / 원고 글자 수.
 * 원고에 영어 낱말(«Greenwood Science Camp»)이 섞이면 전사기는 그것을 한글로 받아 적는다(«그린우드…»).
 * 그때는 원고의 영어 글자를 빼고, 더해진 글자(받아 적은 음역)는 세지 않는다 — 한국어 발문을 놓치거나
 * 바꿔 읽은 것만 센다(`latinMixed: true`).
 */
export function koreanCer(
  reference: string,
  hypothesis: string,
): {
  refChars: number;
  distance: number;
  cer: number;
  latinMixed: boolean;
} {
  const latinMixed = /[A-Za-z]/.test(reference);
  const ref = koreanCompareChars(
    latinMixed ? reference.replace(/[A-Za-z][A-Za-z' .-]*/g, " ") : reference,
  );
  const hyp = koreanCompareChars(
    latinMixed ? hypothesis.replace(/[A-Za-z]+/g, " ") : hypothesis,
  );
  const ops = alignWords(ref, hyp);
  const distance = ops.filter(
    (op) => op.op !== "equal" && !(latinMixed && op.op === "ins"),
  ).length;
  return {
    refChars: ref.length,
    distance,
    cer: ref.length ? distance / ref.length : 0,
    latinMixed,
  };
}

export const CLIP_LIMITS = {
  /** 영어 조각 안쪽 멈춤 상한 — 두 문장짜리 말 차례의 쉼(0.4~0.7초)은 넘기지 않는다. */
  enInnerSilenceMs: 900,
  /** 한국어 안내 안쪽 멈춤 상한 — «N번.» 뒤 쉼이 있어 영어보다 넉넉히. */
  koInnerSilenceMs: 1200,
  /** 더함 + 빠짐 낱말이 이만큼이면 흠(짧은 말은 하나만 돼도). */
  enAddDrop: 2,
  shortLineWords: 4,
  koCer: 0.1,
  /**
   * 글 길이에 견준 조각 길이 — 세트 중앙값(초당 글자)의 이 배 밖이면 흠. 짧은 말(12자 미만)은 안 본다.
   * 하 세트 «Yes! I'll take the star cap with the cat.»(중앙값의 0.58배)는 뒤에 같은 말을 한 번 더 붙였는데
   * 조각 전사는 하나로 적었다(2026-12-10) — 길이가 그것을 가른다.
   */
  cpsRatio: [0.6, 1.7] as [number, number],
  cpsMinChars: 12,
} as const;

export type ClipVerdictInput =
  | {
      kind: "en";
      check: ItemTranscriptCheck;
      innerSilenceMs: number;
      speed?: number;
      pace?: ClipPace;
    }
  | {
      kind: "ko";
      cer: { distance: number; cer: number };
      innerSilenceMs: number;
      speed?: number;
      pace?: ClipPace;
    };

/** 조각의 빠르기 — 글자 수 · 초당 글자 · 같은 갈래(영어 말 · 한국어 안내) 중앙값. */
export interface ClipPace {
  chars: number;
  cps: number;
  medianCps: number;
}

/**
 * 조각 하나의 판정 — `defects` 가 비면 통과. `score` 는 다시 녹음한 것 가운데 고를 때 낮을수록 낫다.
 * 바뀜 한 낱말(«all right» → «alright» 같은 철자)은 흠으로 치지 않고 점수에만 넣는다.
 */
export function clipVerdict(input: ClipVerdictInput): {
  defects: string[];
  score: number;
} {
  const defects: string[] = [];
  let score = 0;
  // 느리게 읽힌 조각은 문장 사이 쉼도 길다 — 멈춤 상한을 빠르기로 나눈다.
  const stretch = 1 / (input.speed ?? 1);
  if (input.kind === "en") {
    const { check } = input;
    const addDrop = check.insertions + check.deletions;
    const short = check.refWords <= CLIP_LIMITS.shortLineWords;
    const droppedContent = check.lines
      .flatMap((line) => line.deletions)
      .filter((t) => t.length >= 4);
    if (
      addDrop >= CLIP_LIMITS.enAddDrop ||
      (short && addDrop >= 1) ||
      droppedContent.length
    )
      defects.push(`더함 ${check.insertions} · 빠짐 ${check.deletions}`);
    if (check.criticalMisses.length)
      defects.push(
        `수 · 이름 ${check.criticalMisses.map((m) => `${m.ref}→${m.hyp ?? "∅"}`).join(", ")}`,
      );
    const silenceLimit = CLIP_LIMITS.enInnerSilenceMs * stretch;
    if (input.innerSilenceMs > silenceLimit)
      defects.push(`멈춤 ${input.innerSilenceMs}ms`);
    score = addDrop * 2 + check.substitutions + check.criticalMisses.length * 3;
    if (input.innerSilenceMs > silenceLimit) score += 5;
  } else {
    if (input.cer.cer > CLIP_LIMITS.koCer)
      defects.push(`글자 오류 ${(input.cer.cer * 100).toFixed(0)}%`);
    const silenceLimit = CLIP_LIMITS.koInnerSilenceMs * stretch;
    if (input.innerSilenceMs > silenceLimit)
      defects.push(`멈춤 ${input.innerSilenceMs}ms`);
    score = input.cer.distance;
    if (input.innerSilenceMs > silenceLimit) score += 5;
  }
  const pace = input.pace;
  if (pace && pace.chars >= CLIP_LIMITS.cpsMinChars && pace.medianCps > 0) {
    const ratio = pace.cps / pace.medianCps;
    if (ratio < CLIP_LIMITS.cpsRatio[0]) {
      defects.push(`너무 김 ×${ratio.toFixed(2)}`);
      score += 4;
    } else if (ratio > CLIP_LIMITS.cpsRatio[1]) {
      defects.push(`너무 짧음 ×${ratio.toFixed(2)}`);
      score += 4;
    }
  }
  return { defects, score };
}

/**
 * 문항 단위 전사(학생이 듣는 이은 소리)에서 드러난 «문장이 되풀이됨 · 내용어가 빠짐»을 조각으로 돌려준다.
 * 조각 단위 전사는 «Hello? … Hello?» 같은 되풀이를 하나로 적어 버리는 일이 있어(2026-12-10 상 12번) 문항
 * 단위에서 다시 본다. 더해진 낱말이 모두 그 문장(또는 바로 다음 문장 — 정렬이 앞 문장에 다는 경우)의
 * 낱말이면 «되풀이», 4글자 이상 낱말이 빠지면 «빠짐». 바뀜(철자 · 표기)은 돌려주지 않는다.
 */
export function itemFeedback(
  lines: string[],
  check: ItemTranscriptCheck,
): { lineIndex: number; reason: string }[] {
  const out = new Map<number, string>();
  const tokensOf = (index: number) =>
    new Set(index < lines.length ? werTokens(lines[index]) : []);
  for (const line of check.lines) {
    if (line.insertions.length) {
      const own = tokensOf(line.index);
      const next = tokensOf(line.index + 1);
      if (line.insertions.every((t) => own.has(t)))
        out.set(line.index, `되풀이 ${line.insertions.join(" ")}`);
      else if (line.insertions.every((t) => next.has(t))) {
        // 다음 문장의 첫말이 한 번 더 들렸다 — 그 문장이 되풀이했는지, 이 문장 끝에 다음 말을 덧붙였는지
        // (상 12번 6 — «…for you? Yes.») 가를 수 없어 둘 다 돌려준다.
        out.set(line.index, `다음 말 덧붙음? ${line.insertions.join(" ")}`);
        out.set(line.index + 1, `되풀이? ${line.insertions.join(" ")}`);
      }
    }
    if (line.insertions.length >= 3 && !out.has(line.index))
      out.set(line.index, `덧붙음 ${line.insertions.length}낱말`);
    const dropped = line.deletions.filter((t) => t.length >= 4);
    if (dropped.length && !out.has(line.index))
      out.set(line.index, `빠짐 ${dropped.join(" ")}`);
  }
  return [...out]
    .map(([lineIndex, reason]) => ({ lineIndex, reason }))
    .sort((a, b) => a.lineIndex - b.lineIndex);
}

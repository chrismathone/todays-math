/**
 * 받아쓰기의 글자 판정 — 서버 `acceptedPrefix`(`src/lib/english/listening/practice/dictation.ts`)와 같은 규칙.
 * 학생 화면은 영어 울타리 때문에 그 파일을 부를 수 없어 여기 다시 적었다 — `listeningDictationLetter.test.ts` 가 두 벌을 묶는다.
 * 대소문자 · 따옴표 꼴(굽은 ’ 와 곧은 ') · 붙임표 꼴은 가리지 않는다.
 */
const fold = (c: string) =>
  c
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/[‐‑‒–—]/g, "-")
    .toLowerCase();

export const sameLetter = (answer: string, typed: string) =>
  fold(answer) === fold(typed);

/** 앞에서부터 맞는 글자 수 */
export function acceptedPrefix(answer: string, typed: string): number {
  let n = 0;
  while (
    n < answer.length &&
    n < typed.length &&
    sameLetter(answer[n]!, typed[n]!)
  )
    n++;
  return n;
}

/*
 * 한글 자판으로 친 글자를 같은 자리의 영문 키로(수정안 — 원장님 2026-12-14 «한글로 치더라도 알아서 영문 변환»).
 * 두벌식 자판의 키 자리 그대로 — 음절은 초성 · 중성 · 종성으로 풀고, 겹모음 · 겹받침은 친 차례대로 두 키(ㅘ → hk · ㄺ → fr).
 * 된소리(ㄲ · ㅃ …)와 ㅒ · ㅖ 는 Shift 키라 대문자로 돌려주지만 판정은 대소문자를 가리지 않는다.
 */
const INITIAL = "r R s e E f a q Q t T d w W c z x v g".split(" ");
const MEDIAL = "k o i O j p u P h hk ho hl y n nj np nl b m ml l".split(" ");
const FINAL = [
  "",
  ..."r R rt s sw sg e f fr fa fq ft fx fv fg a q qt t T d w c z x v g".split(
    " ",
  ),
];
/** 낱자(호환 자모 ㄱ U+3131 ~ ㅣ U+3163) 51개 */
const JAMO =
  "r R rt s sw sg e E f fr fa fq ft fx fv fg a q Q qt t T d w W c z x v g k o i O j p u P h hk ho hl y n nj np nl b m ml l".split(
    " ",
  );

export function hangulToKeys(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code >= 0xac00 && code <= 0xd7a3) {
      const i = code - 0xac00;
      out +=
        INITIAL[Math.floor(i / 588)]! +
        MEDIAL[Math.floor((i % 588) / 28)]! +
        FINAL[i % 28]!;
    } else if (code >= 0x3131 && code <= 0x3163) out += JAMO[code - 0x3131]!;
    else out += ch;
  }
  return out;
}

/**
 * 도형 라벨 글 → TeX. **조판기 둘이 같이 부르는 한 함수**다.
 *
 * 라벨을 조판하는 곳은 둘이다 — 서버(`src/lib/figure/mathjaxLabel.ts` — 지면 렌더 · 폭 표 굽기)와
 * 작업실 · 도형 편집기(`src/components/unified/figure-editor/mathjaxLabel.ts` — ③ 다시 그리기 · ④ 지면 ·
 * 개념 백지 그림). 둘이 이 함수를 따로 한 벌씩 들고 있었다. 2026-12-08 `%` 이스케이프와 영어 글월 부호를
 * 서버 쪽에만 넣었더니 작업실의 재작도에서 «(%)» 가 «(» 로 나갔다(원장님 신고 — 가로축 아래의 «(»).
 * 그래서 여기 한 곳에 둔다. 두 벌이 다시 생기면 `figureEnglishChartsStudio.test.ts` 가 운다.
 *
 * 라벨은 두 가지로 온다 — 이미 TeX 인 것(`$3x^\circ+5^\circ$`)과 **그냥 글**인 것
 * (`5 cm` · `70°`). 그냥 글을 TeX 수식으로 바로 먹이면 **낱말이 변수가 된다** —
 * `5 cm` 이 `5·c·m` 으로 읽혀 `cm` 이 기울어지고 사이가 붙는다(실측으로 그랬다).
 *
 * 그래서 글로 온 것은 옮겨 준다:
 *   · `°`        → `^\circ`
 *   · 낱말(영문 2자 이상) → `\mathrm{…}`   (단위·함수 이름은 정자체다)
 *   · 빈칸       → `\,`                    (수식의 가는 빈칸)
 * 홑 **소문자**(`x`·`a`·`l`)는 변수라 이탤릭 그대로 두고, 홑 **대문자**(`A`·`O`)는
 * **점 이름이라 정자체**로 돌린다 — 근거는 아래 주석에 실측으로 적었다.
 */

/**
 * **글월의 문장 부호** — 영어 시험 도표(2026-12-08 `elem_charts.py`)의 항목 이름 · 제목에서 온다.
 *
 * 수식 모드에서는 셋 다 틀리게 나온다: `’` 는 프라임(′)이 되고 뒤의 `s` 는 이탤릭 변수가 되며
 * («Children′𝑠»), 하이픈은 앞뒤에 여백을 얻은 빼기가 된다(«Ages 8 − 10» · «E − books»).
 * 그래서 이 글자들은 **글 모드**(`\text{}`)로 그린다.
 *
 * 🔴 **수학 라벨이 쓰지 않는 글자만** 여기 둔다 — 수학은 빼기에 ASCII `-` 를, 프라임에 `'`·`′` 를 쓴다.
 *    그래서 이 표는 수학 지면을 한 톨도 바꾸지 않는다(생성기 표본 6,998개 글에서 0건 — 실측).
 *    ASCII 하이픈 · 따옴표를 영어 글로 바꾸는 것은 **도표 엔진**이 한다(`elem_charts._words`).
 */
const PROSE_MARKS: Record<string, string> = {
  "\u2019": "\\text{\u2019}",
  "\u2018": "\\text{\u2018}",
  "\u2010": "\\text{-}",
  "\u2011": "\\text{-}",
  "\u2013": "\\text{\u2013}",
  "\u2014": "\\text{\u2014}",
};
const PROSE_MARK_RE = /[\u2018\u2019\u2010\u2011\u2013\u2014]/g;
/** 있나만 묻는 짝 — `g` 가 붙은 정규식의 `test` 는 `lastIndex` 를 남겨 다음 라벨에서 헛짚는다. */
const HAS_PROSE_MARK = /[\u2018\u2019\u2010\u2011\u2013\u2014]/;
/** 글월 부호로 이어진 낱말(«Children’s» · «E‐books») — 홑 소문자 `s` 까지 정자체로 묶는다. */
const PROSE_WORD_RE =
  /[A-Za-z0-9]+(?:[\u2018\u2019\u2010\u2011\u2013\u2014][A-Za-z0-9]*)+|[\u2018\u2019][A-Za-z]+/g;

/**
 * 수식(`$…$`) 라벨 안에서 **정자체로 두는 소문자 낱말** — 단위 · 함수 이름(2026-12-19 스캔 다시 그리기 9차).
 *
 * 종전에는 `$…$` 안의 영문 두 글자 이상을 전부 `\mathrm` 으로 묶었다. 그러면 `$y=ax$` 의 `ax` 가
 * 정자체로 찍혔다 — 수식 안의 소문자 곱은 변수(기울임)다(b0037 · b0039 — 그리는 쪽이 `a{x}` 로 우회했다).
 * 이제 `$…$` 안에서는 **소문자만으로 된 이어짐은 변수 곱**이고, 이 표에 있는 것만 정자체다.
 * 대문자가 든 이어짐(`AB` 점 이름 · `mL`)은 예전대로 정자체다. `$` 없는 글 라벨은 그대로다.
 * 같은 규칙이 파이썬 물러선 조판에도 있다(`label_markup._MATH_WORDS`) — 둘을 같이 고친다.
 */
export const MATH_WORDS = new Set([
  "cm", "mm", "km", "kg", "mg", "ml", "dl", "kl", "cal", "kcal", "sec", "min", "hr",
  "sin", "cos", "tan", "cot", "csc", "log", "ln", "lg", "exp", "lim", "max", "deg", "rad",
]);

function isMathVariableRun(word: string): boolean {
  return /^[a-z]+$/.test(word) && !MATH_WORDS.has(word);
}

export function toTex(label: string): string {
  let text = label.trim();
  // `$…$` 로 감싼 것은 **「이건 수식이다」는 뜻**이다 — 아래 «점 이름은 정자체»
  // 규칙을 걸지 않는다. 넓이 `S`·부피 `V` 처럼 홑 대문자를 **변수로** 쓰려면
  // 스펙에 `$S$` 라고 적으면 된다(손 예외 목록을 두지 않기 위한 탈출구).
  const wasMath =
    text.startsWith("$") && text.endsWith("$") && text.length >= 2;
  if (wasMath) {
    text = text.slice(1, -1);
  }
  // `%` 는 TeX 에서 **주석 기호**라 뒤의 글이 통째로 사라진다 — `(%)` 가 `(` 로,
  // `23.4%` 가 `23.4` 로 지면에 나갔다(2026-12-08 영어 도표에서 실측). 이미 `\%` 로
  // 적은 것은 두 번 이스케이프하지 않는다.
  text = text.replace(/(?<!\\)%/g, "\\%");
  if (/\\[a-zA-Z]/.test(text)) return text.replace(/°/g, "^\\circ ");
  // ⚠️ **낱말 → `\mathrm` 을 먼저** 하고 `°` 를 나중에 옮긴다. 순서를 바꾸면 방금
  //    넣은 `\circ` 의 `circ` 가 낱말로 잡혀 `\mathrm{circ}` 가 되고, 지면에
  //    `125^\mathrm{circ}` 같은 날 글자가 그대로 나간다(실측으로 그랬다).
  //
  // 🔴 **홑 대문자는 «점 이름»이라 정자체다.** TeX 기본은 홑 글자를 변수로 보고
  //    이탤릭으로 그리는데, 그러면 지면에서 **본문과 그림이 어긋난다** — 우리
  //    문항 본문은 이미 `$\mathrm{ABCD}$` 로 적는다(중2 닮음 한 파일에만 166곳).
  //    RPM 정본을 세어도 같다(`.rpm-src` 1-2 · 10~70쪽 · 그림 곁 낱글자 실측):
  //    `A`(정자체 145/153)·`B`·`C`·`D`·`O`(29/37) 가 **`EHsang-Plain`(정자체)**,
  //    소문자 `a`·`b`·`c`·`l`·`m`·`n`·`x`·`y` 는 **`EHsang-Italic`(이탤릭) 100%**.
  //    그래서 대문자만 정자체로 돌리고 소문자는 그대로 둔다.
  if (!wasMath && HAS_PROSE_MARK.test(text)) {
    // 글월 부호가 든 낱말은 글자 덩어리마다 정자체로 — 아래 일반 규칙은 홑 소문자를 변수(이탤릭)로 둔다.
    text = text.replace(PROSE_WORD_RE, (word) =>
      word.replace(/[A-Za-z]+/g, (run) => `\u0000${run}\u0001`),
    );
  }
  // 약어의 마침표(«U.S.» · «Mr.»)는 문장 부호 여백 없이 — 수식 모드의 `.` 은 뒤에 여백을 얻는다.
  // 글자 바로 뒤의 `.` 만 — 소수점(`3.5`)은 숫자 사이라 걸리지 않는다.
  if (!wasMath) text = text.replace(/([A-Za-z])\.(?=[A-Za-z\s]|$)/g, "$1{.}");
  const romanized = (
    wasMath
      ? text.replace(/[A-Za-z]{2,}/g, (word) =>
          isMathVariableRun(word) ? word : `\\mathrm{${word}}`,
        )
      : text.replace(
          /\u0000([A-Za-z]+)\u0001|[A-Za-z]{2,}|[A-Z]/g,
          (word, run?: string) => `\\mathrm{${run ?? word}}`,
        )
  ).replace(PROSE_MARK_RE, (mark) => PROSE_MARKS[mark]!);
  return romanized.replace(/ +/g, "\\,").replace(/°/g, "^\\circ ");
}

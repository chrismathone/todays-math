/**
 * 실제 LaTeX 명령 이름. **걸러 내는** 목록이라 상한이 아니다 —
 * 여기 없는 명령은 「못 잡는다」일 뿐 「없다」가 아니다.
 */
const COMMANDS = new Set([
  "angle",
  "circ",
  "overline",
  "underline",
  "triangle",
  "square",
  "dfrac",
  "frac",
  "tfrac",
  "sqrt",
  "times",
  "div",
  "cdot",
  "pm",
  "mp",
  "mathrm",
  "text",
  "textbf",
  "mathbf",
  "degree",
  "parallel",
  "perp",
  "sim",
  "cong",
  "equiv",
  "approx",
  "propto",
  "le",
  "ge",
  "leq",
  "geq",
  "ne",
  "neq",
  "ll",
  "gg",
  "pi",
  "theta",
  "alpha",
  "beta",
  "gamma",
  "delta",
  "omega",
  "phi",
  "sin",
  "cos",
  "tan",
  "log",
  "ln",
  "lim",
  "sum",
  "prod",
  "int",
  "left",
  "right",
  "begin",
  "end",
  "cases",
  "array",
  "matrix",
  "Rightarrow",
  "Leftarrow",
  "rightarrow",
  "leftarrow",
  "to",
  "mapsto",
  "cup",
  "cap",
  "subset",
  "in",
  "notin",
  "emptyset",
  "infty",
  "dots",
  "cdots",
  "ldots",
  "quad",
  "qquad",
  "overrightarrow",
  "overleftrightarrow",
  "overset",
]);

const CHUNK = /\$([^$]*)\$/g;
// 옛 판정은 `/(?<![\\{])\b([A-Za-z]{2,})/` 하나였다(BARE) — 아래 WORD 가 그 경계를 이어받는다.

// ────────────────────────────────────────────────────────────────────────
// 🔴 2026-12-16 — 옛 BARE 가 **구조적으로 못 본** 얼굴 셋. 서술형 적재분 20문항에 실렸다.
//
//   원천의 따옴표 문자열 "$\mathrm{OPR}$" 은 JS 가 `\m` 을 `m` 으로 먹어 `$mathrm{OPR}$` 이 되고,
//   도형 표기 교정이 그 안의 점 이름을 다시 감싸 `$mathrm{\mathrm{OPR}}$` 로 나갔다.
//
//   ① 붙은 낱말 — `$anglemathrm{\mathrm{BPC}}$`. `anglemathrm` 은 목록에 없는 한 낱말이다.
//   ② 중괄호 앞 낱말 — `$overleftrightarrow{mathrm{…}}$`. 역슬래시 없는 낱말 바로 뒤의 `{`
//      (실측: 문항 120,877개에서 이 꼴은 결함 6곳뿐 — 정상 수식에는 없다).
//   ③ 중괄호 바로 뒤 — `$30^{circ}$`. BARE 는 `{` 뒤를 일부러 뺐다(`\text{in}` 같은 글 칸 때문).
//      그래서 글 칸(`\mathrm{…}` · `\text{…}`)의 인자가 아닌 `{` 만 본다.
// ────────────────────────────────────────────────────────────────────────
// 호(`\overset{\frown}{…}`)와 풀이의 ∴ · ∵ — 위 목록(d226d2ec3 의 overleftrightarrow · overset)에 더한다.
for (const name of ["frown", "therefore", "because"]) COMMANDS.add(name);

/** 이 칸의 인자는 글이다 — 그 안의 `in` · `to` 는 명령이 아니다. */
const TEXT_ARGUMENT =
  /\\(?:mathrm|text|textrm|textbf|textit|mathbf|mathit|mathsf|texttt|operatorname|mbox|begin|end)$/;

/** BARE 의 `\b` 와 같은 경계(역슬래시 · 글자 · 숫자 뒤가 아님)에, `{` 바로 뒤도 본다. */
const WORD = /(?<![\\A-Za-z0-9_])[A-Za-z]{2,}/g;

/** 낱말이 명령 이름 둘 이상을 이어 붙인 것이면 그 이름들을 낸다(`anglemathrm` → angle · mathrm). */
function gluedCommands(word: string): string[] | null {
  if (word.length < 6 || COMMANDS.has(word)) return null;
  const best: (string[] | null)[] = [[]];
  for (let end = 1; end <= word.length; end++) {
    best[end] = null;
    for (let start = 0; start <= end - 2; start++) {
      const part = word.slice(start, end);
      if (best[start] && COMMANDS.has(part)) {
        best[end] = [...best[start]!, part];
        break;
      }
    }
  }
  const parts = best[word.length];
  return parts && parts.length >= 2 && parts.some((p) => p.length >= 4)
    ? parts
    : null;
}

interface Missing {
  index: number;
  word: string;
  /** 무엇이 빠졌는지 사람이 읽는 이름 */
  label: string;
  /** 확실히 되돌릴 수 있으면 그 글, 아니면 null(사람이 본다) */
  fix: string | null;
}

/** 수식 하나(달러 안쪽)에서 역슬래시가 빠진 명령 자리를 낸다 — 찾기와 후보정이 같이 쓴다. */
function missingBackslash(math: string): Missing[] {
  const out: Missing[] = [];
  for (const w of math.matchAll(WORD)) {
    const word = w[0];
    const index = w.index;
    if (math[index - 1] === "{") {
      const head = /\\[A-Za-z]+$/.exec(math.slice(0, index - 1))?.[0];
      if (head && TEXT_ARGUMENT.test(head)) continue;
    }
    if (COMMANDS.has(word)) {
      out.push({ index, word, label: word, fix: `\\${word}` });
      continue;
    }
    const glued = gluedCommands(word);
    if (glued) {
      const fix = glued.map((p) => `\\${p}`).join("");
      out.push({ index, word, label: glued.join("+"), fix });
    } else if (math[index + word.length] === "{")
      out.push({ index, word, label: `${word}{`, fix: null });
  }
  return out;
}

/** 이 글에 날 글자 명령이 있으면 그 이름들을 낸다. */
export function bareCommands(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(CHUNK))
    for (const hit of missingBackslash(m[1]!)) out.push(hit.label);
  return out;
}

// 제어문자가 된 역슬래시 — 뒤따르는 글자가 명령 이름을 마저 채울 때만 되돌린다.
const CONTROL_REPAIR: [pattern: RegExp, letter: string][] = [
  [/\t(imes|heta|ext|riangle|frac|an|o)(?![A-Za-z])/g, "t"],
  [/\f(rac|rown|orall)(?![A-Za-z])/g, "f"],
  [/\v(ec|arphi)(?![A-Za-z])/g, "v"],
  [/\x08(eta|ar|egin|ecause|inom)(?![A-Za-z])/g, "b"],
  [/\r(ightarrow|ight|ho)(?![A-Za-z])/g, "r"],
  [/\n(eq|e|otin|ot|abla|eg)(?![A-Za-z])/g, "n"],
];

/**
 * 후보정 — 역슬래시가 빠진 명령을 **이름이 확실한 것만** 되돌린다. 수식 `$…$` 안에서만 고친다.
 *
 *   `$mathrm{OPR}$` → `$\mathrm{OPR}$` · `$anglemathrm{BPC}$` → `$\angle\mathrm{BPC}$`
 *   `$30^{circ}$` → `$30^{\circ}$` · TAB+`imes` → `\times`
 *
 * 무엇인지 모르는 낱말(`foo{`)은 건드리지 않는다 — 고친 뒤에도 `deadBackslashHits` 가 울면
 * 그 글은 사람이 봐야 한다. 두 번 돌려도 같다(시험이 지킨다).
 */
export function repairDeadBackslash(text: string): string {
  return text.replace(CHUNK, (_, body: string) => {
    let math = body;
    for (const [pattern, letter] of CONTROL_REPAIR)
      math = math.replace(pattern, `\\${letter}$1`);
    const hits = missingBackslash(math).filter((h) => h.fix !== null);
    for (const h of hits.reverse())
      math =
        math.slice(0, h.index) + h.fix + math.slice(h.index + h.word.length);
    return `$${math}$`;
  });
}

// ────────────────────────────────────────────────────────────────────────
// 같은 뿌리의 **더 조용한 얼굴** — 역슬래시가 글자를 지운 게 아니라 **제어문자**가 됐다.
// ────────────────────────────────────────────────────────────────────────
/**
 * 🔴 `bareCommands` 는 이 부류를 **구조적으로 못 본다.**
 *
 *   `\times` → TAB + `imes` · `\frac` → 폼피드 + `rac` · `\beta` → 백스페이스 + `eta`
 *
 * 남은 조각(`imes`·`rac`)이 명령 이름이 아니라서 위 목록에 안 걸린다. 그리고 화면에서는
 * **그냥 붙어 보이는 글자**다 — 「지표가 실패를 셀 수 있는 형태인가」가 여기서 갈린다.
 * 실측으로 적재본 해설 5문항에 TAB 이 살아 있었다(2026-08-27).
 *
 * ⚠️ 줄바꿈·캐리지리턴은 본문에서 **정상**이다(해설이 여러 줄이다). 그래서 그 둘만
 *    수식 `$…$` **안**에서 센다. 밖에서까지 세면 해설 대부분이 거짓으로 걸린다.
 */
const CONTROL_ANYWHERE: [name: string, ch: string, from: string][] = [
  ["TAB", "\t", "times·theta·triangle·text·to"],
  ["폼피드", "\f", "frac·phi"],
  ["세로탭", "\v", "vec"],
  ["백스페이스", "\b", "beta·bar"],
  ["널", "\0", "-"],
];

/** 이 글에 죽은 역슬래시가 만든 제어문자가 있으면 그 이름들을 낸다. */
export function controlChars(text: string): string[] {
  const out: string[] = [];
  for (const [name, ch] of CONTROL_ANYWHERE) {
    if (text.includes(ch)) out.push(name);
  }
  for (const m of text.matchAll(CHUNK)) {
    if (m[1]!.includes("\n")) out.push("줄바꿈(수식안)");
    if (m[1]!.includes("\r")) out.push("캐리지리턴(수식안)");
  }
  return out;
}

/** 두 축을 한 번에 — 적재기·pre-push 가 이것만 부르면 축이 새지 않는다. */
export function deadBackslashHits(text: string): string[] {
  return [...bareCommands(text), ...controlChars(text)];
}

/** 무엇이 그 제어문자를 만드는지 사람에게 알려 준다. */
export function controlCharOrigins(): string {
  return CONTROL_ANYWHERE.map(([n, , from]) => `${n}←\\${from}`).join(" · ");
}

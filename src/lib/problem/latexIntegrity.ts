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
const BARE = /(?<![\\{])\b([A-Za-z]{2,})/g;
/**
 * 첨자 중괄호 안의 `circ` — `BARE` 는 `{` 뒤를 «명령의 인자»로 보고 건너뛰므로
 * `90^{circ}`(역슬래시가 먹힌 `90^{\circ}`)를 못 봤다(2026-12-16, 중3 서술형 8행).
 */
const BARE_SCRIPT = /[\^_]\{(circ)\}/g;

/** 이 글에 날 글자 명령이 있으면 그 이름들을 낸다. */
export function bareCommands(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(CHUNK)) {
    for (const r of m[1]!.matchAll(BARE)) {
      if (COMMANDS.has(r[1]!)) out.push(r[1]!);
    }
    for (const r of m[1]!.matchAll(BARE_SCRIPT)) out.push(r[1]!);
  }
  return out;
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

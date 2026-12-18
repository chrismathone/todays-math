/**
 * **수식 밖 TeX 명령** — 지면에 `\parallel` 이 글자 그대로 찍히는 문항을 막는 한 벌(2026-12-18).
 *
 * 꼴은 HWP 수식 경계에서 온다 — 한글 수식이 관계 기호 앞뒤에서 끊겨 `$l$\parallel $m$` ·
 * `$\overline{AD}$\parallel $\overline{EF}$\parallel $\overline{BC}$` · `$\triangle FAE$\backsim $\triangle FCB$` 가 됐다.
 * 제품 렌더러는 `$…$` 안만 조판하므로 밖의 `\parallel` 은 글자로 나간다. 2026-10-09 복구 때도 사람이 손으로 같은 것을
 * 고쳤다(`scripts/import/textbook/recovery-20261009/corrections-a-notes.txt` «수식 밖 parallel») — 규칙이 없어 되풀이됐다.
 *
 * 같은 판정을 세 곳이 읽는다:
 *   · DB CHECK `problem_no_bare_tex`(마이그레이션 `20261218200000_problem_no_bare_tex`) — content · solution · answer
 *   · 교과서 손질 `tidyHwpNotation`(합친다) · `hwpLeftovers`(남은 것을 «수식 밖 \cmd» 로 — 적재기가 잠근다)
 *   · 문항 저장 길의 앞 거름(`assertNoBareTex`)
 * 정규식을 고치면 `bareTex.test.ts` 가 JS 와 Postgres 를 같은 표본에 대어 견주고,
 * `problemNoBareTex.test.ts` 가 마이그레이션의 글과 견준다.
 *
 * ## 무엇이 «수식 밖 명령»인가
 * - 글에서 `$$…$$` · `$…$` 를 걷고(빈칸 하나로 — 걷은 자리 양옆이 붙어 새 명령이 생기지 않게) 남은 글에
 *   «역빗금 + 영문자»가 있으면. `\$` · `\\` · `\,` 처럼 뒤가 영문자가 아니면 아니다.
 * - 수식을 가르는 규칙은 `\$` 를 따로 보지 않는다(`$` 는 다 경계다) — 운영 94,285행에서 이 규칙이 센 값과 리드가 눈으로
 *   본 값이 같았다(11행 · 전부 HWP 경계 꼴).
 *
 * ## 정규식을 이렇게 쓴 까닭
 * - `$` 는 `[$]` 로 쓴다 — JS 문자열 · SQL 글 · 정규식 세 층에서 역빗금이 다르게 읽히는 일을 줄인다(`rasterFigure.ts` 와 같은 버릇).
 *   남는 역빗금은 `\\[A-Za-z]` 하나 — SQL 표준 문자열(`'…'`)에서는 글자 그대로 정규식에 간다.
 * - `$$…$$` 갈래가 앞이다. JS 는 앞 갈래를 먼저 고르고 Postgres(ARE)는 가장 긴 것을 고른다 — 이 둘은 `$$x$$` 에서 같다
 *   (`$$x$$` 가 `$$` 보다 길다). 표본 시험이 두 엔진의 답을 견준다.
 * - 대소문자를 가리는 `~` 로 쓴다(`[A-Za-z]` 가 둘 다 담는다).
 */

/** 규칙의 이름 — DB 제약 이름이자 거절 사유에 찍히는 낱말. */
export const BARE_TEX_CONSTRAINT = "problem_no_bare_tex";

/** 수식 한 덩이(`$$…$$` 또는 `$…$`). DB 와 JS 가 이 글 그대로를 쓴다. */
export const TEX_MATH_PATTERN = "[$][$][^$]*[$][$]|[$][^$]*[$]";
/** 수식을 걷은 글에서 찾는 명령. */
export const BARE_TEX_COMMAND_PATTERN = "\\\\[A-Za-z]";

const MATH_RE = new RegExp(TEX_MATH_PATTERN, "g");
const COMMAND_RE = /\\[A-Za-z]+/g;

function outsideMath(text: string): string {
  return text.replace(MATH_RE, " ");
}

/** 수식 밖에 남은 TeX 명령 — 처음 나온 차례로 한 번씩. 없으면 빈 배열. */
export function bareTexCommands(text: string | null | undefined): string[] {
  if (!text) return [];
  return [...new Set(outsideMath(text).match(COMMAND_RE) ?? [])];
}

/** 수식 밖에 TeX 명령이 남았나. */
export function hasBareTex(text: string | null | undefined): boolean {
  return bareTexCommands(text).length > 0;
}

/** 수식 둘 사이에 낀 명령 하나(사이는 빈칸 · 탭만) */
const BETWEEN_RE = /^[ \t]*(\\[A-Za-z]+)[ \t]*$/;

/**
 * `$A$\cmd $B$` 를 `$A \cmd B$` 로 합친다 — 사슬(`$A$\cmd $B$\cmd $C$`)도 한 수식으로.
 * 한 줄 수식(`$…$`) 둘 사이에 명령 하나만(사이는 빈칸 · 탭만) 낀 자리만 건드린다.
 * 못 합치는 꼴(수식 하나 옆 · 글이 섞임 · 명령 둘 · 줄바꿈 · `$$…$$`)은 그대로 둔다 — 판정(`bareTexCommands`)이 잡는다.
 */
export function joinBareTexRelations(text: string): string {
  if (!text || !text.includes("\\")) return text;
  // 글을 [글, 수식, 글, 수식, …, 글] 로 가른다 — 판정과 같은 수식 규칙
  const parts: string[] = [];
  let last = 0;
  for (const match of text.matchAll(MATH_RE)) {
    parts.push(text.slice(last, match.index), match[0]);
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));

  const inline = (segment: string) =>
    !segment.startsWith("$$") ? segment.slice(1, -1) : null;

  const out: string[] = [parts[0]!];
  for (let i = 1; i < parts.length; i += 2) {
    const math = parts[i]!;
    // out 의 끝은 [… 앞 수식, 사이 글] — 첫 수식이면 앞 수식이 없다
    const prevMath = out.length >= 3 ? out[out.length - 2]! : null;
    const between = out[out.length - 1]!;
    const command = BETWEEN_RE.exec(between)?.[1];
    const left = prevMath === null ? null : inline(prevMath);
    const right = inline(math);
    if (command && left !== null && right !== null) {
      // 앞 수식 · 사이 글을 걷어 내고 한 수식으로
      out.pop(); // 사이 글
      out.pop(); // 앞 수식
      out.push(`$${left.trimEnd()} ${command} ${right.trimStart()}$`);
    } else {
      out.push(math);
    }
    out.push(parts[i + 1]!);
  }
  return out.join("");
}

/**
 * SQL 술어 — 이 글의 수식 밖에 TeX 명령이 남았나. null 이면 null(CHECK 는 통과).
 * `column` 은 열 이름이나 식(`content` · `$1::text`) — 사용자 입력을 넣지 않는다.
 */
export function bareTexSql(column: string): string {
  return `(regexp_replace(${column}, '${TEX_MATH_PATTERN}', ' ', 'g') ~ '${BARE_TEX_COMMAND_PATTERN}')`;
}

/** 문항 표의 글 칸 — CHECK 가 보는 차례 그대로. */
export const BARE_TEX_COLUMNS = ["content", "solution", "answer"] as const;

/** DB CHECK 의 식 — `CHECK (…)` 안에 그대로 들어간다(마이그레이션 `20261218200000_problem_no_bare_tex`). */
export function bareTexCheckSql(): string {
  return BARE_TEX_COLUMNS.map((column) => `NOT ${bareTexSql(column)}`).join(
    " AND ",
  );
}

/**
 * 화면 저장 길(손등록 · 수정 · 변형 채택)의 거절 — 합친 뒤에도 남은 칸이 있으면 400 응답의 문구 · 칸별 상세, 없으면 null.
 * 문구는 리드 결정(2026-12-18): «수식 밖 명령이 있습니다: \parallel, \frac — $…$ 안에 넣어 주세요»(남은 명령을 쉼표로 · 처음 나온 차례).
 * `fields` 의 열쇠가 그대로 details 의 `field` 다(`items.1.solution` 처럼 경로를 넣어도 된다).
 */
export function bareTexRejection(
  fields: Record<string, string | null | undefined>,
): { message: string; details: { field: string; message: string }[] } | null {
  const details: { field: string; message: string }[] = [];
  const all = new Set<string>();
  for (const [field, value] of Object.entries(fields)) {
    const commands = bareTexCommands(value);
    if (commands.length === 0) continue;
    for (const command of commands) all.add(command);
    details.push({ field, message: `수식 밖 명령 ${commands.join(", ")}` });
  }
  if (details.length === 0) return null;
  return {
    message: `수식 밖 명령이 있습니다: ${[...all].join(", ")} — $…$ 안에 넣어 주세요`,
    details,
  };
}

/** 저장 앞 거름이 던지는 오류 — DB 500 대신 알아들을 수 있는 까닭으로. */
export class BareTexError extends Error {
  constructor(
    readonly field: string,
    readonly commands: string[],
  ) {
    super(
      `${field}의 수식($…$) 밖에 TeX 명령 ${commands.join(" ")} 이 남아 지면에 글자로 찍힙니다 — 수식 안으로 옮기세요(${BARE_TEX_CONSTRAINT}).`,
    );
    this.name = "BareTexError";
  }
}

/**
 * 칸마다 합치기를 건 값을 돌려준다(null 은 그대로). 값이 undefined 인 칸은 **빼고** 돌려준다 —
 * 부분 수정(PATCH)에 펼쳐 넣어도 보내지 않은 칸을 건드리지 않는다.
 */
export function joinBareTexFields<
  T extends Record<string, string | null | undefined>,
>(fields: T): T {
  const out = {} as T;
  for (const key of Object.keys(fields) as Array<keyof T>) {
    const value = fields[key];
    if (value === undefined) continue;
    out[key] = (
      typeof value === "string" ? joinBareTexRelations(value) : value
    ) as T[keyof T];
  }
  return out;
}

/** 합친 뒤에도 남았으면 던진다 — 저장 앞 거름. */
export function assertNoBareTex(
  fields: Record<string, string | null | undefined>,
): void {
  for (const [field, value] of Object.entries(fields)) {
    const commands = bareTexCommands(value);
    if (commands.length > 0) throw new BareTexError(field, commands);
  }
}

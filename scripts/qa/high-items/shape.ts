/** 문항의 겹침을 재는 열쇠. 내보내기와 운영 비교가 같이 쓴다. */
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

export const stemOf = (content: string) => {
  const { question, choices } = parseProblemContent(content);
  return choices.length ? question : content;
};
/**
 * 같은 식의 다른 표기를 하나로 모은다. 운영의 옛 행은 `x^{2}`, `\frac`, `\left(`로, 새 원작은 `x^2`,
 * `\dfrac`, `(`로 쓴다. 이것을 모으지 않으면 똑같은 문항도 «겹침 0»으로 나온다.
 */
export const notation = (text: string) =>
  text
    .replace(/\\[td]?frac(?![a-zA-Z])/g, "\\dfrac")
    .replace(/\\(?:left|right|displaystyle)(?![a-zA-Z])/g, "")
    .replace(/\\[,;:! ]/g, "")
    .replace(/([\^_])\{([a-zA-Z0-9])\}/g, "$1$2")
    .replace(/\\leqq?(?![a-zA-Z])/g, "\\le")
    .replace(/\\geqq?(?![a-zA-Z])/g, "\\ge")
    .replace(/\\mathrm\{([^{}]*)\}/g, "$1")
    .replace(/\\cdot(?![a-zA-Z])/g, "\\times")
    .replace(/\s+/g, "");
/** 같은 발문. 띄어쓰기와 표기 차이만 지운다. */
export const textKey = (content: string) =>
  notation(normalizeTaskText(stemOf(content)));
/** 수와 부호를 지운 발문. 같은 뼈대는 수만 바꾼 문항이다. */
export const skeleton = (content: string) =>
  textKey(content)
    .replace(/\\dfrac\{(-?\d+)\}\{(\d+)\}/g, "#")
    .replace(/\d+/g, "#")
    .replace(/[+-]/g, "±")
    .replace(/#(?=[a-zA-Z(\\])/g, "")
    // 조사는 수의 읽기에 따라 바뀐다.
    .replace(/\$(?:으로|로|이라|라|과|와|을|를|은|는|이|가)/g, "$~");
/** 문자의 이름까지 나온 차례로 바꾼 뼈대. `a+b`와 `x+y`로 물은 같은 구조를 찾는다. */
export function renamed(content: string): string {
  const seen = new Map<string, string>();
  return skeleton(content).replace(/\\[a-zA-Z]+|[a-zA-Z]/g, (t) =>
    t.startsWith("\\")
      ? t
      : (seen.get(t) ?? seen.set(t, `v${seen.size}`).get(t)!),
  );
}
/** 수식을 모두 지운 말. 이것까지 같으면 사람이 두 문항을 나란히 읽어 본다. */
export const wording = (content: string) =>
  stemOf(content)
    .replace(/\$[^$]*\$/g, "~")
    .replace(/~(?:으로|로|이라|라|과|와|을|를|은|는|이|가)(?=[ ,의])/g, "~")
    .replace(/\s+/g, "");

/** 문항의 겹침을 재는 열쇠. 내보내기와 운영 비교가 같이 쓴다. */
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

export const stemOf = (content: string) => {
  const { question, choices } = parseProblemContent(content);
  return choices.length ? question : content;
};
/** 같은 발문. 띄어쓰기와 표기 차이만 지운다. */
export const textKey = (content: string) => normalizeTaskText(stemOf(content));
/** 수와 부호를 지운 발문. 같은 뼈대는 수만 바꾼 문항이다. */
export const skeleton = (content: string) =>
  textKey(content)
    .replace(/\\dfrac\{(-?\d+)\}\{(\d+)\}/g, "#")
    .replace(/\d+/g, "#")
    .replace(/[+-]/g, "±")
    .replace(/#(?=[a-zA-Z(\\])/g, "")
    // 조사는 수의 읽기에 따라 바뀐다.
    .replace(/\$(?:으로|로|이라|라|과|와|을|를|은|는|이|가)(?= |,|의)/g, "$~");
/** 수식을 모두 지운 말. 이것까지 같으면 사람이 두 문항을 나란히 읽어 본다. */
export const wording = (content: string) =>
  stemOf(content)
    .replace(/\$[^$]*\$/g, "~")
    .replace(/~(?:으로|로|이라|라|과|와|을|를|은|는|이|가)(?=[ ,의])/g, "~")
    .replace(/\s+/g, "");

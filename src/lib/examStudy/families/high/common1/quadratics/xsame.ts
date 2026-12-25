/**
 * 이차함수 차시(HC10212~)의 확장 판이 쓰는 «같은 꼴» 열쇠와 후보 도구. 공용 `same.ts`는 고치지 않고 여기에 둔다.
 *
 * 제한된 범위에서 이차함수 a(x-h)²+k를 살피는 문항은 축에서 범위의 두 끝까지의 거리 (h-lo, hi-h)만이 풀이의
 * 판단을 정한다. 평행이동(x → x+c), 좌우 대칭(x → c-x), 함숫값의 배수와 더하는 상수(a, k), x의 배수(이차함수에서는
 * 함숫값의 배수와 같다)를 지우면 두 거리의 비만 남는다. 비가 같은 두 문항은 «수만 바꾼 같은 문항»이다.
 */
import { spread } from "../grid";
import type { HighCase } from "../../spec";

/**
 * 축이 범위 안인지 밖인지 밝히는 해설 줄(`kit.ts`의 `compare`가 쓰는 «그래프의 축 …», «꼭짓점의 …좌표 …»)이 채점
 * 줄 바로 앞에 따로 있으면 그 채점 줄의 만점 문장에 넣는다(HC10212 검토 — 꼭짓점을 왜 뺐는지 쓰지 않아도 만점이었다).
 */
export function axisInCriterion(item: HighCase): HighCase {
  const out: HighCase["steps"][number][] = [];
  const steps = item.steps;
  for (let i = 0; i < steps.length; i++) {
    const l = steps[i];
    const next = steps[i + 1];
    if (
      typeof l === "string" &&
      next !== undefined &&
      typeof next !== "string" &&
      /^(그래프의 축 |꼭짓점의 \$|축 \$x=[^$]+\$가 범위 (안|밖)에 있으므로)/.test(
        l,
      )
    ) {
      out.push([
        `${l} ${next[0]}`,
        ...next.slice(1),
      ] as unknown as HighCase["steps"][number]);
      i++;
      continue;
    }
    out.push(l);
  }
  return keepFive({ ...item, steps: out });
}

/** 정수를 읽은 소리의 끝에 받침이 있으면 «을», 없으면 «를»(2 이 · 4 사 · 5 오 · 9 구만 받침이 없다). */
export const eul = (n: number) =>
  [2, 4, 5, 9].includes(Math.abs(n) % 10) ? "를" : "을";

/** 해설 줄 i(채점 줄이 아닌 줄)를 바로 뒤의 채점 줄의 만점 문장 앞에 붙인다. 뒤에 채점 줄이 없으면 그대로 둔다. */
export function foldForward(item: HighCase, i: number): HighCase {
  const l = item.steps[i];
  const next = item.steps[i + 1];
  if (typeof l !== "string" || next === undefined || typeof next === "string")
    return item;
  const steps = [...item.steps];
  steps.splice(i, 2, [
    `${l} ${next[0]}`,
    ...next.slice(1),
  ] as unknown as HighCase["steps"][number]);
  return keepFive({ ...item, steps });
}

/** 채점 줄 i의 한 칸(1 부분 점수 · 2 허용 풀이 · 3 흔한 오류)의 문장 끝에 덧붙인다. */
export function addTo(
  item: HighCase,
  i: number,
  part: 1 | 2 | 3,
  text: string,
): HighCase {
  const l = item.steps[i];
  if (l === undefined || typeof l === "string") return item;
  const row = [...l] as string[];
  row[part] = `${row[part]} ${text}`;
  const steps = [...item.steps];
  steps[i] = row as unknown as HighCase["steps"][number];
  return { ...item, steps };
}

/** 해설 줄 i(채점 줄이 아닌 줄)를 바로 앞의 채점 줄의 만점 문장 끝에 붙인다. 앞에 채점 줄이 없으면 그대로 둔다. */
export function foldBack(item: HighCase, i: number): HighCase {
  const l = item.steps[i];
  const prev = item.steps[i - 1];
  if (typeof l !== "string" || prev === undefined || typeof prev === "string")
    return item;
  const steps = [...item.steps];
  steps.splice(i - 1, 2, [
    `${prev[0]} ${l}`,
    ...prev.slice(1),
  ] as unknown as HighCase["steps"][number]);
  return keepFive({ ...item, steps });
}

/**
 * 풀이는 다섯 줄 이상이어야 한다(`reasoning/adapter.ts`). 줄을 채점 줄에 합쳐 다섯 줄보다 적어지면, 채점 줄이 아닌 줄
 * 가운데 «…$이므로 …» 꼴을 «…$이다.»와 «따라서 …»의 두 줄로 나눈다.
 */
export function keepFive(item: HighCase): HighCase {
  const steps = [...item.steps];
  while (steps.length < 5) {
    // 두 문장이 든 줄이 있으면 문장에서 나눈다.
    const two = steps.findIndex(
      (l) => typeof l === "string" && /다\. (?=\S)/.test(l),
    );
    if (two >= 0) {
      const l = steps[two] as string;
      const at = l.search(/다\. (?=\S)/) + 2;
      steps.splice(two, 1, l.slice(0, at), l.slice(at + 1));
      continue;
    }
    // «$g(t)=전개식=완전제곱식$이다.»는 전개한 식과 완전제곱식을 두 줄로 나눈다.
    const chain = /\$([^$=]+)=([^$]+)=([^$=]*\^2[^$=]*)\$이다\.$/;
    const c = steps.findIndex((l) => typeof l === "string" && chain.test(l));
    if (c >= 0) {
      const l = steps[c] as string;
      const m = l.match(chain)!;
      steps.splice(
        c,
        1,
        l.replace(m[0], `$${m[1]}=${m[2]}$이다.`),
        `완전제곱식으로 고치면 $${m[1]}=${m[3]}$이다.`,
      );
      continue;
    }
    const i = steps.findIndex(
      (l) => typeof l === "string" && /\$이므로 /.test(l),
    );
    if (i < 0) break;
    const l = steps[i] as string;
    const at = l.indexOf("$이므로 ");
    steps.splice(
      i,
      1,
      `${l.slice(0, at)}$이다.`,
      `따라서 ${l.slice(at + "$이므로 ".length)}`,
    );
  }
  return { ...item, steps };
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/**
 * 축 h와 범위 [lo, hi]의 꼴. 두 거리를 최대공약수로 나누고 작은 것부터 쓴다(대칭이면 두 거리가 맞바뀐다).
 * 축이 범위 밖이면 한 거리가 음수이다. 축이 끝에 있으면 `0,1`.
 */
export function geo(h: number, lo: number, hi: number): string {
  const [p, q] = [h - lo, hi - h];
  if (!Number.isInteger(p * 2) || !Number.isInteger(q * 2))
    throw Error(`축이 정수가 아닙니다: ${h}`);
  const [u, v] = [p * 2, q * 2];
  const g = gcd(Math.abs(u), Math.abs(v)) || 1;
  const [s, t] = [u / g, v / g];
  return `${Math.min(s, t)},${Math.max(s, t)}`;
}
/** 범위에서 이차함수의 최댓값 · 최솟값을 구하는 문항들이 함께 쓰는 열쇠(묻는 값 · 조건과 답의 자리가 달라도 같다) */
export const core = (h: number, lo: number, hi: number) =>
  `f:${geo(h, lo, hi)}`;

/** 후보를 섞어 앞의 일부만 쓴다. 섞는 차례는 유형마다 정해져 있다. */
export const pick = <T>(list: readonly T[], salt: string, n = 2000): T[] =>
  spread(list, salt).slice(0, n);
/** 범위의 양 끝. 왼쪽 끝은 from~to, 길이는 2~maxL */
export const ranges = (from: number, to: number, maxL: number) => {
  const out: [number, number][] = [];
  for (let lo = from; lo <= to; lo++)
    for (let L = 2; L <= maxL; L++) out.push([lo, lo + L]);
  return out;
};
/** 정수 목록의 절댓값이 모두 lim 이하 */
export const within = (lim: number, ...values: number[]) =>
  values.every((v) => Number.isInteger(v) && Math.abs(v) <= lim);

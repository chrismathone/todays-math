/**
 * 평면좌표 유형 하나의 순수한 짝: 수의 범위(domain) · 공식으로 푼 답(solve) · 공식 없이 다시 구한 답(brute) · 갈래 ·
 * 겹침 열쇠. 저작 쪽(공용 틀의 spec)은 바탕이 올라온 뒤 이것을 감싸기만 한다. 공용 틀에 기대지 않는다.
 */
import type { P } from "./geom";
import { ratio } from "./key";

export type Kit<A, R> = {
  /** 설계 문서 §7 · §10 의 유형 id */
  id: string;
  domain: () => A[];
  /** 해설이 따라가는 길(공식) */
  solve: (a: A) => R;
  /** 공식 없이 다시 구한 수(전수 · 격자 · 돌림) — solve 와 같은 값을 숫자로 */
  brute: (a: A) => number[];
  /** solve 의 답을 숫자로 */
  num: (r: R) => number[];
  branch: (a: A) => string;
  key: (a: A) => string;
};

/** 범위를 훑어 검산이 맞고 열쇠가 겹치지 않는 것만 남긴다. 검산이 어긋나면 던진다. */
export function distinct<A, R>(kit: Kit<A, R>, tol = 1e-6): { args: A; answer: R; branch: string; key: string }[] {
  const seen = new Set<string>();
  const out: { args: A; answer: R; branch: string; key: string }[] = [];
  for (const args of kit.domain()) {
    let answer: R;
    try {
      answer = kit.solve(args);
    } catch {
      continue;
    }
    const [a, b] = [kit.num(answer), kit.brute(args)];
    if (a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > tol * Math.max(1, Math.abs(v))))
      throw new Error(`${kit.id}: 공식과 전수 검산이 다르다 ${JSON.stringify(args)} → ${a} / ${b}`);
    const key = kit.key(args);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ args, answer, branch: kit.branch(args), key });
  }
  return out;
}

/** 정수 격자의 점 */
export const grid = (lo: number, hi: number): P[] => {
  const out: P[] = [];
  for (let x = lo; x <= hi; x++) for (let y = lo; y <= hi; y++) out.push([x, y]);
  return out;
};
/** 축을 열쇠에 넣는 점 묶음(평행이동을 지우지 않을 때, 축이 대칭 · 회전을 따라 움직이게) */
export const AXIS = { x: [[-1000, 0], [1000, 0]] as P[], y: [[0, -1000], [0, 1000]] as P[] };
export { ratio };

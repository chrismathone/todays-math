/**
 * HC20109 «증명»의 도구. 점 · 선분의 표기와 길이의 글은 HC20104 의 것을, 칸을 바꾸어 보는 검사는 HC20305 의 것을 그대로 쓴다
 * (차시끼리 같은 뜻의 도구를 새로 짓지 않는다).
 */
export { P, seg, rootText, isSquare, gcd } from "../HC20104/kit";
export { steady } from "../HC20305/kit";

/** 세 길이로 삼각형이 되는가(넓이가 0 인 것은 뺀다) */
export const triangle = (a: number, b: number, c: number) =>
  a < b + c && b < c + a && c < a + b;
/** 세 변이 직각삼각형을 이룬다(가장 긴 변의 제곱이 나머지 둘의 제곱의 합) */
export const right = (a: number, b: number, c: number) => {
  const [x, y, z] = [a, b, c].sort((u, v) => u - v);
  return x! * x! + y! * y! === z! * z!;
};

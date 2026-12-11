/**
 * 화면의 시계 — 실전처럼의 «음성 끝 + 10초»와 경과 시간. 시험은 손으로 미는 시계를 넣는다(가짜 타이머와 RTL 의 기다림이 서로 막지 않게).
 */
export interface PracticeClock {
  now(): number;
  every(ms: number, fn: () => void): () => void;
  after(ms: number, fn: () => void): () => void;
}

export const realClock: PracticeClock = {
  now: () => Date.now(),
  every(ms, fn) {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  },
  after(ms, fn) {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  },
};

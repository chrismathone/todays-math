/** 음원 자리 — 화면은 «분:초», 저장은 밀리초 */
export function timeText(ms: number): string {
  const total = Math.max(0, Math.round(ms));
  const minutes = Math.floor(total / 60_000);
  const rest = total % 60_000;
  const seconds = String(Math.floor(rest / 1000)).padStart(2, "0");
  const fraction = rest % 1000;
  return `${minutes}:${seconds}${
    fraction ? `.${String(fraction).padStart(3, "0").replace(/0+$/u, "")}` : ""
  }`;
}

/** «0:07» · «1:02.5» · «7»(초)을 읽는다. 읽지 못하면 null */
export function timeMs(text: string): number | null {
  const found = /^(?:(\d{1,3}):)?(\d{1,4})(?:\.(\d{1,3}))?$/u.exec(text.trim());
  if (!found) return null;
  const seconds = Number(found[2]);
  if (found[1] !== undefined && seconds > 59) return null;
  return (
    Number(found[1] ?? 0) * 60_000 +
    seconds * 1000 +
    Number((found[3] ?? "").padEnd(3, "0"))
  );
}

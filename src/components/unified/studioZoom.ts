/**
 * «문제 추출» 원본 지면의 확대 — 값과 셈(원장님 2026-12-08).
 *
 * 확대 상태는 숫자 하나다. `0` 은 «전체 보기»(쪽 한 장이 칸에 다 들어오는 크기), `100` 은 «너비 맞춤»,
 * 그 밖은 쪽 폭에 대한 %. 화면(`StudioView`)은 숫자 칸 · 고르기 · Ctrl(⌘) + 휠 셋이 이 한 값을 같이 쓴다.
 * 자른 영역의 좌표는 지면에 대한 비율이라 이 값과 무관하다 — 여기서는 «보이는 크기»만 정한다.
 */

export const STUDIO_ZOOM_MIN = 25;
export const STUDIO_ZOOM_MAX = 400;
/** 고르기에 늘 서는 값 — 0 = 전체 보기 · 100 = 너비 맞춤. */
export const STUDIO_ZOOM_PRESETS = [0, 75, 100, 125, 150, 200] as const;

/** 휠 100px(마우스 한 칸) 에 약 10% — 곱셈이라 커질수록 한 칸의 폭도 커진다. */
const WHEEL_STEP = 1.1;
/** 휠 한 번이 아무리 커도 세 칸(≈ 33%)을 넘기지 않는다 — 트랙패드 튕김이 단숨에 끝까지 가지 않게. */
const WHEEL_MAX_PIXELS = 300;

export function clampStudioZoom(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.min(STUDIO_ZOOM_MAX, Math.max(STUDIO_ZOOM_MIN, value));
}

/** 숫자 칸에 적은 글 → 비율. 25~400 의 수만 받는다(«150» · «150%»). 글자 · 범위 밖은 `null`(직전 값으로 되돌린다). */
export function parseStudioZoom(text: string): number | null {
  const clean = text.trim().replace(/%$/, "").trim();
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const value = Math.round(Number(clean));
  return value >= STUDIO_ZOOM_MIN && value <= STUDIO_ZOOM_MAX ? value : null;
}

/**
 * 휠 한 번이 곱하는 배율. `deltaY < 0`(위로 · 오므린 반대 = 펴기)이면 1 보다 크다.
 * deltaMode 가 줄(파이어폭스 마우스) · 쪽이면 픽셀로 바꿔 같은 한 칸으로 읽는다.
 */
export function studioWheelFactor(event: {
  deltaY: number;
  deltaMode: number;
}): number {
  const unit =
    event.deltaMode === 1 ? 100 / 3 : event.deltaMode === 2 ? 400 : 1;
  const pixels = Math.max(
    -WHEEL_MAX_PIXELS,
    Math.min(WHEEL_MAX_PIXELS, event.deltaY * unit),
  );
  return Math.pow(WHEEL_STEP, -pixels / 100);
}

/** 고르기 선택지 — 목록에 없는 값(직접 넣은 것)은 «직접 n%» 로 차례에 맞춰 끼운다. */
export function studioZoomOptions(zoom: number): {
  value: number;
  label: string;
}[] {
  const values: number[] = [...STUDIO_ZOOM_PRESETS];
  const custom = !values.includes(zoom);
  if (custom) values.push(zoom);
  values.sort((a, b) => a - b);
  return values.map((value) => ({
    value,
    label:
      value === 0
        ? "전체 보기"
        : value === 100
          ? "너비 맞춤"
          : custom && value === zoom
            ? `직접 ${value}%`
            : `${value}%`,
  }));
}

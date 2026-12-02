"use client";
import s from "./scan.module.css";

/** 종이 한 장과 네 모서리의 작은 네모 — 찍기 전에 무엇이 사진에 들어와야 하는지 그림으로. */
function CornerPage() {
  const corners = [
    [6, 6],
    [46, 6],
    [6, 64],
    [46, 64],
  ];
  return (
    <svg className={s.cornerPage} viewBox="0 0 56 74" aria-hidden="true">
      <rect x="1" y="1" width="54" height="72" className={s.cornerDesk} />
      <rect x="4" y="4" width="48" height="66" className={s.cornerPaper} />
      {corners.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x + 2} cy={y + 2} r="5" className={s.cornerRing} />
          <rect x={x} y={y} width="4" height="4" className={s.cornerMark} />
        </g>
      ))}
    </svg>
  );
}

/**
 * 찍기 전 안내 — 원장님 2026-12-02 «확 눈에 띄어야 찍을 수 있겠어».
 * 운영 사진 셋이 모두 모서리 표식이 잘려 사진 위 첨삭이 그려지지 않았다.
 */
export function ScanCornerGuide() {
  return (
    <div className={s.cornerGuide} role="note">
      <CornerPage />
      <div>
        <strong>네 모서리의 작은 네모가 모두 사진에 들어와야 합니다.</strong>
        <p>
          종이 둘레에 책상이 조금 보이게 한 걸음 떨어져서 찍어 주세요. 하나라도
          잘리면 사진 위에 첨삭을 쓸 수 없습니다.
        </p>
      </div>
    </div>
  );
}

/** 모서리를 맞추지 못한 사진 — 다시 찍기를 먼저 권하고, 그래도 올릴 길을 남긴다. */
export function ScanCornerRetry({
  onRetake,
  onProceed,
  onCancel,
}: {
  onRetake: () => void;
  onProceed: () => void;
  onCancel: () => void;
}) {
  return (
    <div className={s.cornerLayer}>
      <div
        className={s.cornerRetry}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="scan-corner-title"
      >
        <CornerPage />
        <h2 id="scan-corner-title">
          모서리 네모가 사진에 다 들어오지 않았습니다
        </h2>
        <p>
          종이 둘레에 책상이 조금 보이게 한 걸음 떨어져서 다시 찍어 주세요.
          이대로 올리면 답은 읽고 채점하지만 사진 위 첨삭은 그려지지 않습니다.
        </p>
        <div className={s.actions}>
          <button type="button" className={s.primary} onClick={onRetake}>
            다시 찍기
          </button>
          <button type="button" onClick={onProceed}>
            이대로 올리기
          </button>
          <button type="button" onClick={onCancel}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

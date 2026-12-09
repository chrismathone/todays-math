import type {
  ScanBox,
  ScanLayoutPage,
} from "@/contracts/conceptBlankScanIssued.contract";
import {
  scanRegistrationSchema,
  type ScanRegistration,
} from "@/contracts/conceptBlankScanPhoto.contract";

export type ScanPoint = { x: number; y: number };
export type ScanPixels = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
};
export type ScanQrGeometry = { version: number; corners: ScanPoint[] };

export function projectScanPoint(
  h: readonly number[],
  p: ScanPoint,
): ScanPoint {
  const divisor = h[6] * p.x + h[7] * p.y + h[8];
  if (!Number.isFinite(divisor) || Math.abs(divisor) < 1e-10)
    return { x: NaN, y: NaN };
  return {
    x: (h[0] * p.x + h[1] * p.y + h[2]) / divisor,
    y: (h[3] * p.x + h[4] * p.y + h[5]) / divisor,
  };
}

/** Four non-collinear correspondences. Partial pivoting rejects singular/unstable fits. */
export function fitScanHomography(
  from: readonly ScanPoint[],
  to: readonly ScanPoint[],
): number[] | null {
  if (
    from.length !== 4 ||
    to.length !== 4 ||
    [...from, ...to].some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))
  )
    return null;
  const a = from.flatMap(({ x, y }, i) => {
    const { x: u, y: v } = to[i];
    return [
      [x, y, 1, 0, 0, 0, -u * x, -u * y, u],
      [0, 0, 0, x, y, 1, -v * x, -v * y, v],
    ];
  });
  for (let column = 0; column < 8; column++) {
    let pivot = column;
    for (let row = column + 1; row < 8; row++)
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row;
    if (Math.abs(a[pivot][column]) < 1e-9) return null;
    [a[column], a[pivot]] = [a[pivot], a[column]];
    const scale = a[column][column];
    for (let j = column; j <= 8; j++) a[column][j] /= scale;
    for (let row = 0; row < 8; row++)
      if (row !== column) {
        const factor = a[row][column];
        for (let j = column; j <= 8; j++) a[row][j] -= factor * a[column][j];
      }
  }
  const h = [...a.map((row) => row[8]), 1];
  return h.every(Number.isFinite) ? h : null;
}

function boxPoints(box: ScanBox): ScanPoint[] {
  return [
    { x: box.x, y: box.y },
    { x: box.x + box.width, y: box.y },
    { x: box.x + box.width, y: box.y + box.height },
    { x: box.x, y: box.y + box.height },
  ];
}

/** Issued QR uses M correction and four quiet modules; jsQR corners exclude that margin. */
export function scanQrDataCorners(box: ScanBox, version: number): ScanPoint[] {
  if (!Number.isInteger(version) || version < 1 || version > 40)
    throw new RangeError("QR 판을 확인할 수 없습니다.");
  const modules = 17 + 4 * version,
    inset = 4 / (modules + 8);
  return boxPoints({
    x: box.x + box.width * inset,
    y: box.y + box.height * inset,
    width: box.width * (1 - 2 * inset),
    height: box.height * (1 - 2 * inset),
  });
}

const distance = (a: ScanPoint, b: ScanPoint) =>
  Math.hypot(a.x - b.x, a.y - b.y);
function localScale(h: number[], p: ScanPoint) {
  const center = projectScanPoint(h, p);
  return Math.min(
    distance(center, projectScanPoint(h, { x: p.x + 1, y: p.y })),
    distance(center, projectScanPoint(h, { x: p.x, y: p.y + 1 })),
  );
}

const ISOLATION_MAX_INK = 0.04;

/** Version 1 marks are 3mm hollow squares, .6mm stroke, centred at the frozen locations. */
export function scanMarkerCandidates(
  image: ScanPixels,
  predicted: ScanPoint,
  scale: number,
): ScanPoint[] {
  if (
    !Number.isFinite(scale) ||
    scale < 1 ||
    scale > 40 ||
    !Number.isFinite(predicted.x + predicted.y)
  )
    return [];
  const radius = Math.min(800, Math.ceil(scale * 40));
  const left = Math.max(0, Math.floor(predicted.x - radius)),
    top = Math.max(0, Math.floor(predicted.y - radius));
  const right = Math.min(image.width, Math.ceil(predicted.x + radius)),
    bottom = Math.min(image.height, Math.ceil(predicted.y + radius));
  const w = right - left,
    h = bottom - top;
  if (w <= 0 || h <= 0) return [];
  const dark = new Uint8Array(w * h),
    queue = new Int32Array(w * h);
  const luminance = (x: number, y: number) => {
    const i = (y * image.width + x) * 4,
      alpha = image.data[i + 3] / 255;
    return (
      alpha *
        (image.data[i] * 0.2126 +
          image.data[i + 1] * 0.7152 +
          image.data[i + 2] * 0.0722) +
      (1 - alpha) * 255
    );
  };
  // 밝기는 둘레 종이에 견준다(2026-11-25 실제 폰 사진: 그늘진 종이 155 · 책상 배경이 고정 문턱 110 을 넘나들었다).
  const lum = new Float32Array(w * h),
    integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const value = luminance(x + left, y + top);
      lum[y * w + x] = value;
      row += value;
      integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + row;
    }
  }
  const half = Math.max(4, Math.round(scale * 4));
  const localMean = (x: number, y: number) => {
    const x0 = Math.max(0, x - half),
      y0 = Math.max(0, y - half),
      x1 = Math.min(w, x + half + 1),
      y1 = Math.min(h, y + half + 1);
    return (
      (integral[y1 * (w + 1) + x1] -
        integral[y0 * (w + 1) + x1] -
        integral[y1 * (w + 1) + x0] +
        integral[y0 * (w + 1) + x0]) /
      ((x1 - x0) * (y1 - y0))
    );
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const value = lum[y * w + x],
        mean = localMean(x, y);
      dark[y * w + x] = value < mean * 0.78 && value < mean - 24 ? 1 : 0;
    }
  const ink = dark.slice();
  /** 둘레 띠의 잉크 비율 — 표식은 빈 여백에 홀로 찍힌다. */
  const ringInk = (x0: number, y0: number, x1: number, y1: number) => {
    const side = Math.max(x1 - x0, y1 - y0) + 1,
      inner = Math.max(2, Math.round(side * 0.15)),
      outer = Math.round(side * 0.8);
    let inked = 0,
      total = 0;
    for (let y = Math.max(0, y0 - outer); y <= Math.min(h - 1, y1 + outer); y++)
      for (
        let x = Math.max(0, x0 - outer);
        x <= Math.min(w - 1, x1 + outer);
        x++
      ) {
        if (
          x >= x0 - inner &&
          x <= x1 + inner &&
          y >= y0 - inner &&
          y <= y1 + inner
        )
          continue;
        total++;
        inked += ink[y * w + x];
      }
    return total ? inked / total : 1;
  };
  const candidates: ScanPoint[] = [];
  for (let index = 0; index < dark.length; index++) {
    if (!dark[index]) continue;
    let take = 0,
      put = 1,
      minX = w,
      maxX = 0,
      minY = h,
      maxY = 0;
    queue[0] = index;
    dark[index] = 0;
    while (take < put) {
      const p = queue[take++],
        x = p % w,
        y = Math.floor(p / w);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      for (const n of [
        x > 0 ? p - 1 : -1,
        x < w - 1 ? p + 1 : -1,
        y > 0 ? p - w : -1,
        y < h - 1 ? p + w : -1,
      ]) {
        if (n >= 0 && dark[n]) {
          dark[n] = 0;
          queue[put++] = n;
        }
      }
    }
    const cw = maxX - minX + 1,
      ch = maxY - minY + 1,
      fill = put / (cw * ch);
    // Reject clipped components, text specks, solid blobs and grossly non-square candidates.
    if (
      minX === 0 ||
      minY === 0 ||
      maxX === w - 1 ||
      maxY === h - 1 ||
      cw < scale * 2.25 ||
      ch < scale * 2.25 ||
      cw > scale * 4.5 ||
      ch > scale * 4.5 ||
      cw / ch < 0.5 ||
      cw / ch > 2 ||
      fill < 0.25 ||
      fill > 0.88
    )
      continue;
    const point = { x: left + (minX + maxX) / 2, y: top + (minY + maxY) / 2 };
    // 속이 빈 네모: 가운데는 둘레 종이만큼 밝아야 한다.
    const cx = Math.round(point.x) - left,
      cy = Math.round(point.y) - top;
    if (lum[cy * w + cx] < localMean(cx, cy) * 0.9) continue;
    // 인쇄 글자 «ㅁ» 도 속이 빈 네모다 — 이웃 글자가 둘레에 잉크를 남긴다(2026-11-27 가상 정면 사진).
    if (ringInk(minX, minY, maxX, maxY) > ISOLATION_MAX_INK) continue;
    candidates.push(point);
  }
  return candidates;
}

/**
 * 네 표식이 맞춘 종이에서 QR 이 이만큼 안에 있어야 한다(mm). 이 값이 맞는 조합 하나만 남긴다.
 * 처음 값 1.25 는 설계값이었다. 2026-12-04 운영 지면(b36ed0f5)을 재 보니, 반듯이 편 사진에서도
 * 인쇄된 QR 이 지면 좌표보다 0.5~0.8mm 아래에 있었다(통과한 1쪽 0.78). 종이가 3mm 쯤 휘면 1.25 를 넘어
 * «모서리가 안 보인다»로 거절됐다. 틀린 표식(글자 «ㅁ» 등)을 고르면 QR 이 수 mm ~ 수십 mm 어긋나므로
 * 2.5 로도 가른다. 여러 조합이 맞으면 여전히 거절한다.
 */
export const SCAN_QR_TOLERANCE_MM = 2.5;

/** 맞추지 못한 까닭을 오류 기록에 남기려고 — 화면 문구는 하나다(SCAN_CORNERS_MISSING). */
export type ScanRegistrationDiagnosis = {
  /** 표식마다 찾은 후보 수 — tl · tr · br · bl 차례 */
  candidates: number[];
  /** 네 후보 조합 가운데 QR 과 가장 가까웠던 오차(mm) — 조합을 못 만들었으면 null */
  bestQrErrorMm: number | null;
  /** QR 은 맞았는데 종이 귀가 사진 밖으로 나간 조합 수 */
  offPage: number;
  /** 모든 검사를 지난 조합 수 — 1 이어야 맞춘 것이다 */
  matches: number;
};

/** QR predicts the search only. Four separate marks fit the page; QR is the independent check. */
export function registerScanPhoto(
  image: ScanPixels,
  layout: ScanLayoutPage,
  qr: ScanQrGeometry,
  diagnose?: (diagnosis: ScanRegistrationDiagnosis) => void,
): ScanRegistration {
  const uncertain = (reason: string): ScanRegistration => ({
    version: 1,
    status: "uncertain",
    reason,
  });
  if (
    !Number.isInteger(image.width) ||
    !Number.isInteger(image.height) ||
    image.width <= 0 ||
    image.height <= 0 ||
    image.width * image.height > 16_000_000 ||
    image.data.length !== image.width * image.height * 4
  )
    return uncertain("사진 크기를 확인할 수 없습니다. 다시 찍어 주세요.");
  // 채점표 쪽에는 QR · 표식이 없다 — 학생지 쪽만 맞춘다.
  const { qr: layoutQr, markers } = layout;
  if (!layoutQr || !markers)
    return uncertain("이 쪽은 맞출 표식이 없습니다. 학생지를 찍어 주세요.");
  const sourceQr = scanQrDataCorners(layoutQr, qr.version);
  // A projective fit to a small QR can explode far away from that QR. Use only an
  // affine search hint from its three near corners; the marks alone fit perspective.
  const [tl, tr, , bl] = qr.corners;
  if (!tl || !tr || !bl)
    return uncertain("QR의 위치를 확인할 수 없습니다. 다시 찍어 주세요.");
  const estimate = fitScanHomography(sourceQr, [
    tl,
    tr,
    { x: tr.x + bl.x - tl.x, y: tr.y + bl.y - tl.y },
    bl,
  ]);
  if (!estimate)
    return uncertain("QR의 위치를 확인할 수 없습니다. 다시 찍어 주세요.");
  const padding = localScale(estimate, { x: layoutQr.x, y: layoutQr.y }) * 2;
  const qrBounds = {
    left: Math.min(...qr.corners.map((p) => p.x)) - padding,
    right: Math.max(...qr.corners.map((p) => p.x)) + padding,
    top: Math.min(...qr.corners.map((p) => p.y)) - padding,
    bottom: Math.max(...qr.corners.map((p) => p.y)) + padding,
  };
  const outsideQr = (p: ScanPoint) =>
    p.x < qrBounds.left ||
    p.x > qrBounds.right ||
    p.y < qrBounds.top ||
    p.y > qrBounds.bottom;
  const found = markers.map((m) =>
    scanMarkerCandidates(
      image,
      projectScanPoint(estimate, m),
      localScale(estimate, m),
    ).filter(outsideQr),
  );
  const diagnosis: ScanRegistrationDiagnosis = {
    candidates: found.map((points) => points.length),
    bestQrErrorMm: null,
    offPage: 0,
    matches: 0,
  };
  const missing = () =>
    uncertain(
      "네 모서리 표식을 분명하게 맞추지 못했습니다. 쪽·문항 목록에서 확인해 주세요.",
    );
  const tooMany = (sets: ScanPoint[][]) =>
    sets.reduce((total, points) => total * points.length, 1) > 4096;
  if (tooMany(found)) {
    diagnose?.(diagnosis);
    return missing();
  }
  let matches = fitMarkerSets(image, layout, qr, sourceQr, found, diagnosis);
  // 종이가 휘면 작은 QR 에서 넓힌 짐작이 먼 아래 귀에서 수 cm 빗나간다(2026-12-04 운영 2쪽: 위 둘만 찾음).
  // 그때만 사진 귀퉁이에서 찾은 후보를 더해 다시 맞춘다 — 판정(QR 오차 · 종이 안 · 하나뿐)은 같다.
  if (matches.length === 0) {
    const wide = scanCornerCandidates(image, layout).map((extra, k) => {
      const merged = [...found[k]];
      for (const p of extra.filter(outsideQr))
        if (
          !merged.some((q) => distance(p, q) < localScale(estimate, markers[k]))
        )
          merged.push(p);
      return merged;
    });
    diagnosis.candidates = wide.map((points) => points.length);
    if (
      !tooMany(wide) &&
      wide.some((points, k) => points.length > found[k].length)
    )
      matches = fitMarkerSets(image, layout, qr, sourceQr, wide, diagnosis);
  }
  diagnosis.matches = matches.length;
  diagnose?.(diagnosis);
  if (diagnosis.candidates.some((n) => n === 0)) return missing();
  return matches.length === 1
    ? matches[0]
    : uncertain(
        "QR과 네 모서리의 위치를 하나로 확정하지 못했습니다. 번호 표시 없이 확인해 주세요.",
      );
}

/**
 * 사진 귀퉁이 넷에서 표식 후보를 모은다 — QR 없이, 종이가 사진의 긴 변을 51% ~ 100% 채운다고 보고.
 * QR 이 가리키는 자리가 빗나갔을 때(종이가 휨) · QR 을 못 풀었을 때(qrMatch.ts) 쓴다.
 */
export function scanCornerCandidates(
  image: ScanPixels,
  page: ScanLayoutPage,
): ScanPoint[][] {
  const markers = page.markers;
  if (!markers) return [[], [], [], []];
  const spanX = markers[1].x - markers[0].x,
    spanY = markers[3].y - markers[0].y;
  const portrait = image.height >= image.width;
  const long = Math.max(image.width, image.height);
  const found: ScanPoint[][] = [[], [], [], []];
  for (const fill of [1, 0.8, 0.64, 0.51]) {
    const scale = (fill * long) / page.height;
    const halfX = ((portrait ? spanX : spanY) / 2) * scale,
      halfY = ((portrait ? spanY : spanX) / 2) * scale;
    const cx = image.width / 2,
      cy = image.height / 2;
    [
      { x: cx - halfX, y: cy - halfY },
      { x: cx + halfX, y: cy - halfY },
      { x: cx + halfX, y: cy + halfY },
      { x: cx - halfX, y: cy + halfY },
    ].forEach((p, k) => {
      for (const c of scanMarkerCandidates(image, p, scale))
        if (!found[k].some((q) => distance(q, c) < scale)) found[k].push(c);
    });
  }
  return found;
}

/** 표식 후보 조합마다 종이를 맞추고, QR 이 그 종이의 제자리에 있는 조합만 남긴다(둘이면 거기서 멈춘다). */
function fitMarkerSets(
  image: ScanPixels,
  layout: ScanLayoutPage,
  qr: ScanQrGeometry,
  sourceQr: ScanPoint[],
  found: ScanPoint[][],
  diagnosis: ScanRegistrationDiagnosis,
): ScanRegistration[] {
  const markers = layout.markers!;
  const matches: ScanRegistration[] = [];
  if (found.some((points) => points.length === 0)) return matches;
  const visit = (centres: ScanPoint[]) => {
    if (matches.length > 1) return;
    if (centres.length < 4) {
      for (const point of found[centres.length]) visit([...centres, point]);
      return;
    }
    const transform = fitScanHomography(markers, centres);
    if (!transform) return;
    const qrErrorMm = Math.max(
      ...sourceQr.map(
        (p, i) =>
          distance(projectScanPoint(transform, p), qr.corners[i]) /
          localScale(transform, p),
      ),
    );
    if (
      Number.isFinite(qrErrorMm) &&
      (diagnosis.bestQrErrorMm === null || qrErrorMm < diagnosis.bestQrErrorMm)
    )
      diagnosis.bestQrErrorMm = qrErrorMm;
    // Fail closed; never relax after retry.
    if (!Number.isFinite(qrErrorMm) || qrErrorMm > SCAN_QR_TOLERANCE_MM) return;
    const pageCorners = boxPoints({
      x: 0,
      y: 0,
      width: layout.width,
      height: layout.height,
    }).map((p) => projectScanPoint(transform, p));
    const slack = Math.min(image.width, image.height) * 0.01;
    if (
      pageCorners.some(
        (p) =>
          !Number.isFinite(p.x + p.y) ||
          p.x < -slack ||
          p.y < -slack ||
          p.x > image.width + slack ||
          p.y > image.height + slack,
      )
    ) {
      diagnosis.offPage++;
      return;
    }
    const slots = layout.slots.map((slot) => ({
      slotId: slot.slotId,
      points: boxPoints(slot.box).map((p) => {
        const q = projectScanPoint(transform, p);
        return { x: q.x / image.width, y: q.y / image.height };
      }),
    }));
    const result = scanRegistrationSchema.safeParse({
      version: 1,
      status: "matched",
      transform,
      qrErrorMm,
      slots,
    });
    if (result.success) matches.push(result.data);
  };
  visit([]);
  return matches;
}

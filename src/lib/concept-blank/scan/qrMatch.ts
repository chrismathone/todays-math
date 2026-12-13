import QRCode from "qrcode";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import { scanQrUrl, studentScanQr } from "./layout";
import {
  fitScanHomography,
  projectScanPoint,
  scanCornerCandidates,
  scanQrDataCorners,
  type ScanPixels,
  type ScanPoint,
  type ScanQrGeometry,
} from "./registration";

/**
 * QR 을 «풀지» 못한 사진에서 쪽을 찾는다 — 네 모서리 표식으로 종이를 먼저 잡고, 그 자리의 QR 을
 * 이 지면이 쪽마다 인쇄한 QR 과 칸마다 맞대어 본다.
 *
 * 왜(2026-12-04 운영 지면 b36ed0f5 2쪽): 선명하게 찍힌 2쪽 QR 을 jsQR · ZXing(JS · wasm) 모두 못 읽었다.
 * 종이 귀퉁이가 살짝 휘어 QR 칸 1,681개 중 67개(4%)가 격자에서 어긋났고, 그 정도로 오류 정정이 깨졌다
 * (아이폰 기본 판독기는 읽었다). 무엇이 인쇄됐는지는 우리가 안다 — 풀지 않고 견주면 4% 어긋남은 96% 일치다.
 * 다른 지면 · 다른 쪽의 QR 은 고정 무늬(찾기 표지 · 타이밍) 몫만 맞아 60% 안팎이다.
 * 화면 쪽 카메라도 같은 모듈을 쓸 수 있게 서버 전용 의존이 없다.
 */

export type ScanQrTemplate = {
  page: number;
  version: number;
  size: number;
  bits: Uint8Array;
};

/** 학생지 쪽마다 인쇄한 QR 의 칸 무늬 — 발행 때와 같은 글 · 같은 정정 단계(paper.server.ts). */
export function scanQrTemplates(
  origin: string,
  printedSheetId: string,
  pageCount: number,
  assignmentId?: string,
): ScanQrTemplate[] {
  return Array.from({ length: pageCount }, (_, i) => {
    const code = QRCode.create(
      scanQrUrl(origin, studentScanQr(printedSheetId, i + 1, assignmentId)),
      { errorCorrectionLevel: "M" },
    );
    return {
      page: i + 1,
      version: code.version,
      size: code.modules.size,
      bits: Uint8Array.from(code.modules.data),
    };
  });
}

/** 맞대어 이만큼 같아야 이 지면의 QR 로 본다 — 운영 사진 셋은 1.0 · 다른 지면 QR 30개는 많아야 0.78(주소 앞부분 · 고정 무늬가 같다). */
export const SCAN_QR_MATCH_MIN = 0.9;
/** 쪽끼리 서로 다른 칸 가운데 이만큼이 이 쪽 무늬여야 그 쪽으로 본다. */
export const SCAN_QR_PAGE_MIN = 0.75;
/**
 * 맞대기 한 번은 수 ms 다(칸 묶음마다 81자리). 표식 후보 조합 × 돌림 넷 × 쪽 수만큼 하므로 조합을 묶고
 * 시간을 끊는다 — 운영 사진은 조합 4개 · 0.2초였다. 넘치면 맞대기를 그만두고 판독기 다시 읽기로 간다.
 */
export const SCAN_QR_MATCH_MAX_COMBOS = 64;
export const SCAN_QR_MATCH_BUDGET_MS = 1500;

const luminance = (image: ScanPixels, x: number, y: number) => {
  const px = Math.min(image.width - 1, Math.max(0, Math.round(x))),
    py = Math.min(image.height - 1, Math.max(0, Math.round(y)));
  const i = (py * image.width + px) * 4,
    alpha = image.data[i + 3] / 255;
  return (
    alpha *
      (image.data[i] * 0.2126 +
        image.data[i + 1] * 0.7152 +
        image.data[i + 2] * 0.0722) +
    (1 - alpha) * 255
  );
};

const FINDER = [
  [1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 1, 0, 1],
  [1, 0, 1, 1, 1, 0, 1],
  [1, 0, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1],
];
const ALIGNMENT = [
  [1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1],
];

const REFINE_MODULES = 4;
const BLOCK_MODULES = 7;

/** 칸 좌표(모듈) → 사진 px. 휘어진 만큼은 찾기 표지 셋 · 정렬 표지 하나를 실제 자리로 당겨 맞춘다. */
function moduleTransform(
  image: ScanPixels,
  coarse: number[],
  size: number,
  version: number,
  threshold: number,
) {
  const at = (h: number[], u: number, v: number) =>
    projectScanPoint(h, { x: u, y: v });
  const refine = (centre: ScanPoint, pattern: number[][]) => {
    const c = at(coarse, centre.x, centre.y),
      du = at(coarse, centre.x + 1, centre.y),
      dv = at(coarse, centre.x, centre.y + 1);
    const ux = du.x - c.x,
      uy = du.y - c.y,
      vx = dv.x - c.x,
      vy = dv.y - c.y;
    const half = (pattern.length - 1) / 2;
    let best = { score: -1, x: c.x, y: c.y };
    // 인쇄된 QR 은 표식이 가리키는 자리에서 1mm 남짓(운영 지면 2쪽 2.7칸) 비켜 있을 수 있다 — ±4칸을 본다.
    for (let su = -REFINE_MODULES; su <= REFINE_MODULES; su += 0.25)
      for (let sv = -REFINE_MODULES; sv <= REFINE_MODULES; sv += 0.25) {
        const ox = c.x + su * ux + sv * vx,
          oy = c.y + su * uy + sv * vy;
        let score = 0;
        for (let r = 0; r < pattern.length; r++)
          for (let q = 0; q < pattern.length; q++) {
            const dark =
              luminance(
                image,
                ox + (q - half) * ux + (r - half) * vx,
                oy + (q - half) * uy + (r - half) * vy,
              ) < threshold;
            if (dark === (pattern[r][q] === 1)) score++;
          }
        if (score > best.score) best = { score, x: ox, y: oy };
      }
    return { x: best.x, y: best.y };
  };
  const source: ScanPoint[] = [
    { x: 3.5, y: 3.5 },
    { x: size - 3.5, y: 3.5 },
    version >= 2
      ? { x: size - 6.5, y: size - 6.5 }
      : { x: size - 3.5, y: size - 3.5 },
    { x: 3.5, y: size - 3.5 },
  ];
  const target = [
    refine(source[0], FINDER),
    refine(source[1], FINDER),
    version >= 2
      ? refine(source[2], ALIGNMENT)
      : at(coarse, source[2].x, source[2].y),
    refine(source[3], FINDER),
  ];
  return fitScanHomography(source, target);
}

/** 이 자리(종이 좌표 → 사진 좌표)의 QR 이 이 쪽 무늬와 얼마나 같은가 · 그 QR 의 네 귀(사진 px). */
export function matchScanQrTemplate(
  image: ScanPixels,
  pageToPhoto: number[],
  page: ScanLayoutPage,
  template: ScanQrTemplate,
): { agreement: number; sampled: Uint8Array; corners: ScanPoint[] } | null {
  if (!page.qr) return null;
  const n = template.size;
  const data = scanQrDataCorners(page.qr, template.version).map((p) =>
    projectScanPoint(pageToPhoto, p),
  );
  const unit = [
    { x: 0, y: 0 },
    { x: n, y: 0 },
    { x: n, y: n },
    { x: 0, y: n },
  ];
  const coarse = fitScanHomography(unit, data);
  if (!coarse) return null;
  const samples: number[] = [];
  for (let v = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      const p = projectScanPoint(coarse, { x: u + 0.5, y: v + 0.5 });
      samples.push(luminance(image, p.x, p.y));
    }
  const sorted = [...samples].sort((a, b) => a - b);
  const threshold =
    (sorted[Math.floor(sorted.length * 0.1)] +
      sorted[Math.floor(sorted.length * 0.9)]) /
    2;
  const fine = moduleTransform(image, coarse, n, template.version, threshold);
  if (!fine) return null;
  const dark = (u: number, v: number) => {
    const p = projectScanPoint(fine, { x: u, y: v });
    return luminance(image, p.x, p.y) < threshold;
  };
  // 종이가 휘면 평면 한 장으로는 칸이 다 안 맞는다(운영 2쪽: 아랫줄이 반 칸씩 밀림) —
  // 7×7 칸 묶음마다 ±1칸 안에서 가장 잘 맞는 자리로 옮겨 읽는다. 틀린 무늬는 이렇게 해도 60% 를 못 넘는다.
  const sampled = new Uint8Array(n * n);
  let same = 0;
  for (let bv = 0; bv < n; bv += BLOCK_MODULES)
    for (let bu = 0; bu < n; bu += BLOCK_MODULES) {
      const rows = Math.min(n, bv + BLOCK_MODULES),
        cols = Math.min(n, bu + BLOCK_MODULES);
      let shift = { du: 0, dv: 0, score: -1 };
      for (let du = -1; du <= 1; du += 0.25)
        for (let dv = -1; dv <= 1; dv += 0.25) {
          let score = 0;
          for (let v = bv; v < rows; v++)
            for (let u = bu; u < cols; u++)
              if (
                dark(u + 0.5 + du, v + 0.5 + dv) ===
                (template.bits[v * n + u] === 1)
              )
                score++;
          if (score > shift.score) shift = { du, dv, score };
        }
      for (let v = bv; v < rows; v++)
        for (let u = bu; u < cols; u++) {
          let votes = 0;
          for (const [a, b] of [
            [0.5, 0.5],
            [0.3, 0.5],
            [0.7, 0.5],
            [0.5, 0.3],
            [0.5, 0.7],
          ])
            if (dark(u + a + shift.du, v + b + shift.dv)) votes++;
          sampled[v * n + u] = votes >= 3 ? 1 : 0;
          if (sampled[v * n + u] === template.bits[v * n + u]) same++;
        }
    }
  return {
    agreement: same / (n * n),
    sampled,
    corners: unit.map((p) => projectScanPoint(fine, p)),
  };
}

/**
 * QR 을 못 푼 사진에서 쪽을 찾는다. 네 모서리 후보로 종이를 맞추고, 쪽마다 인쇄한 QR 과 맞대어
 * 가장 잘 맞는 쪽이 문턱을 넘고 다른 쪽보다 분명할 때만 돌려준다. 못 찾으면 null — 지금처럼 거절한다.
 */
export function findScanPageByMarkers(
  image: ScanPixels,
  pages: ScanLayoutPage[],
  templates: ScanQrTemplate[],
  budgetMs = SCAN_QR_MATCH_BUDGET_MS,
): { page: number; agreement: number; geometry: ScanQrGeometry } | null {
  const student = pages.filter(
    (p) => p.part === "student" && p.markers && p.qr,
  );
  if (!student.length || !templates.length) return null;
  const candidates = scanCornerCandidates(image, student[0]);
  if (
    candidates.some((c) => c.length === 0) ||
    candidates.reduce((total, c) => total * c.length, 1) >
      SCAN_QR_MATCH_MAX_COMBOS
  )
    return null;
  const slack = Math.min(image.width, image.height) * 0.01;
  const perPage = new Map<number, ScanQrMatch>();
  const started = Date.now();
  const visit = (chosen: ScanPoint[]) => {
    if (Date.now() - started > budgetMs) return;
    if (chosen.length < 4) {
      for (const p of candidates[chosen.length]) visit([...chosen, p]);
      return;
    }
    // 종이가 돌아가 찍혔을 수 있다 — 표식 tl 이 사진의 어느 귀퉁이에 있든.
    for (let turn = 0; turn < 4; turn++) {
      const centres = [0, 1, 2, 3].map((i) => chosen[(i + turn) % 4]);
      for (const page of student) {
        const pageToPhoto = fitScanHomography(page.markers!, centres);
        if (!pageToPhoto) continue;
        const inside = [
          { x: 0, y: 0 },
          { x: page.width, y: 0 },
          { x: page.width, y: page.height },
          { x: 0, y: page.height },
        ]
          .map((p) => projectScanPoint(pageToPhoto, p))
          .every(
            (p) =>
              Number.isFinite(p.x + p.y) &&
              p.x >= -slack &&
              p.y >= -slack &&
              p.x <= image.width + slack &&
              p.y <= image.height + slack,
          );
        if (!inside) continue;
        const template = templates.find((t) => t.page === page.number);
        if (!template) continue;
        const match = matchScanQrTemplate(image, pageToPhoto, page, template);
        if (
          match &&
          match.agreement > (perPage.get(page.number)?.agreement ?? -1)
        )
          perPage.set(page.number, match);
      }
    }
  };
  visit([]);
  return decideScanPage(perPage, templates);
}

export type ScanQrMatch = NonNullable<ReturnType<typeof matchScanQrTemplate>>;

/**
 * 쪽마다 맞대 본 결과에서 쪽 하나를 고른다 — 문턱을 넘고, 쪽끼리 서로 다른 칸이 그 쪽 무늬일 때만.
 * 쪽마다 QR 글이 한 글자(page=N)만 달라 무늬의 96% 가 같다 — 쪽은 «서로 다른 칸»에서만 가른다.
 */
export function decideScanPage(
  perPage: ReadonlyMap<number, ScanQrMatch>,
  templates: ScanQrTemplate[],
): { page: number; agreement: number; geometry: ScanQrGeometry } | null {
  const ranked = [...perPage.entries()]
    .filter(([, m]) => m.agreement >= SCAN_QR_MATCH_MIN)
    .sort((a, b) => b[1].agreement - a[1].agreement);
  for (const [page, match] of ranked) {
    const own = templates.find((t) => t.page === page)!;
    const beatsAll = templates.every((other) => {
      if (other.page === page || other.size !== own.size) return true;
      let differ = 0,
        mine = 0;
      for (let i = 0; i < own.bits.length; i++)
        if (own.bits[i] !== other.bits[i]) {
          differ++;
          if (match.sampled[i] === own.bits[i]) mine++;
        }
      return differ > 0 && mine / differ >= SCAN_QR_PAGE_MIN;
    });
    if (beatsAll)
      return {
        page,
        agreement: match.agreement,
        geometry: { version: own.version, corners: match.corners },
      };
  }
  return null;
}

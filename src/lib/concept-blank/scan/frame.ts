import jsQR from "jsqr";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import { matchesScanQr, parseScanQr } from "./layout";
import {
  decideScanPage,
  matchScanQrTemplate,
  type ScanQrMatch,
  type ScanQrTemplate,
} from "./qrMatch";
import {
  fitScanHomography,
  projectScanPoint,
  registerScanPhoto,
  scanCornerCandidates,
  type ScanPixels,
  type ScanPoint,
  type ScanQrGeometry,
} from "./registration";

/**
 * 화면 안 카메라의 한 프레임 — 찍기 전에 네 모서리 · QR 을 알린다(원장님 2026-12-04 «전용 카메라 앱» ·
 * Wire B · Hi-fi H5+H1). 판정은 서버와 같은 코드다: 표식 찾기 · QR(못 풀면 인쇄 무늬 맞대기) · 맞춤.
 * 찍기를 켜는 것은 «서버가 받을 사진»일 때뿐이다 — 최종 판정은 여전히 서버가 한다.
 *
 * 프레임은 둘로 본다: 표식은 줄인 프레임(긴 변 ~1280)에서 — 3mm 표식은 그래도 10px 남짓이다.
 * QR 칸은 0.4mm 라 줄이면 1px 로 뭉개진다 — 표식이 가리키는 QR 자리만 원본 해상도로 잘라 읽는다.
 */
export type ScanFrame = {
  small: ScanPixels;
  /** 원본 프레임 px = 줄인 프레임 px × scale */
  scale: number;
  /** 원본 프레임의 사각형 조각 — 잘린 만큼 줄어든 자리(x · y)를 같이 돌려준다. */
  crop(rect: { x: number; y: number; width: number; height: number }): {
    image: ScanPixels;
    x: number;
    y: number;
  };
};

export type ScanFrameReading = {
  /** 화면의 왼쪽 위 · 오른쪽 위 · 오른쪽 아래 · 왼쪽 아래에서 찾은 표식(줄인 프레임 px). 못 찾으면 null. */
  corners: (ScanPoint | null)[];
  /**
   * unchecked: 모서리가 다 보이지 않아 QR 은 아직 안 봤다 · unread: QR 자리를 못 읽었다 ·
   * read: 이 지면의 학생지 쪽 · other-sheet: 다른 지면 · answer-key: 채점표.
   */
  qr: "unchecked" | "unread" | "read" | "other-sheet" | "answer-key";
  page: number | null;
  /** 서버와 같은 맞춤이 하나로 됐다 — 찍기를 켠다. */
  ready: boolean;
  /** 맞췄을 때 종이 네 귀(줄인 프레임 px) — 종이 테두리(H5)를 그린다. */
  paper: ScanPoint[] | null;
};

export type ScanFrameContext = {
  sheetId: string;
  assignmentId?: string;
  origin: string;
  /** 학생지 쪽(표식 · QR 자리). 답 칸은 비어 있어도 된다. */
  pages: ScanLayoutPage[];
  templates: ScanQrTemplate[];
};

/** 표식 후보 조합 × 돌림 넷을 다 보지 않는다 — 프레임은 초당 몇 번이고, 다음 프레임이 곧 온다. */
const MAX_COMBOS = 16;
const QR_MARGIN_MM = 3;

const distance = (a: ScanPoint, b: ScanPoint) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export function readScanFrame(
  frame: ScanFrame,
  context: ScanFrameContext,
): ScanFrameReading {
  const { small } = frame;
  const pages = context.pages.filter(
    (p) => p.part === "student" && p.markers && p.qr,
  );
  const unseen: ScanFrameReading = {
    corners: [null, null, null, null],
    qr: "unchecked",
    page: null,
    ready: false,
    paper: null,
  };
  if (!pages.length) return unseen;
  const screen = [
    { x: 0, y: 0 },
    { x: small.width, y: 0 },
    { x: small.width, y: small.height },
    { x: 0, y: small.height },
  ];
  // 화면 귀퉁이에 가까운 후보부터 — 종이 안의 속 빈 글자보다 종이 귀의 표식이 바깥에 있다.
  const candidates = scanCornerCandidates(small, pages[0]).map((points, k) =>
    [...points].sort((a, b) => distance(a, screen[k]) - distance(b, screen[k])),
  );
  const corners = candidates.map((points) => points[0] ?? null);
  if (corners.some((p) => !p)) return { ...unseen, corners };
  const sets = trimCombos(candidates);
  // 모든 쪽의 QR 상자를 덮는 자리 — 쪽마다 QR 자리가 조금 다르다(1쪽은 머리가 있어 아래).
  const qrArea = {
    left: Math.min(...pages.map((p) => p.qr!.x)) - QR_MARGIN_MM,
    top: Math.min(...pages.map((p) => p.qr!.y)) - QR_MARGIN_MM,
    right: Math.max(...pages.map((p) => p.qr!.x + p.qr!.width)) + QR_MARGIN_MM,
    bottom:
      Math.max(...pages.map((p) => p.qr!.y + p.qr!.height)) + QR_MARGIN_MM,
  };
  const slack = Math.min(small.width, small.height) * 0.01;
  let best: ScanFrameReading = { ...unseen, corners, qr: "unread" };
  const combos: ScanPoint[][] = [];
  const build = (chosen: ScanPoint[]) => {
    if (chosen.length === 4) combos.push(chosen);
    else for (const p of sets[chosen.length]) build([...chosen, p]);
  };
  build([]);
  for (const chosen of combos)
    for (let turn = 0; turn < 4; turn++) {
      const centres = [0, 1, 2, 3].map((i) => chosen[(i + turn) % 4]);
      const pageToSmall = fitScanHomography(pages[0].markers!, centres);
      if (!pageToSmall) continue;
      const inside = [
        { x: 0, y: 0 },
        { x: pages[0].width, y: 0 },
        { x: pages[0].width, y: pages[0].height },
        { x: 0, y: pages[0].height },
      ]
        .map((p) => projectScanPoint(pageToSmall, p))
        .every(
          (p) =>
            Number.isFinite(p.x + p.y) &&
            p.x >= -slack &&
            p.y >= -slack &&
            p.x <= small.width + slack &&
            p.y <= small.height + slack,
        );
      if (!inside) continue;
      const found = readQrAt(frame, pageToSmall, qrArea, pages, context);
      if (found.kind === "other-sheet" || found.kind === "answer-key")
        return { ...unseen, corners, qr: found.kind };
      if (found.kind !== "page") continue;
      const page = pages.find((p) => p.number === found.page)!;
      const registration = registerScanPhoto(small, page, found.geometry);
      const reading: ScanFrameReading = {
        corners,
        qr: "read",
        page: found.page,
        ready: registration.status === "matched",
        paper:
          registration.status === "matched"
            ? [
                { x: 0, y: 0 },
                { x: page.width, y: 0 },
                { x: page.width, y: page.height },
                { x: 0, y: page.height },
              ].map((p) => projectScanPoint(registration.transform, p))
            : null,
      };
      if (reading.ready) return reading;
      best = reading;
    }
  return best;
}

/** 귀퉁이마다 가까운 후보부터 남겨 조합 수를 묶는다. */
function trimCombos(candidates: ScanPoint[][]) {
  const sets = candidates.map((points) => points.slice());
  while (sets.reduce((total, s) => total * s.length, 1) > MAX_COMBOS) {
    const longest = sets.reduce(
      (k, s, i) => (s.length > sets[k].length ? i : k),
      0,
    );
    sets[longest].pop();
  }
  return sets;
}

type QrFound =
  | { kind: "page"; page: number; geometry: ScanQrGeometry }
  | { kind: "other-sheet" | "answer-key" | "none" };

/** 표식이 가리키는 QR 자리를 원본 해상도로 잘라 푼다 · 못 풀면 쪽마다 인쇄한 무늬와 맞댄다. */
function readQrAt(
  frame: ScanFrame,
  pageToSmall: number[],
  area: { left: number; top: number; right: number; bottom: number },
  pages: ScanLayoutPage[],
  context: ScanFrameContext,
): QrFound {
  const box = [
    { x: area.left, y: area.top },
    { x: area.right, y: area.top },
    { x: area.right, y: area.bottom },
    { x: area.left, y: area.bottom },
  ].map((p) => projectScanPoint(pageToSmall, p));
  const left = Math.min(...box.map((p) => p.x)) * frame.scale,
    top = Math.min(...box.map((p) => p.y)) * frame.scale;
  const right = Math.max(...box.map((p) => p.x)) * frame.scale,
    bottom = Math.max(...box.map((p) => p.y)) * frame.scale;
  if (!(right > left && bottom > top)) return { kind: "none" };
  const cut = frame.crop({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  });
  if (cut.image.width < 8 || cut.image.height < 8) return { kind: "none" };
  const toSmall = (p: ScanPoint) => ({
    x: (p.x + cut.x) / frame.scale,
    y: (p.y + cut.y) / frame.scale,
  });
  const code = jsQR(cut.image.data, cut.image.width, cut.image.height, {
    inversionAttempts: "dontInvert",
  });
  if (code) {
    let qr;
    try {
      qr = parseScanQr(code.data, context.origin);
    } catch {
      return { kind: "other-sheet" };
    }
    if (qr.part === "key") return { kind: "answer-key" };
    if (
      !matchesScanQr(qr, context.sheetId, context.assignmentId) ||
      !pages.some((p) => p.number === qr.page)
    )
      return { kind: "other-sheet" };
    const location = code.location;
    return {
      kind: "page",
      page: qr.page,
      geometry: {
        version: code.version,
        corners: [
          location.topLeftCorner,
          location.topRightCorner,
          location.bottomRightCorner,
          location.bottomLeftCorner,
        ].map(toSmall),
      },
    };
  }
  // 종이 → 조각 px: 줄인 프레임 좌표에 scale 을 곱하고 조각의 자리를 뺀다.
  const s = frame.scale;
  const pageToCut = [
    pageToSmall[0] * s - cut.x * pageToSmall[6],
    pageToSmall[1] * s - cut.x * pageToSmall[7],
    pageToSmall[2] * s - cut.x * pageToSmall[8],
    pageToSmall[3] * s - cut.y * pageToSmall[6],
    pageToSmall[4] * s - cut.y * pageToSmall[7],
    pageToSmall[5] * s - cut.y * pageToSmall[8],
    pageToSmall[6],
    pageToSmall[7],
    pageToSmall[8],
  ];
  const perPage = new Map<number, ScanQrMatch>();
  for (const page of pages) {
    const template = context.templates.find((t) => t.page === page.number);
    if (!template) continue;
    const match = matchScanQrTemplate(cut.image, pageToCut, page, template);
    if (match) perPage.set(page.number, match);
  }
  const decided = decideScanPage(perPage, context.templates);
  if (!decided) return { kind: "none" };
  return {
    kind: "page",
    page: decided.page,
    geometry: {
      version: decided.geometry.version,
      corners: decided.geometry.corners.map(toSmall),
    },
  };
}

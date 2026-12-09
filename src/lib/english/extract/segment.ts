/**
 * 오늘 영어 «문제 추출» ② — 쪽 잘라내기 모델 답(번호표 [첫, 끝] + 대략 상자)을 계약의 영역 목록으로 바꾼다
 * (`EnglishExtractPageResponse` — `englishExtract.contract.ts`).
 *
 * 시험대 `step2-seg/bench.mts` 의 번호표(SOM) 갈래(2026-12-07 · 영진고 고1 영어 스캔 8쪽 29/29)를 옮겼다. 차례:
 *  1. 덧붙인 여백을 걷어 bbox 를 원래 쪽 좌표로. 깨진 상자(숫자 아님 · 쪽 밖)의 영역은 버리고 그 수를 warnings 에 적는다.
 *  2. 번호표 → 단 안의 글줄 범위. 번호표가 없거나 틀리면(없는 번호표 · 끝이 처음보다 앞 · 두 단에 걸침) 그 영역은
 *     모델의 대략 상자를 글줄에 맞춘다(`snap.ts`) — 그 영역의 `lines` 는 null.
 *  3. 안전장치: 영역 바로 뒤에 아무 영역에도 안 든 글줄이 «보통 줄 간격»(1.8줄 미만 · 높이 14px 이상 · 쪽 93% 위)으로
 *     이어지면 그 영역에 붙이고 붙인 수를 `attachedLines` 에 적는다 — 모델이 각주에서 끊어 보기 ①~⑤ 를 떨군 일이
 *     세 번에 한 번 있었다(4쪽 13번).
 *  4. 글줄 범위 → 상자. 위아래는 이웃 글줄과의 틈의 반(12px 상한), 가로는 단 ±7px.
 *  5. 읽는 차례(왼쪽 단 위→아래, 오른쪽 단 위→아래)로 세운다.
 *  6. 모델이 쪽이 뒤집혔다고 하면(`upsideDown: true` — 2026-12-08) 그 칸만 싣는다. 화면이 쪽을 돌려 한 번 더 보낸다.
 * 순수 함수다 — 쪽의 짜임(`labels.server.ts` 가 찾은 단 · 글줄 · 회색 픽셀)을 받는다.
 */
import {
  englishExtractRegionSchema,
  type EnglishExtractBox,
  type EnglishExtractPageResponse,
  type EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";

import { englishExtractColumn } from "./assemble";
import type { EnglishExtractLayout } from "./lines";
import { EnglishExtractUnreadableError, isJsonRecord } from "./modelJson";
import { belowRoom, snapEnglishRegions } from "./snap";

/** 쪽 짜임 + 번호표 그림에 덧붙인 좌우 여백(px) */
export type EnglishExtractSegmentPage = Pick<
  EnglishExtractLayout,
  "W" | "H" | "columns" | "lines"
> &
  Partial<Pick<EnglishExtractLayout, "floors">> & { pad: number };

const GRADES = new Set([
  "초1",
  "초2",
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
  "고1",
  "고2",
  "고3",
]);
const WARNINGS_MAX = 20;
const WARNING_CHARS = 300;

/**
 * 번호표 여백(오른쪽 단의 R 번호표 자리)이나 쪽 아래로 삐져나간 상자를 쪽 안으로 자른다 — 번호표가 맞으면 상자는
 * 어차피 글줄로 다시 정해지는데, 시험대는 이런 영역을 «쪽 밖»으로 통째로 버렸다(en-x-core 보고 2026-12-07).
 * 쪽과 겹치지 않는 상자는 넓이가 0 이하가 되어 아래 `validBox` 가 버린다.
 */
function clampToPage(box: Record<string, unknown>): Record<string, unknown> {
  const { left, top, width, height } = box;
  if (
    ![left, top, width, height].every(
      (v) => typeof v === "number" && Number.isFinite(v),
    )
  )
    return box;
  const [x0, y0] = [Math.max(0, left as number), Math.max(0, top as number)];
  const x1 = Math.min(1000, (left as number) + (width as number));
  const y1 = Math.min(1000, (top as number) + (height as number));
  return { ...box, left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
}

/** 시험대 `valid` — 숫자 넷 · 넓이 있음 · 쪽 안(반올림 여유 0.5) */
function validBox(value: unknown): value is EnglishExtractBox {
  if (!isJsonRecord(value)) return false;
  const { left, top, width, height } = value;
  return (
    [left, top, width, height].every(
      (n) => typeof n === "number" && Number.isFinite(n),
    ) &&
    (width as number) > 0 &&
    (height as number) > 0 &&
    (left as number) >= 0 &&
    (top as number) >= 0 &&
    (left as number) + (width as number) <= 1000.5 &&
    (top as number) + (height as number) <= 1000.5
  );
}

/** 인쇄된 이름 — 숫자도 글자로, «서술형1» 은 «서술형 1» 로 */
function labelOf(value: unknown): string {
  const text =
    typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : typeof value === "string"
        ? value
        : "";
  const essay = /^\s*서술형\s*(\d+)\s*$/.exec(text);
  return (essay ? `서술형 ${essay[1]}` : text.trim()).slice(0, 20);
}
const rangeLabel = (value: unknown) => labelOf(value) || null;

/** 수학 page-ocr 과 같은 학년 판별 규칙(`dev-ai/tasks.ts` DetectedGradeSchema) — 근거는 계약 길이(300자)까지 */
function gradeOf(
  value: unknown,
  warnings: string[],
): EnglishExtractPageResponse["detectedGrade"] {
  if (value === undefined || value === null) return null;
  if (
    isJsonRecord(value) &&
    typeof value.grade === "string" &&
    GRADES.has(value.grade) &&
    (value.confidence === "high" ||
      value.confidence === "medium" ||
      value.confidence === "low") &&
    typeof value.evidence === "string" &&
    value.evidence.trim().length > 0 &&
    value.evidence.trim().length <= 500 &&
    Object.keys(value).every((key) =>
      ["grade", "confidence", "evidence"].includes(key),
    )
  )
    return {
      grade: value.grade,
      confidence: value.confidence,
      evidence: value.evidence.trim().slice(0, WARNING_CHARS),
    };
  warnings.push("잘못된 학년 인식 정보는 제외했습니다.");
  return null;
}

/** 도형 상자의 가장 작은 변(쪽 0~1000) — 이보다 작으면 점 · 얼룩이다(수학 «8px 미만은 버린다»와 같은 뜻). */
const FIGURE_MIN = 8;
const FIGURES_MAX = 8;

/**
 * 문항 안의 도표 · 그림 상자 — bbox 와 같이 여백을 걷어 쪽 좌표로 바꾸고(`unpad`), 문항 상자 안으로 자른다.
 * 깨졌거나 문항 밖이거나 너무 작은 상자는 버리고 `drop` 으로 센다. 없거나 배열이 아니면 빈 목록(옛 응답과 같은 꼴).
 */
function figuresOf(
  value: unknown,
  region: EnglishExtractBox,
  unpad: (box: Record<string, unknown>) => Record<string, unknown>,
  drop: () => void,
): EnglishExtractBox[] {
  if (!Array.isArray(value)) return [];
  const figures: EnglishExtractBox[] = [];
  for (const item of value) {
    const box = isJsonRecord(item) ? unpad(item) : null;
    if (!box || !validBox(box)) {
      drop();
      continue;
    }
    const left = Math.max(box.left, region.left);
    const top = Math.max(box.top, region.top);
    const right = Math.min(box.left + box.width, region.left + region.width);
    const bottom = Math.min(box.top + box.height, region.top + region.height);
    if (
      right - left < FIGURE_MIN ||
      bottom - top < FIGURE_MIN ||
      figures.length >= FIGURES_MAX
    ) {
      drop();
      continue;
    }
    figures.push({ left, top, width: right - left, height: bottom - top });
  }
  return figures;
}

type Candidate = {
  kind: EnglishExtractRegion["kind"];
  raw: Record<string, unknown>;
  bbox: EnglishExtractBox;
};

export function segmentEnglishPage(
  raw: unknown,
  page: EnglishExtractSegmentPage,
): EnglishExtractPageResponse {
  if (!isJsonRecord(raw)) throw new EnglishExtractUnreadableError();
  const listOf = (value: unknown) => {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) throw new EnglishExtractUnreadableError();
    return value as unknown[];
  };
  if (raw.problems === undefined && raw.groups === undefined)
    throw new EnglishExtractUnreadableError();
  const rawGroups = listOf(raw.groups);
  const rawProblems = listOf(raw.problems);

  const { W, H, pad } = page;
  const warnings: string[] = [];

  // 1) 덧붙인 여백을 걷어 bbox 를 원래 쪽 좌표로 — 깨진 것은 버린다
  const PW = W + pad * 2;
  let broken = 0;
  const unpad = (b: Record<string, unknown>) =>
    clampToPage(
      typeof b.left === "number" && typeof b.width === "number"
        ? {
            ...b,
            left: (((b.left * PW) / 1000 - pad) * 1000) / W,
            width: (((b.width * PW) / 1000) * 1000) / W,
          }
        : b,
    );
  const candidates = (items: unknown[], kind: Candidate["kind"]): Candidate[] =>
    items.flatMap((item) => {
      if (!isJsonRecord(item) || !isJsonRecord(item.bbox)) {
        broken++;
        return [];
      }
      const unpadded = unpad(item.bbox);
      if (!validBox(unpadded)) {
        broken++;
        return [];
      }
      const { left, top, width, height } = unpadded;
      return [{ kind, raw: item, bbox: { left, top, width, height } }];
    });
  // 시험대와 같은 차례 — 머리 먼저, 그다음 문항(대체 길의 이웃 경계가 이 차례로 정해진다)
  const regs = [
    ...candidates(rawGroups, "group"),
    ...candidates(rawProblems, "question"),
  ];

  // 대체 길 — 모든 영역의 대략 상자를 글줄에 맞춰 둔다. 번호표가 맞는 영역은 아래에서 덮어쓴다.
  const boxes = snapEnglishRegions(
    page,
    regs.map((r) => r.bbox),
  );

  // 2) 번호표 → [첫 줄, 끝 줄](단 안의 글줄 차례)
  const colLines = (c: number) => page.lines.filter((l) => l.col === c);
  const spans = regs.map((r) => {
    const ids = Array.isArray(r.raw.lines) ? r.raw.lines : null;
    const a = ids
      ? page.lines.findIndex((l) => l.id === String(ids[0]).trim())
      : -1;
    const b = ids
      ? page.lines.findIndex((l) => l.id === String(ids[ids.length - 1]).trim())
      : -1;
    if (a < 0 || b < 0 || b < a || page.lines[a].col !== page.lines[b].col)
      return null;
    const col = page.lines[a].col,
      cl = colLines(col);
    return {
      col,
      s: cl.indexOf(page.lines[a]),
      e: cl.indexOf(page.lines[b]),
      first: page.lines[a].id,
      last: page.lines[b].id,
    };
  });

  // 3) 안전장치 — 영역 바로 뒤의 주인 없는 글줄이 보통 줄 간격으로 이어지면 붙인다
  const attached = regs.map(() => 0);
  for (const col of new Set(spans.flatMap((x) => (x ? [x.col] : [])))) {
    const cl = colLines(col);
    const pitch = (() => {
      const d = cl
        .slice(1)
        .map((l, k) => l.y0 - cl[k].y0)
        .filter((v) => v > 15 && v < 90)
        .sort((p, q) => p - q);
      return d[Math.floor(d.length / 2)] || 36;
    })();
    const mine = spans
      .map((x, k) => ({ x, k }))
      .flatMap((o) => (o.x && o.x.col === col ? [{ x: o.x, k: o.k }] : []))
      .sort((p, q) => p.x.s - q.x.s);
    const taken = new Set<number>();
    for (const o of mine) for (let j = o.x.s; j <= o.x.e; j++) taken.add(j);
    for (const o of mine) {
      let j = o.x.e + 1;
      while (
        j < cl.length &&
        !taken.has(j) &&
        cl[j].y0 - cl[j - 1].y1 < 1.8 * pitch &&
        cl[j].y1 - cl[j].y0 >= 14 &&
        cl[j].y1 < H * 0.93
      ) {
        taken.add(j);
        o.x.e = j;
        attached[o.k]++;
        j++;
      }
    }
  }

  // 4) 글줄 범위 → 상자
  spans.forEach((sp, k) => {
    if (!sp) return;
    const cl = colLines(sp.col);
    const first = cl[sp.s],
      last = cl[sp.e];
    const above = sp.s > 0 ? first.y0 - cl[sp.s - 1].y1 : 40;
    // 아래 끝은 본문 테두리 아랫면(`frameBottom`)을 넘지 않는다 — 마지막 보기 줄 아래에서 끊고 선 · 꼬리말을 안 담는다
    const below = belowRoom(
      sp.e + 1 < cl.length ? cl[sp.e + 1].y0 - last.y1 : 40,
      page.floors?.[sp.col],
      last.y1,
    );
    const y0 = Math.max(0, first.y0 - Math.min(12, Math.floor(above / 2)));
    const y1 = Math.min(H, last.y1 + Math.min(12, Math.floor(below / 2)));
    const c = page.columns[sp.col];
    const x0 = Math.max(0, c.x0 - 7),
      x1 = Math.min(W, c.x1 + 7);
    boxes[k] = {
      left: (x0 * 1000) / W,
      top: (y0 * 1000) / H,
      width: ((x1 - x0) * 1000) / W,
      height: ((y1 - y0) * 1000) / H,
    };
  });

  // 계약 꼴로 — 그래도 어긋나는 영역(쪽 끝에 붙은 상자의 반올림 따위)은 버린다
  const regions: EnglishExtractRegion[] = [];
  let droppedFigures = 0;
  regs.forEach((r, k) => {
    const sp = spans[k];
    // 문항 안의 도표 · 그림 — 머리(group)의 도형은 받지 않는다(도형은 문항 하나의 것이다)
    const figures =
      r.kind === "question"
        ? figuresOf(r.raw.figures, boxes[k], unpad, () => droppedFigures++)
        : [];
    const region: EnglishExtractRegion = {
      kind: r.kind,
      label: r.kind === "question" ? labelOf(r.raw.label) : "",
      from: r.kind === "group" ? rangeLabel(r.raw.from) : null,
      to: r.kind === "group" ? rangeLabel(r.raw.to) : null,
      continues: r.raw.continues === true,
      box: boxes[k],
      lines: sp ? [sp.first, sp.last] : null,
      attachedLines: attached[k],
      ...(figures.length ? { figures } : {}),
    };
    const checked = englishExtractRegionSchema.safeParse(region);
    if (checked.success) regions.push(checked.data);
    else broken++;
  });
  if (broken)
    warnings.push(`잘못되거나 쪽 밖인 영역 ${broken}개를 제외했습니다.`);
  if (droppedFigures)
    warnings.push(
      `문항 밖이거나 너무 작거나 잘못된 도형 영역 ${droppedFigures}개를 제외했습니다.`,
    );

  // 5) 읽는 차례 — 왼쪽 단 위→아래, 오른쪽 단 위→아래(묶기 `assembleEnglishExam` 과 같은 단 판정)
  // 글줄이 하나도 없는 빈 쪽은 `detectColumns` 가 쪽 밖까지 두 단을 내도 한 단으로 알린다
  const two = page.columns.length > 1 && page.lines.length > 0;
  const column = (region: EnglishExtractRegion) =>
    two ? englishExtractColumn(region.box) : 0;
  regions.sort((a, b) => column(a) - column(b) || a.box.top - b.box.top);

  const detectedGrade = gradeOf(raw.detectedGrade, warnings);
  const modelWarnings = Array.isArray(raw.warnings)
    ? raw.warnings.flatMap((w) =>
        typeof w === "string" && w.trim()
          ? [w.trim().slice(0, WARNING_CHARS)]
          : [],
      )
    : [];
  return {
    regions,
    columns: two ? 2 : 1,
    detectedGrade,
    warnings: [...warnings, ...modelWarnings].slice(0, WARNINGS_MAX),
    // 쪽 방향(2026-12-08) — 모델이 true 라고 할 때만. «true» 글자 · 1 은 받지 않는다(지시문: 확실하지 않으면 false)
    ...(raw.upsideDown === true ? { upsideDown: true } : {}),
  };
}

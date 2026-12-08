import { z } from "zod";
import type { QuickCreateComponents } from "./textbookQuickCreate.contract";

/**
 * 교재 만들기 «구성 확인» — 구성의 차례와 지면 색(원장님 확정 2026-12-08, E안).
 *
 * 차례는 묶음 안에서만 바뀐다(«표지 · 목차는 앞에 … 나머지 구성들은 적당한 자유»).
 * 표지 · 목차는 책 맨 앞, 단원 도입은 단원 맨 앞에 고정이라 차례 목록에 들어가지 않는다.
 * 묶음의 기본 차례는 지금 조립 순서 그대로다 — 차례를 보내지 않은 요청은 지금과 똑같이 돈다.
 */
export const QUICK_CREATE_COMPONENT_GROUPS = {
  /** 표지 · 목차 다음, 첫 단원 앞. */
  front: ["learningGuide", "learningPlan", "questionLog"],
  /** 소단원 하나의 지면 — 모든 소단원에 같은 차례로 들어간다. */
  section: [
    "dialogue",
    "preparation",
    "errorCheck",
    "concepts",
    "termRecall",
    "conceptStudy",
    "clozeRecall",
    "sentenceRecall",
    "dialogueCheck",
    "conceptBlankTest",
    "explainActivity",
    "conceptMap",
    "basicCheck",
    "workedExamples",
    "practice",
    "reasoning",
    "review",
    "assessment",
    "written",
  ],
  /** 단원의 마지막 소단원 뒤. */
  unitEnd: ["rest"],
  /** 마지막 단원 뒤. */
  back: ["conceptIndex", "typeIndex"],
} as const satisfies Record<string, readonly (keyof QuickCreateComponents)[]>;

export const QUICK_CREATE_FIXED_COMPONENTS = {
  front: ["cover", "tableOfContents"],
  unit: ["unitIntro"],
} as const satisfies Record<string, readonly (keyof QuickCreateComponents)[]>;

export type QuickCreateComponentGroup =
  keyof typeof QUICK_CREATE_COMPONENT_GROUPS;
export type QuickCreateMovableComponent =
  (typeof QUICK_CREATE_COMPONENT_GROUPS)[QuickCreateComponentGroup][number];
export type QuickCreateComponentOrder = {
  [
    G in QuickCreateComponentGroup
  ]: (typeof QUICK_CREATE_COMPONENT_GROUPS)[G][number][];
};
export const QUICK_CREATE_GROUP_KEYS = Object.keys(
  QUICK_CREATE_COMPONENT_GROUPS,
) as QuickCreateComponentGroup[];

/**
 * 서로 기대는 짝 — 최소한으로만 막는다. 지면 글이 앞 구성을 직접 가리키는 것만 짝이다.
 * «대화 읽기 확인»은 «수업을 떠올리며 물음에 답하고»로 시작한다(quickCreateRecovery.ts).
 * 대표예제와 그 확인문제는 한 구성(카드) 안의 짝이라 갈라질 수 없어 규칙이 필요 없다.
 */
export const QUICK_CREATE_ORDER_RULES = [
  {
    group: "section",
    before: "dialogue",
    after: "dialogueCheck",
    reason:
      "대화 읽기 확인은 앞의 개념 설명을 떠올리며 답하는 활동이라 개념 설명 뒤에 둡니다.",
  },
] as const satisfies readonly {
  group: QuickCreateComponentGroup;
  before: QuickCreateMovableComponent;
  after: QuickCreateMovableComponent;
  reason: string;
}[];

export function groupOfComponent(
  key: string,
): QuickCreateComponentGroup | null {
  return (
    QUICK_CREATE_GROUP_KEYS.find((group) =>
      (QUICK_CREATE_COMPONENT_GROUPS[group] as readonly string[]).includes(key),
    ) ?? null
  );
}

export function defaultComponentOrder(): QuickCreateComponentOrder {
  return {
    front: [...QUICK_CREATE_COMPONENT_GROUPS.front],
    section: [...QUICK_CREATE_COMPONENT_GROUPS.section],
    unitEnd: [...QUICK_CREATE_COMPONENT_GROUPS.unitEnd],
    back: [...QUICK_CREATE_COMPONENT_GROUPS.back],
  };
}

/** Listed keys keep their order; a key the request does not name follows in its default place. */
export function normalizeComponentOrder(
  order: Partial<QuickCreateComponentOrder> | undefined,
): QuickCreateComponentOrder {
  const result = defaultComponentOrder();
  for (const group of QUICK_CREATE_GROUP_KEYS) {
    const listed = (order?.[group] ?? []) as string[];
    const all = QUICK_CREATE_COMPONENT_GROUPS[group] as readonly string[];
    (result[group] as string[]) = [
      ...listed.filter((key) => all.includes(key)),
      ...all.filter((key) => !listed.includes(key)),
    ];
  }
  return result;
}

/** The first rule a full order breaks, among components that are both in the book. */
export function componentOrderIssue(
  order: QuickCreateComponentOrder,
  components: Partial<QuickCreateComponents>,
): string | null {
  for (const rule of QUICK_CREATE_ORDER_RULES) {
    if (!components[rule.before] || !components[rule.after]) continue;
    const keys = order[rule.group] as readonly string[];
    if (keys.indexOf(rule.after) < keys.indexOf(rule.before))
      return rule.reason;
  }
  return null;
}

export type ComponentMove =
  | 1
  | -1
  | { before: QuickCreateMovableComponent }
  | { after: QuickCreateMovableComponent };

/**
 * One card moved inside its own group; every hidden (turned-off) component keeps its place.
 * `±1` steps over the next shown card. Returns null when the move leaves the group, has no
 * neighbour, or breaks a pair rule — the caller explains why with `componentOrderIssue`.
 */
export function moveComponent(
  order: QuickCreateComponentOrder,
  components: Partial<QuickCreateComponents>,
  key: QuickCreateMovableComponent,
  move: ComponentMove,
): QuickCreateComponentOrder | null {
  const group = groupOfComponent(key);
  if (!group) return null;
  const keys = [...(order[group] as string[])];
  let target: string;
  let after: boolean;
  if (typeof move === "number") {
    const shown = keys.filter(
      (entry) =>
        entry === key || components[entry as QuickCreateMovableComponent],
    );
    const neighbour = shown[shown.indexOf(key) + move];
    if (!neighbour) return null;
    target = neighbour;
    after = move === 1;
  } else {
    target = "before" in move ? move.before : move.after;
    after = !("before" in move);
  }
  if (target === key || groupOfComponent(target) !== group) return null;
  keys.splice(keys.indexOf(key), 1);
  keys.splice(keys.indexOf(target) + (after ? 1 : 0), 0, key);
  const next = { ...order, [group]: keys } as QuickCreateComponentOrder;
  return componentOrderIssue(next, components) ? null : next;
}

const groupOrderSchema = <K extends readonly [string, ...string[]]>(keys: K) =>
  z
    .array(z.enum(keys))
    .max(keys.length)
    .refine((list) => new Set(list).size === list.length, {
      message: "같은 구성을 두 번 넣을 수 없습니다.",
    });
/** 묶음별 구성 차례. 고정 구성(표지 · 목차 · 단원 도입)은 넣지 않는다. */
export const quickCreateComponentOrderSchema = z.strictObject({
  front: groupOrderSchema(QUICK_CREATE_COMPONENT_GROUPS.front),
  section: groupOrderSchema(QUICK_CREATE_COMPONENT_GROUPS.section),
  unitEnd: groupOrderSchema(QUICK_CREATE_COMPONENT_GROUPS.unitEnd),
  back: groupOrderSchema(QUICK_CREATE_COMPONENT_GROUPS.back),
});

/* ───────────────────────────── 색 ───────────────────────────── */

export const TEXTBOOK_THEME_SLOTS = [
  { key: "accent", label: "강조(번호 · 머리)" },
  { key: "student1", label: "첫째 학생 말풍선" },
  { key: "student2", label: "둘째 학생 말풍선" },
  { key: "teacher", label: "선생님 말풍선" },
  { key: "board", label: "칠판" },
  { key: "conceptBox", label: "개념 상자" },
] as const;
export type TextbookThemeSlot = (typeof TEXTBOOK_THEME_SLOTS)[number]["key"];
export type TextbookTheme = Record<TextbookThemeSlot, string>;

/** 지금 지면의 색 그대로(html.ts `--tb-accent` · dialogueCss.ts · contentCss.ts). */
export const DEFAULT_TEXTBOOK_THEME: TextbookTheme = {
  accent: "#086c61",
  student1: "#fff0b8",
  student2: "#dcedf8",
  teacher: "#ffffff",
  board: "#2e4a3b",
  conceptBox: "#edf5f0",
};
/** 지금 지면의 강조 갈래 — 강조가 기본일 때는 이 값을 그대로 둔다(계산하지 않는다). */
const DEFAULT_ACCENT_FAMILY = {
  accent: "#086c61",
  dark: "#073f3b",
  soft: "#edf5f0",
  light: "#d6e4df",
  signal: "#d6ed75",
};
/** 말풍선 글자(dialogueCss.ts `.tb-bubble{color:#263d32}`). */
export const TEXTBOOK_BUBBLE_INK = "#263d32";
/** 칠판 분필 글자와 제목(dialogueCss.ts). */
export const TEXTBOOK_CHALK_INKS = ["#f4f2e8", "#f3dd8a"] as const;
export const TEXTBOOK_MIN_CONTRAST = 4.5;

/** E안 견본 색에서 출발해 대비를 맞췄다(4.5:1 — 시험이 모음마다 잰다). */
export const TEXTBOOK_THEME_PRESETS = {
  basic: { label: "기본", theme: DEFAULT_TEXTBOOK_THEME },
  ocean: {
    label: "바다",
    theme: {
      accent: "#2f5d8a",
      student1: "#fde7c8",
      student2: "#d6eef0",
      teacher: "#ffffff",
      board: "#1f3a4f",
      conceptBox: "#e8f0f7",
    },
  },
  sunset: {
    label: "노을",
    theme: {
      accent: "#9a4b2f",
      student1: "#fbe3d4",
      student2: "#ece4f3",
      teacher: "#ffffff",
      board: "#3b2f2b",
      conceptBox: "#f8ece4",
    },
  },
  mono: {
    label: "흑백 인쇄",
    theme: {
      accent: "#333333",
      student1: "#eeeeee",
      student2: "#d9d9d9",
      teacher: "#ffffff",
      board: "#333333",
      conceptBox: "#f0f0f0",
    },
  },
} as const satisfies Record<string, { label: string; theme: TextbookTheme }>;
export type TextbookThemePreset = keyof typeof TEXTBOOK_THEME_PRESETS;

const channels = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const toHex = (values: number[]) =>
  `#${values.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
/** `weight` of `other` mixed into `hex` (0 → hex, 1 → other). */
export function mixColor(hex: string, other: string, weight: number): string {
  const a = channels(hex),
    b = channels(other);
  return toHex(a.map((value, index) => value + (b[index]! - value) * weight));
}
function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
/** WCAG 2 contrast ratio. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** The accent and the shades the page derives from it (header rules, soft panels, dark heads). */
export function themeAccentFamily(accent: string) {
  if (accent === DEFAULT_ACCENT_FAMILY.accent)
    return { ...DEFAULT_ACCENT_FAMILY };
  return {
    accent,
    dark: mixColor(accent, "#000000", 0.45),
    soft: mixColor(accent, "#ffffff", 0.92),
    light: mixColor(accent, "#ffffff", 0.78),
    signal: mixColor(accent, "#ffffff", 0.6),
  };
}
/** A bubble's edge: the default keeps its tuned edge; a chosen colour draws a darker one. */
export function themeBubbleEdge(
  slot: "student1" | "student2" | "teacher",
  colour: string,
) {
  const defaults = {
    student1: "#eadfaf",
    student2: "#bcd6e8",
    teacher: "#dfe8e1",
  };
  return colour === DEFAULT_TEXTBOOK_THEME[slot]
    ? defaults[slot]
    : mixColor(colour, "#000000", 0.12);
}

/** The inks a slot is read against: the reason a colour cannot be chosen. */
function slotInks(theme: TextbookTheme, slot: TextbookThemeSlot): string[] {
  switch (slot) {
    case "accent":
      // Numbers and heads in the accent on paper and on the accent's own soft panel.
      return ["#ffffff", themeAccentFamily(theme.accent).soft];
    case "board":
      return [...TEXTBOOK_CHALK_INKS];
    case "conceptBox":
      return [themeAccentFamily(theme.accent).dark];
    default:
      return [TEXTBOOK_BUBBLE_INK];
  }
}
/** One line explaining why this slot's colour cannot be chosen, or null when it reads. */
export function themeSlotIssue(
  theme: TextbookTheme,
  slot: TextbookThemeSlot,
): string | null {
  const ratio = Math.min(
    ...slotInks(theme, slot).map((ink) => contrastRatio(theme[slot], ink)),
  );
  if (ratio >= TEXTBOOK_MIN_CONTRAST) return null;
  const shown = Math.floor(ratio * 10) / 10;
  return `${slot === "board" ? "분필 글자" : "글자"}와의 대비가 ${shown.toFixed(1)}:1이라 고를 수 없습니다. ${TEXTBOOK_MIN_CONTRAST}:1 이상인 색을 고르세요.`;
}

const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/, { message: "색은 #rrggbb 꼴로 씁니다." });
/** 칸 여섯의 색. 글자와의 대비가 4.5:1 미만인 칸은 받지 않는다. */
export const textbookThemeSchema = z
  .strictObject({
    accent: hexColorSchema,
    student1: hexColorSchema,
    student2: hexColorSchema,
    teacher: hexColorSchema,
    board: hexColorSchema,
    conceptBox: hexColorSchema,
  })
  .superRefine((theme, ctx) => {
    for (const { key } of TEXTBOOK_THEME_SLOTS) {
      const issue = themeSlotIssue(theme, key);
      if (issue) ctx.addIssue({ code: "custom", path: [key], message: issue });
    }
  });

/** 수학을 숨긴 학생(영어만 — 원장님 2026-12-22)의 첫 화면. 갈 곳이 없거나 읽지 못하면 수학을 그대로 보여 준다. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  rows: new Map<string, unknown>(),
  fail: false,
}));
vi.mock("server-only", () => ({}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  cache: <T>(fn: T) => fn,
}));
vi.mock("@/lib/db", () => ({
  db: {
    appSetting: {
      findUnique: async ({ where }: { where: { key: string } }) => {
        if (store.fail) throw new Error("DB");
        return store.rows.has(where.key)
          ? { value: store.rows.get(where.key), updatedAt: new Date(0) }
          : null;
      },
    },
  },
}));

import { getStudentHomeWithoutMath } from "@/lib/learn/studentMathHidden";

const ID = "63093750-314c-43ff-b5ff-5021da6a1537";
const hide = (value: unknown = true) =>
  store.rows.set(`student.math-hidden.${ID}`, value);
const menus = (...enabled: string[]) =>
  store.rows.set(`student.learning-menus.${ID}`, { version: 1, enabled });

beforeEach(() => {
  store.rows.clear();
  store.fail = false;
  vi.unstubAllEnvs();
});

describe("수학을 숨긴 학생의 첫 화면", () => {
  it("설정이 없으면 수학 그대로", async () => {
    menus("english-listening");
    expect(await getStudentHomeWithoutMath(ID)).toBeNull();
  });

  it("영어 듣기가 열려 있으면 그리로 · 강의만 있으면 강의로", async () => {
    hide();
    menus("lectures", "english-listening");
    expect(await getStudentHomeWithoutMath(ID)).toBe(
      "/learn/english-listening",
    );
    menus("lectures");
    expect(await getStudentHomeWithoutMath(ID)).toBe("/learn/lectures");
  });

  it("지문 과제가 켜져 있으면 영어 홈으로 — 듣기 · 지문 과제를 한눈에 보는 화면(원장님 2026-12-24 «홈을 만들어»)", async () => {
    hide();
    menus("lectures", "english-listening");
    vi.stubEnv("ENGLISH_READING_TASK", "on");
    expect(await getStudentHomeWithoutMath(ID)).toBe("/learn/english");
    // 영어가 닫힌 학생은 스위치와 상관없이 강의로
    menus("lectures");
    expect(await getStudentHomeWithoutMath(ID)).toBe("/learn/lectures");
    // 글자 그대로 on 이 아니면 꺼진 것이다 — 듣기 화면이 첫 화면
    menus("english-listening");
    vi.stubEnv("ENGLISH_READING_TASK", "ON");
    expect(await getStudentHomeWithoutMath(ID)).toBe(
      "/learn/english-listening",
    );
  });

  it("🔴 갈 곳이 없거나 · 값이 true 가 아니거나 · 못 읽으면 수학 그대로 — 빈 화면이나 되돌이를 만들지 않는다", async () => {
    hide();
    expect(await getStudentHomeWithoutMath(ID)).toBeNull();
    menus("english-listening");
    hide("true");
    expect(await getStudentHomeWithoutMath(ID)).toBeNull();
    hide();
    store.fail = true;
    expect(await getStudentHomeWithoutMath(ID)).toBeNull();
  });
});

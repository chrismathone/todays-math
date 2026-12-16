// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { teacherFeatureEnabled } from "@/lib/teacherFeatureSwitch.server";

const a = "329dcbc4-e019-4461-9f40-d078dd74ffd8";
const b = "76cf22f7-2e6a-4b3d-a08e-4c816b29a53b";
const flag = "TEXTBOOK_PAGE_FLOW";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("opens an exact teacher list or the exact global value", () => {
  vi.stubEnv(flag, ` ${a} , ${b.toUpperCase()} `);
  expect(teacherFeatureEnabled(flag, a)).toBe(true);
  expect(teacherFeatureEnabled(flag, b)).toBe(true);
  expect(teacherFeatureEnabled(flag, a.slice(0, -1))).toBe(false);
  expect(teacherFeatureEnabled(flag, a.toUpperCase())).toBe(true);
  vi.stubEnv(flag, "on");
  expect(teacherFeatureEnabled(flag, a)).toBe(true);
  expect(teacherFeatureEnabled(flag, undefined)).toBe(false);
});

it.each([
  undefined,
  "",
  " off ",
  "ON",
  " on ",
  `on,${a}`,
  `${a},invalid`,
  `${a},`,
])("fails closed for %s", (value) => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv(flag, value);
  expect(teacherFeatureEnabled(flag, a)).toBe(false);
});

it("warns once per malformed switch and logs no list values", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const checks = "TEXTBOOK_LECTURE_CHECKS";
  const fill = "TEXTBOOK_EXERCISE_FILL";
  for (const off of ["", "off", undefined]) {
    vi.stubEnv(checks, off);
    expect(teacherFeatureEnabled(checks, a)).toBe(false);
  }
  expect(warn).not.toHaveBeenCalled();
  for (const feature of [checks, fill] as const) {
    vi.stubEnv(feature, `on,${a}`);
    expect(teacherFeatureEnabled(feature, a)).toBe(false);
    vi.stubEnv(feature, b);
    expect(teacherFeatureEnabled(feature, b)).toBe(true);
    vi.stubEnv(feature, `${a},invalid`);
    expect(teacherFeatureEnabled(feature, a)).toBe(false);
  }
  expect(warn.mock.calls).toEqual([
    [`${checks} 형식 오류`],
    [`${fill} 형식 오류`],
  ]);
});

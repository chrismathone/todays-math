// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const readFile = vi.hoisted(() => vi.fn());
vi.mock("node:fs/promises", () => ({ readFile }));

const first = "초3::대단원::첫 소단원";
const second = "초3::대단원::둘째 소단원";
const manuscript = (sectionKey: string) => ({
  grade: sectionKey.split("::")[0],
  sectionKey,
  conceptIds: ["e3-1-c1"],
  dialogue: [{ markdown: "원고" }],
});

beforeEach(() => {
  vi.resetModules();
  readFile.mockReset();
});

it("reads no manuscripts for coverage and shares one read per requested grade", async () => {
  const {
    conceptScriptFor,
    conceptScriptCoverage,
    conceptScriptSemesterCoverage,
  } = await import("@/lib/textbook/conceptScripts");
  expect(conceptScriptCoverage().coveredSections).toBe(360);
  expect(conceptScriptSemesterCoverage()).toHaveLength(14);
  expect(await conceptScriptFor("초2::대단원::소단원")).toBeUndefined();
  expect(readFile).not.toHaveBeenCalled();

  readFile.mockResolvedValueOnce(
    JSON.stringify([manuscript(first), manuscript(second)]),
  );
  const [a, b, copy] = await Promise.all([
    conceptScriptFor(first),
    conceptScriptFor(second),
    conceptScriptFor(first),
  ]);
  expect(readFile).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/[/\\]e3\.json$/),
    "utf8",
  );
  expect(b?.sectionKey).toBe(second);
  a!.dialogue[0].markdown = "수정";
  expect(copy?.dialogue[0].markdown).toBe("원고");
  expect(await conceptScriptFor("초3::대단원::없는 소단원")).toBeUndefined();

  const middle = "중1::대단원::소단원";
  readFile.mockResolvedValueOnce(JSON.stringify([manuscript(middle)]));
  expect((await conceptScriptFor(middle))?.sectionKey).toBe(middle);
  expect(readFile).toHaveBeenNthCalledWith(
    2,
    expect.stringMatching(/[/\\]m1\.json$/),
    "utf8",
  );
});

it("lets all waiting requests fail together and retries failed reads and invalid data", async () => {
  const { conceptScriptFor } = await import("@/lib/textbook/conceptScripts");
  readFile
    .mockRejectedValueOnce(new Error("일시적인 읽기 오류"))
    .mockResolvedValueOnce(
      JSON.stringify([manuscript(first), manuscript(first)]),
    )
    .mockResolvedValueOnce(
      JSON.stringify([manuscript(first), manuscript(second)]),
    );

  const a = conceptScriptFor(first);
  const b = conceptScriptFor(second);
  await Promise.all([
    expect(a).rejects.toThrow("일시적인 읽기 오류"),
    expect(b).rejects.toThrow("일시적인 읽기 오류"),
  ]);
  expect(readFile).toHaveBeenCalledTimes(1);
  await expect(conceptScriptFor(first)).rejects.toThrow("소단원 열쇠가 중복");
  expect((await conceptScriptFor(second))?.sectionKey).toBe(second);
  expect(readFile).toHaveBeenCalledTimes(3);
});

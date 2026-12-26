/** 구독 CLI의 배선만 본다. 실제 CLI를 띄우지 않는다. */
import { describe, it, expect, vi } from "vitest";
import {
  PassageModels,
  writerOption,
} from "../../../scripts/english-passage-engine/run";
import type { CliPool } from "../../../scripts/listening-practice/variants/lib/cliPool";
import { SOLVER_SCHEMA } from "@/lib/english/passage-engine/prompt";

const fakePool = () => ({
  codex: vi.fn<CliPool["codex"]>().mockResolvedValue('{"items":[]}'),
  claude: vi.fn<CliPool["claude"]>().mockResolvedValue('{"items":[]}'),
  judge: vi
    .fn<CliPool["judge"]>()
    .mockResolvedValue({ by: "codex", text: '{"items":[]}' }),
});

describe("쓰는 모델 · 푸는 모델", () => {
  it("쓰는 쪽은 생략하면 Claude이고 오타는 쓰기 전에 거절한다", () => {
    expect(writerOption(null)).toBe("claude");
    expect(writerOption("claude")).toBe("claude");
    expect(writerOption("codex")).toBe("codex");
    expect(() => writerOption("")).toThrow("--writer");
    expect(() => writerOption("code")).toThrow("--writer");
  });
  it("기본은 글감 · 쓰기 · 고치기 · 검수를 Claude로 하고 풀이만 별도로 부른다", async () => {
    const pool = fakePool();
    const models = new PassageModels(pool, "claude");
    expect(models.solverModel).toBe("gpt-6.2-sol");
    await models.topics("글감", "칸");
    await models.write("짓기", "쓰기", false, false);
    await models.write("짓기", "고치기", true, false);
    await models.review("검수");
    await models.explain("해설");
    await models.solve("학생 지면");
    expect(pool.claude.mock.calls.slice(0, 3)).toEqual([
      ["글감", "칸"],
      ["짓기", "쓰기"],
      ["짓기", "고치기"],
    ]);
    expect(pool.claude).toHaveBeenCalledTimes(4);
    expect(pool.judge).toHaveBeenCalledTimes(1);
    expect(pool.codex).toHaveBeenCalledExactlyOnceWith(
      "학생 지면",
      SOLVER_SCHEMA,
      { model: models.solverModel },
    );
  });
  it("코덱스 글감 · 쓰기 · 고치기는 한 모델이고 답을 안 보고 푸는 모델은 다르다", async () => {
    const pool = fakePool();
    const models = new PassageModels(pool, "codex");
    expect(models.writerModel).toBe("gpt-6.2-sol");
    expect(models.solverModel).toBe("gpt-6.1-sol");
    expect(await models.topics("글감", "칸")).toEqual([]);
    await models.write("짓기", "쓰기", false, false);
    await models.write("짓기", "고치기", true, false);
    await models.solve("학생 지면");
    await models.review("답이 든 검수본");
    await models.explain("해설");
    await models.guess("보기");
    const calls = pool.codex.mock.calls;
    expect(calls.slice(0, 3).map(([, , options]) => options?.model)).toEqual(
      Array(3).fill(models.writerModel),
    );
    expect(calls[1][0]).toContain("짓기\n\n쓰기");
    expect(calls[2][0]).toContain("고치기");
    expect(calls[3]).toEqual([
      "학생 지면",
      SOLVER_SCHEMA,
      { model: models.solverModel },
    ]);
    expect(models.solverModel).not.toEqual(models.writerModel);
    expect(calls.slice(4, 6).map(([, , options]) => options?.model)).toEqual([
      models.solverModel,
      models.solverModel,
    ]);
    for (const [, , options] of calls) {
      expect(options?.model).toBeDefined();
      expect(options?.model).not.toMatch(/astra/i);
    }
    expect(calls).toHaveLength(7);
    expect(pool.claude).not.toHaveBeenCalled();
    expect(pool.judge).not.toHaveBeenCalled();
  });
  it("도표를 고칠 때도 구독 CLI가 받을 수 있는 스키마를 쓰고 도표 객체를 돌려준다", async () => {
    const pool = fakePool();
    const models = new PassageModels(pool, "codex");
    const chart = { labels: ["A", "B"], values: [1, 2] };
    pool.codex.mockResolvedValueOnce(
      JSON.stringify({ chart: JSON.stringify(chart) }),
    );
    expect(await models.write("도표", "수정", true, true)).toEqual({ chart });
    const [prompt, schema] = pool.codex.mock.calls[0];
    expect(prompt).toContain("원고 전체");
    expect(schema).toMatchObject({
      properties: { chart: { type: "string" } },
      additionalProperties: false,
    });
  });
  it.each(["claude", "codex"] as const)(
    "%s가 쓴 글에서 풀이가 막혀도 쓴 모델에 넘기지 않는다",
    async (writer) => {
      const pool = fakePool();
      const models = new PassageModels(pool, writer);
      pool.codex.mockRejectedValue(new Error("한도"));
      await expect(models.solve("학생 지면")).rejects.toThrow("한도");
      expect(pool.judge).not.toHaveBeenCalled();
      expect(pool.claude).not.toHaveBeenCalled();
    },
  );
});

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TextbookActor } from "@/lib/textbook/access";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_route: string, handler: unknown) => handler,
}));
const gate = vi.hoisted(() => ({
  actor: null as TextbookActor | null,
  info: vi.fn(),
  bundle: vi.fn(),
}));
vi.mock("@/lib/textbook/server/authorize", () => ({
  TEXTBOOK_MENU: "textbook",
  textbookHeaders: {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  },
  authorizeTextbook: async () => ({ actor: gate.actor, response: null }),
}));
vi.mock("@/lib/textbook/server/prismaSql", () => ({ textbookDb: {} }));
vi.mock("@/lib/textbook/binding/bundle.server", () => ({
  readBindingInfo: gate.info,
  buildBindingBundle: gate.bundle,
}));

import { GET as getBundle } from "@/app/api/textbook/editions/[editionId]/binding/bundle/route";
import { GET as getInfo } from "@/app/api/textbook/editions/[editionId]/binding/route";
import { notFound } from "@/lib/textbook/server/errors";

const EDITION = "22222222-2222-4222-8222-222222222222";
const params = { params: Promise.resolve({ editionId: EDITION }) };

beforeEach(() => {
  gate.actor = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "원장",
    branchId: null,
  };
  gate.info.mockReset();
  gate.bundle.mockReset();
});

describe("GET …/binding — 판 정보", () => {
  it("계약을 지난 판 정보를 낸다", async () => {
    gate.info.mockResolvedValue({
      enabled: true,
      editions: [
        { edition: "student", pageCount: 213, coverIsFirstPage: true },
      ],
    });
    const response = await getInfo(
      new Request(
        `https://today.test/api/textbook/editions/${EDITION}/binding`,
      ),
      params,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: {
        enabled: true,
        editions: [
          { edition: "student", pageCount: 213, coverIsFirstPage: true },
        ],
      },
    });
    expect(gate.info).toHaveBeenCalledWith({}, gate.actor, EDITION);
  });
  it("판본 아이디가 틀리면 부르지 않고 404", async () => {
    const response = await getInfo(new Request("https://today.test/x"), {
      params: Promise.resolve({ editionId: "nope" }),
    });
    expect(response.status).toBe(404);
    expect(gate.info).not.toHaveBeenCalled();
  });
});

describe("GET …/binding/bundle — 제본소 묶음", () => {
  it("판 · 설정을 넘기고 ZIP 을 한글 이름으로 흘려 보낸다", async () => {
    const zip = new Uint8Array([80, 75, 3, 4, 1, 2, 3]);
    gate.bundle.mockResolvedValue({
      zip,
      name: "M2-1·B 학생용 제본소 묶음.zip",
    });
    const response = await getBundle(
      new Request(
        `https://today.test/api/textbook/editions/${EDITION}/binding/bundle?edition=student&s=abc`,
      ),
      params,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(response.headers.get("content-length")).toBe("7");
    expect(response.headers.get("content-disposition")).toBe(
      `attachment; filename="textbook-binding.zip"; filename*=UTF-8''${encodeURIComponent("M2-1·B 학생용 제본소 묶음.zip")}`,
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([...zip]);
    expect(gate.bundle).toHaveBeenCalledWith(
      {},
      gate.actor,
      EDITION,
      "student",
      "abc",
    );
  });
  it("서버 함수의 거절을 그대로 알린다(스위치가 닫히면 404)", async () => {
    gate.bundle.mockRejectedValue(notFound("제본소 파일"));
    const response = await getBundle(
      new Request(`https://today.test/x?edition=student&s=abc`),
      params,
    );
    expect(response.status).toBe(404);
  });
});

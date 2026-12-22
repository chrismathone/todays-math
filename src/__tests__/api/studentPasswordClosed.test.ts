/**
 * 학생은 비밀번호를 바꾸지 못한다 — 받은 비밀번호를 그대로 쓴다(원장님 2026-12-22
 * «그냥 학생 비밀번호 못바꾸도록해 기존 비밀번호 유지»). 스위치는 `src/lib/learn/studentPasswordPolicy.ts`.
 *
 * 🔴 DB 의 첫 로그인 표시(`mustChangePassword`)는 발급할 때 여전히 선다 — 그 표시를 날것으로 읽는 판정이 하나라도
 * 남으면 학생은 들어와도 그 화면만 막힌다(영어 듣기가 «듣기 자료를 찾을 수 없습니다»였다).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn(async () => null) }));
vi.mock("@/lib/db", () => ({ db: {} }));

import { POST } from "@/app/api/learn/password/route";
import {
  STUDENT_SELF_PASSWORD_CHANGE,
  studentMustChangePassword,
} from "@/lib/learn/studentPasswordPolicy";
import { studentTokenFor } from "@/lib/learn/studentSession";

describe("학생 비밀번호 바꾸기 — 닫힘", () => {
  it("첫 로그인 표시가 있어도 바꾸기 화면에 가두지 않는다", async () => {
    expect(STUDENT_SELF_PASSWORD_CHANGE).toBe(false);
    expect(studentMustChangePassword(true)).toBe(false);
    const token = await studentTokenFor("a1", async () => ({
      id: "a1",
      studentId: "s1",
      disabledAt: null,
      mustChangePassword: true,
      student: { name: "이서준", eywaWithdrawnAt: null },
    }));
    expect(token?.student?.mustChangePassword).toBe(false);
  });

  it("바꾸기 API 는 403 — 저장소를 건드리기 전에 끝난다", async () => {
    const response = await POST(
      new NextRequest("http://localhost:3000/api/learn/password", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ currentPassword: "1111", newPassword: "2580" }),
      }),
    );
    expect(response.status).toBe(403);
    expect((await response.json()).error.message).toBe(
      "비밀번호는 바꿀 수 없습니다.",
    );
  });

  it("DB 계정의 첫 로그인 표시를 날것으로 판정에 쓰는 곳이 없다 (전수)", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory())
          return name === "__tests__" || name === "mocks" ? [] : walk(full);
        return /\.tsx?$/.test(name) ? [full] : [];
      });
    const raw = walk(path.join(process.cwd(), "src")).flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .filter((line) =>
          /(?:if \(|\|\||&&|!)\s*!?(?:account|row)\??\.mustChangePassword|^\s*(?:account|row)\.mustChangePassword\s*(?:\|\||&&)/.test(
            line,
          ),
        )
        .map((line) => `${path.relative(process.cwd(), file)}: ${line.trim()}`),
    );
    // `access.ts` 는 부르는 쪽(`runtime/students.ts`)이 이미 판정을 지난 값을 넘기는 순수 함수다
    expect(
      raw.filter(
        (line) => !line.startsWith("src/lib/english/listening/access.ts"),
      ),
    ).toEqual([]);
  });
});

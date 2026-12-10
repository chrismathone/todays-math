// @vitest-environment node
/**
 * 듣기평가 연습(D-166)의 경로가 **실제 관문**에 적혀 있는가 — 라우트 시험만으로는 관문의 빠진 줄을 못 본다
 * (교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»). 학생 · 교사 · 메뉴 세 관문을 같이 잰다.
 */
import { describe, expect, it } from "vitest";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import { studentGateFor } from "@/lib/studentRouteAccess";
import {
  studentOptionalMenuAllowed,
  studentOptionalMenuForPath,
} from "@/lib/learn/studentLearningMenuPolicy";

const ID = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
const STUDENT = [
  ["GET", "/api/english/learn/listening/practice/sets"],
  ["GET", `/api/english/learn/listening/practice/sets/${ID}`],
  ["GET", "/api/english/learn/listening/practice/me"],
  ["GET", "/api/english/learn/listening/practice/today"],
  ["GET", "/api/english/learn/listening/practice/records"],
  ["POST", "/api/english/learn/listening/practice/runs"],
  ["GET", `/api/english/learn/listening/practice/runs/${ID}`],
  ["POST", `/api/english/learn/listening/practice/runs/${ID}/events`],
  ["POST", "/api/english/learn/listening/practice/exams"],
  ["GET", `/api/english/learn/listening/practice/exams/${ID}`],
  ["POST", `/api/english/learn/listening/practice/exams/${ID}/events`],
  ["GET", `/api/english/learn/listening/practice/media/sets/${ID}/audio/${ID}`],
  [
    "HEAD",
    `/api/english/learn/listening/practice/media/sets/${ID}/audio/${ID}`,
  ],
  [
    "GET",
    `/api/english/learn/listening/practice/media/exams/${ID}/items/3/audio`,
  ],
  [
    "GET",
    `/api/english/learn/listening/practice/media/sets/${ID}/images/listening-original/middle2/2026-2/q01-stem.png`,
  ],
] as const;
const TEACHER = [
  ["GET", "/api/english/listening/practice/homeworks"],
  ["POST", "/api/english/listening/practice/homeworks"],
  ["GET", `/api/english/listening/practice/homeworks/${ID}`],
  ["POST", `/api/english/listening/practice/homeworks/${ID}/cancel`],
  ["GET", `/api/english/listening/practice/homeworks/${ID}/plan`],
  ["GET", `/api/english/listening/practice/homeworks/${ID}/check`],
  ["GET", `/api/english/listening/practice/students/${ID}/report`],
  ["GET", `/api/english/listening/practice/students/${ID}/sets/${ID}/report`],
  // 교사 미리 듣기(«회차» 탭) — 세트 목록 · 세트(대본) · 회차 음원 · 그림
  ["GET", "/api/english/listening/practice/preview/sets"],
  ["GET", `/api/english/listening/practice/preview/sets/${ID}`],
  ["GET", `/api/english/listening/practice/preview/sets/${ID}/audio/${ID}`],
  ["HEAD", `/api/english/listening/practice/preview/sets/${ID}/audio/${ID}`],
  [
    "GET",
    `/api/english/listening/practice/preview/sets/${ID}/images/listening-original/middle2/2026-2/q01-stem.png`,
  ],
] as const;

describe("듣기평가 연습의 관문", () => {
  it("학생 — 첫 비밀번호를 바꾼 학생에게 연습 경로가 열리고, 영어듣기 메뉴를 따른다", () => {
    for (const [method, path] of STUDENT) {
      expect(studentGateFor(false, method, path).kind, path).toBe("allow");
      expect(studentGateFor(true, method, path).kind, path).toBe("forbidden");
      expect(studentOptionalMenuForPath(path), path).toBe("english-listening");
      expect(studentOptionalMenuAllowed([], path), path).toBe(false);
    }
    // 음원 · 그림은 읽기만
    for (const path of [
      `/api/english/learn/listening/practice/media/sets/${ID}/audio/${ID}`,
      `/api/english/learn/listening/practice/media/exams/${ID}/items/0/audio`,
    ])
      expect(studentGateFor(false, "POST", path).kind, path).toBe("forbidden");
    // 적지 않은 방법은 닫힌다
    expect(
      studentGateFor(
        false,
        "DELETE",
        `/api/english/learn/listening/practice/runs/${ID}`,
      ).kind,
    ).toBe("forbidden");
  });

  it("교사 — 영어듣기 메뉴에만 · 학생에게는 닫힘", () => {
    for (const [method, path] of TEACHER) {
      expect(
        englishRouteAllowed(["english-listening"], method, path),
        path,
      ).toBe(true);
      expect(englishRouteAllowed(["english-bank"], method, path), path).toBe(
        false,
      );
      expect(studentGateFor(false, method, path).kind, path).toBe("forbidden");
    }
    for (const [method, path] of [
      ["DELETE", `/api/english/listening/practice/homeworks/${ID}`],
      ["POST", `/api/english/listening/practice/homeworks/${ID}/check`],
      ["GET", "/api/english/listening/practice/admin"],
      // 미리 듣기는 읽기만 · 적지 않은 꼴은 닫힘
      ["POST", `/api/english/listening/practice/preview/sets/${ID}`],
      [
        "DELETE",
        `/api/english/listening/practice/preview/sets/${ID}/audio/${ID}`,
      ],
      ["GET", "/api/english/listening/practice/preview"],
      ["GET", `/api/english/listening/practice/preview/sets/${ID}/script`],
      [
        "GET",
        `/api/english/listening/practice/preview/sets/${ID}/audio/${ID}/x`,
      ],
    ])
      expect(
        englishRouteAllowed(["english-listening"], method, path),
        path,
      ).toBe(false);
  });
});

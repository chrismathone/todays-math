/**
 * 기출분석 화면의 고정 문구 — 이모지 · 느낌표 없음(D-08 · ea-polish 7번, 2026-12-07).
 *
 * 두 갈래를 전수로 본다.
 *  ① 화면이 글자 그대로 그리는 내용 표 — 킬러 패턴 · 학년 연결 · 자주 하는 실수 · 시간 배분(빠른 · 오래 · 절약 세 칸) ·
 *     학습 전략 상수. 이 표들의 그 밖의 칸(예: 시간 배분의 `difficulty` 별 · 단원별 격려 문장)은 어느 화면도 읽지 않아
 *     여기서 보지 않는다(보고서 ea-polish-20261207 의 «그리지 않는 칸»).
 *  ② 기출분석 화면 소스의 글자(문자열 · JSX 글) — 주석은 뺀다.
 * 예외: AI 가 쓴 본문 · V3 출력 글(`commentary/v3`) · 킬러맵과 난이도 보정 줄의 «✎»(U+270E — 이모지가 아닌 글 기호,
 * 원본 mathlab `KillerMap.tsx:73` · `AnalysisDetail.tsx:1435` 그대로) · 관리 표의 «✓»(U+2713 — 같은 글 기호).
 * 계승 기호 «n!» · «(n-1)!» 는 느낌표가 아니다 — 느낌표는 «한글 바로 뒤의 !» 로 가른다.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { COMMON_MISTAKES } from "@/lib/exam-analysis/data/curriculum/commonMistakes";
import { GRADE_CONNECTIONS } from "@/lib/exam-analysis/data/curriculum/gradeConnections";
import { KILLER_QUESTION_TYPES } from "@/lib/exam-analysis/data/curriculum/killerPatterns";
import { TIME_ALLOCATION_STRATEGIES } from "@/lib/exam-analysis/data/curriculum/timeAllocationStrategies";
import * as STRATEGY_CONSTANTS from "@/components/exam-analysis/study-strategy/constants";

/** 한글 뒤의 느낌표(계승 «n!» 는 라틴 글자 · 닫는 괄호 뒤라 안 걸린다) */
const BANG = /[가-힣]\s*!(?!=)/u;
/** 그림 글자 + 꾸밈 별(★ ☆ 는 그림 글자 속성이 없어 따로) — 화살표(→ ↑ ↓ ↗ ↘ · 기울기 방향)와 수학 기호는 아니다 */
const PICTO = /\p{Extended_Pictographic}|️|[★☆]/u;
const ALLOWED_SYMBOLS = new Set(["✎", "✓", "↕", "↔", "↗", "↘", "™", "©", "®"]);

function pictographs(text: string): string[] {
  return [...text].filter((ch) => PICTO.test(ch) && !ALLOWED_SYMBOLS.has(ch));
}

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object")
    Object.values(value).forEach((v) => strings(v, out));
  return out;
}

function bad(list: readonly string[]): string[] {
  return list.filter((s) => BANG.test(s) || pictographs(s).length > 0);
}

describe("기출분석 내용 표 — 화면이 그리는 칸에 이모지 · 느낌표 없음(D-08)", () => {
  it("킬러 패턴 전체", () => {
    expect(bad(strings(KILLER_QUESTION_TYPES))).toEqual([]);
  });
  it("학년 연결 전체(경고 줄 포함 — 별표 강조 «**» 도 글자 그대로 찍히므로 없다)", () => {
    const all = strings(GRADE_CONNECTIONS);
    expect(bad(all)).toEqual([]);
    expect(all.filter((s) => s.includes("**"))).toEqual([]);
  });
  it("자주 하는 실수 전체", () => {
    expect(bad(strings(COMMON_MISTAKES))).toEqual([]);
  });
  it("시간 배분 — 화면이 읽는 세 칸(빠른 · 오래 · 절약)", () => {
    const shown = TIME_ALLOCATION_STRATEGIES.flatMap((s) => [
      ...(s.quickTypes ?? []),
      ...(s.timeConsumingTypes ?? []),
      ...(s.timeSavingTips ?? []),
    ]);
    expect(shown.length).toBeGreaterThan(100);
    expect(bad(shown)).toEqual([]);
  });
  it("학습 전략 상수 전체", () => {
    expect(bad(strings(STRATEGY_CONSTANTS))).toEqual([]);
  });
});

const ROOTS = ["src/components/exam-analysis", "src/app/admin/exam-analysis"];
const SKIP_DIR = /[\\/]commentary[\\/]v3([\\/]|$)/;

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (!SKIP_DIR.test(path)) sourceFiles(path, out);
    } else if (/\.(ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}

/** 주석을 걷은 줄 — 블록 주석 · 줄 주석 · JSX 주석 */
function codeLines(src: string): { line: number; text: string }[] {
  const noBlock = src.replace(/\/\*[\s\S]*?\*\//g, (m) =>
    m.replace(/[^\n]/g, " "),
  );
  return noBlock.split("\n").map((text, i) => ({
    line: i + 1,
    // 줄 주석 — URL 의 «//» 는 따옴표 안이라 앞에 «:» 가 붙는다
    text: text.replace(/(^|[^:"'`])\/\/.*$/, "$1"),
  }));
}

describe("기출분석 화면 소스 — 고정 문구에 이모지 · 느낌표 없음(D-08 전수)", () => {
  const files = ROOTS.flatMap((r) => sourceFiles(r));
  it("살핀 파일이 있다", () => {
    expect(files.length).toBeGreaterThan(20);
  });
  it("한글 뒤 느낌표 · 그림 글자가 0", () => {
    const hits: string[] = [];
    for (const file of files) {
      for (const { line, text } of codeLines(readFileSync(file, "utf8"))) {
        if (BANG.test(text) || pictographs(text).length > 0)
          hits.push(`${file}:${line}: ${text.trim()}`);
      }
    }
    expect(hits).toEqual([]);
  });
});

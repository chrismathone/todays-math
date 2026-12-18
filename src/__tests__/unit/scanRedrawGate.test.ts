// @vitest-environment node
/**
 * 스캔 그림 다시 그리기의 **기계 문**(`scripts/qa/scan-redraw/gate.ts`) — 사람 눈 앞에서 거르는 것.
 *
 * 리드가 «통과»에서 찾은 흠(2026-12-17 · 지시서 §1)의 기계로 잴 수 있는 쪽:
 *   · 라벨 글자가 선 · 다른 라벨 · 그림 테두리에 닿는다(틈이 문턱 em 보다 좁다) — 15 · 03 · 05
 *   · 굵은 글씨(엔진 습관) — 04
 *   · 조판 안 된 기호가 글자로 찍힌다(`^` · `_` · `\` …)
 *   · 요청문의 글이 지면에 없다(strict 가 아닌 길에서 조용히 빠진 라벨)
 * 자기 치수선을 halo 로 지운 것은 닿음이 아니다(halo 폭이 곧 틈이다).
 *
 * «글로 옮김»(글 상자)은 본문에 넣은 결과를 **제품 렌더 경로**(`parseProblemContent` + `layoutQuotedBoxes`
 * → `MarkdownRenderer`)로 그려 본다 — 첫 묶음 검수(2026-12-17)에서 세 장이 지면에서 깨졌다:
 * 상자 제목 · 수 줄이 한 줄로 합쳐짐 · «<상자> 가족»의 «가»를 조사로 읽어 «<상자>» 가 글자로 · 닫는 «</보기>» 가 글자로.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProblemContent } from "@/components/math/ProblemContent";

import {
  boldLabels,
  gateTextConversion,
  labelClearances,
  missingRequestTexts,
  requestTexts,
  textBoxRenderFlags,
  untypesetMarks,
} from "../../../scripts/qa/scan-redraw/gate";
import {
  composeTextConversion,
  textBoxLines,
} from "../../../scripts/qa/scan-redraw/textConversion";

/** 조판된 라벨 하나 — 글리프 대신 사각형 한 개(글꼴 없이 화소를 정확히 안다). */
function glyph(
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  extra = "",
) {
  return (
    `<g data-label="${text}" data-anchor="start" data-x="${x}" data-y="${y + h}" data-base="${y + h}" ` +
    `data-fs="20" data-w="${w}" data-a="${h}" data-d="0" ${extra}>` +
    `<g fill="#111111" stroke="none"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></g></g>`
  );
}
const page = (body: string) =>
  `<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="100" fill="#ffffff"/>${body}</svg>`;

describe("라벨의 틈 — 화소로 잰다", () => {
  it("선에서 0.1em(2단위) 떨어진 라벨은 닿음 · 0.75em 은 아님", async () => {
    const near = page(
      `<line x1="10" y1="57" x2="190" y2="57" stroke="#111111" stroke-width="1"/>` +
        glyph("A", 50, 40, 10, 15),
    );
    const far = page(
      `<line x1="10" y1="70.5" x2="190" y2="70.5" stroke="#111111" stroke-width="1"/>` +
        glyph("A", 50, 40, 10, 15),
    );
    const [a] = await labelClearances(near);
    const [b] = await labelClearances(far);
    expect(a!.inkEm).toBeGreaterThan(0.05);
    expect(a!.inkEm).toBeLessThan(0.1);
    expect(b!.inkEm).toBeGreaterThan(0.7);
    expect(b!.inkEm).toBeLessThan(0.8);
  });

  it("같은 줄의 가로 틈은 따로 잰다 — 옆의 세로선 0.12em 은 줄 안 · 아래의 가로선 0.12em 은 줄 밖", async () => {
    const [side] = await labelClearances(
      page(
        `<line x1="62.9" y1="20" x2="62.9" y2="80" stroke="#111111" stroke-width="1.4"/>` +
          glyph("y", 50, 40, 10, 15),
      ),
    );
    const [below] = await labelClearances(
      page(
        `<line x1="10" y1="58.1" x2="190" y2="58.1" stroke="#111111" stroke-width="1.4"/>` +
          glyph("1", 50, 40, 10, 15),
      ),
    );
    expect(side!.rowEm).toBeGreaterThan(0.1);
    expect(side!.rowEm).toBeLessThan(0.13);
    expect(below!.inkEm).toBeGreaterThan(0.1);
    expect(below!.inkEm).toBeLessThan(0.13);
    expect(below!.rowEm).toBe(Infinity);
  });

  it("다른 라벨과의 틈도 잰다", async () => {
    const [a, b] = await labelClearances(
      page(glyph("40", 50, 40, 20, 15) + glyph("x", 71, 40, 10, 15)),
    );
    expect(a!.inkEm).toBeLessThan(0.06);
    expect(b!.inkEm).toBeLessThan(0.06);
  });

  it("그림 테두리까지의 틈", async () => {
    const [a] = await labelClearances(page(glyph("O", 1, 40, 10, 15)));
    expect(a!.edgeEm).toBeLessThan(0.06);
    const [b] = await labelClearances(page(glyph("O", 100, 42.5, 10, 15)));
    expect(b!.edgeEm).toBeGreaterThan(2);
  });

  it("모서리 이음 조각(corner-join)은 잉크로 세지 않는다 — 변 자체가 가까우면 그대로 닿음", async () => {
    // 글자 아래 1단위(0.05em)까지 오는 이음 조각 · 변은 0.75em 떨어져 있다
    const join =
      `<path d="M 45 56 50 56 60 56 65 56 65 60 45 60 Z" fill="#111111" stroke="none" data-figure-role="corner-join" />`;
    const farLine = `<line x1="10" y1="70.5" x2="190" y2="70.5" stroke="#111111" stroke-width="1"/>`;
    const [onlyJoin] = await labelClearances(
      page(farLine + glyph("A", 50, 40, 10, 15) + join),
    );
    expect(onlyJoin!.inkEm).toBeGreaterThan(0.7);
    expect(onlyJoin!.rowEm).toBe(Infinity);
    // 같은 조각이 표지 없이 그려지면(= 변의 잉크) 닿음
    const [unmarked] = await labelClearances(
      page(
        farLine +
          glyph("A", 50, 40, 10, 15) +
          join.replace(' data-figure-role="corner-join"', ""),
      ),
    );
    expect(unmarked!.inkEm).toBeLessThan(0.1);
    // 변 자체가 0.1em 안이면 이음이 있어도 닿음
    const [lineNear] = await labelClearances(
      page(
        `<line x1="10" y1="57" x2="190" y2="57" stroke="#111111" stroke-width="1"/>` +
          glyph("A", 50, 40, 10, 15) +
          join,
      ),
    );
    expect(lineNear!.inkEm).toBeLessThan(0.1);
  });

  it("옅은 칠(구역 바탕 #e6e6e6)은 잉크가 아니다", async () => {
    const [a] = await labelClearances(
      page(
        `<rect x="0" y="0" width="200" height="100" fill="#e6e6e6"/>` +
          glyph("A", 50, 40, 10, 15),
      ),
    );
    expect(a!.inkEm).toBeGreaterThan(2);
  });
});

describe("굵은 글씨 · 조판 안 된 기호", () => {
  it("MathJax 굵은 글리프(수학 굵은 숫자 · 굵은 라틴)와 font-weight 600 이상을 센다", () => {
    const svg =
      `<svg viewBox="0 0 10 10"><g data-label="19" data-fs="16"><g fill="#111111"><path data-c="1D7CF" d=""/></g></g>` +
      `<g data-label="$A$" data-fs="16"><g fill="#111111"><path data-c="1D434" d=""/></g></g>` +
      `<g data-label="$B$" data-fs="16"><g fill="#111111"><path data-c="1D400" d=""/></g></g>` +
      `<text x="1" y="1" font-size="12" font-weight="700" data-mj="합계">합계</text>` +
      `<text x="1" y="1" font-size="12" font-weight="400" data-mj="계급">계급</text></svg>`;
    expect(boldLabels(svg)).toEqual(["19", "$B$", "합계"]);
  });

  it("조판되지 않은 글자에 남은 TeX 기호", () => {
    const svg =
      `<svg viewBox="0 0 10 10"><text x="1" y="1" font-size="12" data-mj="70^이상~75^미만">70^이상~75^미만</text>` +
      `<text x="1" y="1" font-size="12" data-mj="합계">합계</text>` +
      `<text x="1" y="1" font-size="12" data-mj="\\frac{1}{2} 이상">x</text></svg>`;
    expect(untypesetMarks(svg)).toEqual([
      "70^이상~75^미만",
      "\\frac{1}{2} 이상",
    ]);
  });
});

describe("요청문의 글이 지면에 다 있나", () => {
  it("label · text · headers · rows 의 글을 $ · 빈칸을 걷고 견준다", () => {
    const request = {
      kind: "table",
      headers: ["체육 성적(점)", "학생 수(명)"],
      rows: [
        ["$75\\sim80$", "19"],
        ["합계", "70"],
      ],
      labels: [{ text: "$x$", at: [1, 2] }],
    };
    const svg =
      `<svg><text data-mj="체육 성적(점)">체육 성적(점)</text><text data-mj="학생 수(명)">x</text>` +
      `<g data-label="$75 \\sim 80$" data-fs="13"></g><g data-label="19" data-fs="13"></g>` +
      `<text data-mj="합계">합계</text><g data-label="$x$" data-fs="13"></g></svg>`;
    expect(missingRequestTexts(request, svg)).toEqual(["70"]);
  });
});

describe("글로 옮김 — 제품 렌더 경로로 그려 본다", () => {
  // 첫 묶음에서 깨진 세 꼴과 같은 모양(글은 지어 썼다)
  const DATA = {
    content:
      "다음은 학생들의 기록을 조사한 자료이다. 이 자료의 중앙값을 구하시오.\n[그림]",
    text: "<상자> 줄넘기 기록 (단위: 회)\n$13$　$10$　$1$　$4$　$7$",
  };
  const FAMILY = {
    content: "다음은 가구원 수를 조사한 것이다. 최빈값을 구하시오.\n[그림]",
    text: "<상자> 가족 구성원의 수 (단위: 명)\n$4$　$5$　$4$　$3$\n$4$　$3$　$4$　$4$",
  };
  const CLOSED = {
    content: "다음 보기 중에서 일차함수인 것을 모두 고르시오.\n[그림]",
    text: "<보기>\nㄱ. $y=1$　ㄴ. $y=x+1$\nㄷ. $y=x^2$　ㄹ. $y=2-x$\n</보기>",
  };
  /** 지난 변환이 낸 본문 — 글 상자를 [그림] 자리에 그대로 붙였다 */
  const previous = (c: { content: string; text: string }) =>
    c.content.replace("[그림]", c.text);
  const lines = (text: string) => {
    const box = textBoxLines(text);
    if (!box.ok) throw new Error(box.why);
    return box.lines;
  };

  it("지난 변환의 세 꼴이 걸린다 — 줄 합쳐짐 · <상자> 글자 · </보기> 글자", () => {
    const data = textBoxRenderFlags(previous(DATA), lines(DATA.text));
    expect(data.merged).toEqual([
      "줄넘기 기록 (단위: 회)",
      "$13$　$10$　$1$　$4$　$7$",
    ]);
    expect(data.literal).toEqual([]);
    const family = textBoxRenderFlags(previous(FAMILY), lines(FAMILY.text));
    expect(family.literal).toEqual(["<상자>"]);
    expect(family.merged.length).toBeGreaterThan(0);
    const closed = textBoxRenderFlags(previous(CLOSED), lines(CLOSED.text));
    expect(closed.literal).toEqual(["</보기>"]);
  });

  it("발문에 원래 있던 «<보기>에서»는 날 표기로 세지 않는다 — 상자에서 새로 샌 것만 센다", () => {
    const content =
      "다음 두 직선에 대한 설명으로 옳은 것을 <보기>에서 모두 고르시오.\n[그림]";
    const text = "<보기>\nㄱ. 두 직선은 만난다.\nㄴ. 두 직선은 평행하다.";
    expect(gateTextConversion(content, 1, [0], new Map([[0, text]]))).toEqual({
      flags: [],
      literal: [],
      merged: [],
    });
    // 상자에서 샌 날 표기는 발문에 같은 낱말이 있어도 여전히 걸린다
    const leaked = textBoxRenderFlags(
      content.replace("[그림]", "</보기>"),
      [],
      content,
    );
    expect(leaked.literal).toEqual(["</보기>"]);
  });

  it("고친 변환은 인용 상자로 넣어 세 꼴 모두 걸림이 없다", () => {
    for (const c of [DATA, FAMILY, CLOSED]) {
      const result = gateTextConversion(
        c.content,
        1,
        [0],
        new Map([[0, c.text]]),
      );
      expect(result).toEqual({ flags: [], literal: [], merged: [] });
    }
    const data = composeTextConversion(
      DATA.content,
      1,
      [0],
      new Map([[0, DATA.text]]),
    );
    expect(data.ok && data.content).toBe(
      "다음은 학생들의 기록을 조사한 자료이다. 이 자료의 중앙값을 구하시오.\n" +
        "> <상자>\n> 줄넘기 기록 (단위: 회)\n> $13$　$10$　$1$　$4$　$7$",
    );
    const closed = composeTextConversion(
      CLOSED.content,
      1,
      [0],
      new Map([[0, CLOSED.text]]),
    );
    expect(closed.ok && closed.content).not.toContain("</보기>");
  });

  it("학습지 지면(ProblemContent · staticLayout)에서도 상자 칸이 줄마다 서고 날 표기가 없다", () => {
    for (const c of [DATA, FAMILY, CLOSED]) {
      const converted = composeTextConversion(
        c.content,
        1,
        [0],
        new Map([[0, c.text]]),
      );
      if (!converted.ok) throw new Error(converted.why);
      const html = renderToStaticMarkup(
        createElement(ProblemContent, {
          content: converted.content,
          figureUrls: [],
          choiceFigureIndex: [],
          staticLayout: true,
        }),
      );
      const visible = html
        .replace(/<annotation\b[\s\S]*?<\/annotation>/g, "")
        .replace(/<[^>]*>/g, "¦")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
      expect(visible).not.toMatch(/<\/?\s*(보기|조건|상자)/);
      // 줄마다 제 칸 — 칸 사이에 태그 경계가 있다(한 문단으로 합쳐지면 «단위: 회) $13$» 처럼 한 덩어리)
      const cells = visible
        .split("¦")
        .map((t) => t.trim())
        .filter(Boolean);
      for (const line of lines(c.text).filter((l) => !/\$/.test(l)))
        expect(cells).toContain(line);
    }
  });

  // J10604-A71 f1 — 원본은 상자 없이 항목 네 줄(글은 같은 꼴로 지어 썼다)
  const LIST = {
    content:
      "다음 그림의 원 $\\mathrm{O}$에서 옳은 것에는 ◯표, 옳지 않은 것에는 ×표를 하시오.\n[그림]",
    text:
      "(1) $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BC}}$　(　　　)\n" +
      "(2) 두 호의 길이가 같다.　(　　　)\n" +
      "(3) 두 현의 길이가 같다.　(　　　)\n" +
      "(4) 부채꼴의 넓이가 같다.　(　　　)",
  };

  it("머리 없는 항목 줄 목록은 제목 · 테두리 없는 칸 묶음 <나란히> 로 넣어 줄마다 선다", () => {
    const box = textBoxLines(LIST.text);
    expect(box.ok && box.headless).toBe(true);
    const converted = composeTextConversion(
      LIST.content,
      1,
      [0],
      new Map([[0, LIST.text]]),
    );
    if (!converted.ok) throw new Error(converted.why);
    expect(converted.content).toBe(
      LIST.content.replace("[그림]", "") +
        "> <나란히>\n" +
        LIST.text
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n"),
    );
    expect(
      gateTextConversion(LIST.content, 1, [0], new Map([[0, LIST.text]])),
    ).toEqual({ flags: [], literal: [], merged: [] });
    const html = renderToStaticMarkup(
      createElement(ProblemContent, {
        content: converted.content,
        figureUrls: [],
        choiceFigureIndex: [],
        staticLayout: true,
      }),
    );
    const visible = html
      .replace(/<annotation\b[\s\S]*?<\/annotation>/g, "")
      .replace(/<[^>]*>/g, "¦")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
    expect(visible).not.toMatch(/<\/?\s*(보기|조건|상자|나란히)/);
    const cells = visible
      .split("¦")
      .map((t) => t.trim())
      .filter(Boolean);
    for (const line of LIST.text.split("\n").slice(1)) expect(cells).toContain(line);
  });

  it("머리 없는 목록은 줄마다 항목 표지가 있고 둘 이상일 때만 — 상자 표기가 섞이면 받지 않는다", () => {
    for (const text of [
      "(1) 한 줄뿐",
      "(1) 첫 줄\n표지 없는 둘째 줄",
      "(1) 첫 줄\n(2) <보기> 가 섞인 줄",
    ])
      expect(textBoxLines(text).ok).toBe(false);
    for (const text of ["① 가\n② 나", "ㄱ. 가\nㄴ. 나", "1. 가\n2. 나"])
      expect(textBoxLines(text).ok).toBe(true);
  });

  it("머리가 없거나 상자 안에 상자 표기가 있으면 본문에 넣지 않는다 — 기계 문이 그 까닭으로 건다", () => {
    for (const text of [
      "줄넘기 기록\n$1$　$2$",
      "<보기>\nㄱ. <조건> 안의 글",
      "<보기>",
    ]) {
      expect(
        composeTextConversion(DATA.content, 1, [0], new Map([[0, text]])).ok,
      ).toBe(false);
      expect(
        gateTextConversion(DATA.content, 1, [0], new Map([[0, text]])).flags[0],
      ).toMatch(/^글로 옮김을 본문에 못 넣는다/);
    }
  });
});

describe("requestTexts — 입체 measures 의 label 은 값 자리", () => {
  it("label 이 on/leader 이고 text 가 있으면 label 은 지면 글로 세지 않는다", () => {
    const req = {
      solid: {
        measures: [
          { from: "apex", to: "rim@180", text: "$17\\,\\mathrm{cm}$", label: "leader" },
          { from: "O", to: "rim@0", text: "$8\\,\\mathrm{cm}$", label: "on" },
        ],
      },
    };
    const got = requestTexts(req);
    expect(got).not.toContain("leader");
    expect(got).not.toContain("on");
    expect(got.length).toBe(2);
  });

  it("text 가 없는 곳의 label 은 그대로 글이다", () => {
    expect(requestTexts({ points: { A: { label: "on" } } })).toContain("on");
  });
});

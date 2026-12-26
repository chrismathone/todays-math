/**
 * 영어 «문제 이어 싣기» — 측정용 틀에서 문항 한 개의 자를 자리를 읽는 부분(`flowMeasure.ts`).
 * jsdom 은 글줄 상자를 못 재므로 상자 좌표는 `data-top` · `data-h`(요소) · `data-lines`(글줄 상자 «top-bottom,…»)로 대신 건넨다.
 * 시험하는 것은 «무엇을 쪼개지 않는 조각으로 보고, 무엇을 글줄로 가르는가»다. 실제 좌표는 리드가 브라우저에서 잰다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  measureAnswerFlow,
  measureFlowInfo,
} from "@/components/unified/print/flowMeasure";

const ITEM_TOP = 1000; // 문항 맨 위의 화면 좌표 — 상대 좌표로 바꾸는지 보려고 0 이 아니다

function mount(html: string) {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  return host.firstElementChild as HTMLElement;
}

beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const top = Number((this as HTMLElement).dataset.top ?? 0) + ITEM_TOP;
      const height = Number((this as HTMLElement).dataset.h ?? 0);
      return {
        top,
        bottom: top + height,
        height,
        left: 0,
        right: 300,
        width: 300,
        x: 0,
        y: top,
        toJSON() {},
      } as DOMRect;
    },
  );
  vi.spyOn(document, "createRange").mockImplementation(() => {
    let target: HTMLElement | undefined;
    return {
      selectNodeContents(node: Node) {
        target = node as HTMLElement;
      },
      getClientRects() {
        return (target?.dataset.lines ?? "")
          .split(",")
          .filter(Boolean)
          .map((span) => {
            const [top, bottom] = span.split("-").map(Number);
            return { top: top + ITEM_TOP, bottom: bottom + ITEM_TOP };
          });
      },
    } as unknown as Range;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

/** 같이 쓰는 머리 + 번호 + 발문 + 주어진 글 상자 + 그림 + 지문 두 문단 + 각주 + 보기 다섯 — 실제 렌더 구조와 같은 data-* 표지 */
const ITEM = `
<div data-measure-idx="0" data-top="0" data-h="640">
  <section data-english-extract-head data-top="0" data-h="110">
    <p data-english-extract-instruction data-top="0" data-h="20"></p>
    <div data-english-extract-passage>
      <p data-lines="26-42,46-62,66-82" data-top="26" data-h="60"></p>
    </div>
    <ul data-english-extract-notes><li data-top="90" data-h="16"></li></ul>
  </section>
  <div data-problem-header data-top="120" data-h="20"></div>
  <article data-english-extract-question>
    <p data-english-extract-prompt data-top="144" data-h="40"></p>
    <div data-english-extract-given data-top="190" data-h="40" style="font-size:10px;line-height:20px">
      <div data-english-extract-passage><p data-lines="196-212,216-232"></p></div>
    </div>
    <div data-english-extract-figures data-top="236" data-h="120"></div>
    <div data-english-extract-passage>
      <p data-lines="362-378,382-398,402-418" data-top="362" data-h="60"></p>
      <p data-lines="430-446,450-466" data-top="430" data-h="40"></p>
    </div>
    <ul data-english-extract-notes><li data-top="474" data-h="16"></li></ul>
    <ol data-english-extract-options="lines">
      <li data-top="500" data-h="20" style="font-size:10px;line-height:20px"></li>
      <li data-top="524" data-h="40" style="font-size:10px;line-height:20px"></li>
      <li data-top="568" data-h="20" style="font-size:10px;line-height:20px"></li>
      <li data-top="592" data-h="20" style="font-size:10px;line-height:20px"></li>
      <li data-top="616" data-h="20" style="font-size:10px;line-height:20px"></li>
    </ol>
  </article>
</div>`;

describe("measureFlowInfo", () => {
  it("본문 글줄 수 — 머리 지문 3 + 각주 1 + 주어진 글 2 + 지문 5 + 각주 1 + 보기 (1+2+1+1+1)", () => {
    const info = measureFlowInfo(mount(ITEM))!;
    expect(info.lines).toBe(3 + 1 + 2 + 5 + 1 + 6);
  });

  it("글줄 사이는 자를 자리가 되고, 문항 맨 위 기준 좌표로 돌려준다", () => {
    const info = measureFlowInfo(mount(ITEM))!;
    // 머리 지문 줄 사이(42|46 → 44, 62|66 → 64)
    expect(info.cuts.map((c) => c.y)).toContain(44);
    expect(info.cuts.map((c) => c.y)).toContain(64);
    // 지문 문단 안(378|382 → 380)과 문단 사이(418|430 → 424)
    expect(info.cuts.map((c) => c.y)).toContain(380);
    expect(info.cuts.map((c) => c.y)).toContain(424);
  });

  it("주어진 글 상자 · 그림 · 발문 · 번호 머리 · 보기 한 개의 안쪽은 자르지 않는다", () => {
    const info = measureFlowInfo(mount(ITEM))!;
    const atomic: [number, number][] = [
      [0, 20], // 머리의 발문 줄
      [120, 140], // 번호 머리
      [144, 184], // 발문
      [190, 230], // 주어진 글 상자(안의 두 글줄 사이도 자르지 않는다)
      [236, 356], // 그림
      [524, 564], // 두 줄짜리 보기
    ];
    for (const cut of info.cuts)
      for (const [top, bottom] of atomic)
        expect(cut.y > top && cut.y < bottom).toBe(false);
  });

  it("안내문 상자는 줄 사이에서만 자르고, 위아래 테두리는 첫 줄 · 끝 줄에 붙어 다닌다", () => {
    const info = measureFlowInfo(
      mount(`
<div data-measure-idx="0" data-top="0" data-h="200">
  <p data-english-extract-prompt data-top="0" data-h="20"></p>
  <div data-english-extract-passage>
    <div data-english-notice data-top="30" data-h="100">
      <p data-lines="40-56"></p>
      <p data-lines="60-76,80-96"></p>
      <p data-lines="100-116"></p>
    </div>
    <p data-lines="140-156"></p>
  </div>
  <ol data-english-extract-options="lines"><li data-top="170" data-h="20"></li></ol>
</div>`),
    )!;
    const cuts = info.cuts.map((cut) => cut.y);
    // 상자 안은 줄 사이 셋 — 끝 줄 밑(116)과 아래 테두리(130) 사이에는 선이 없다
    expect(cuts.filter((y) => y > 30 && y < 130)).toEqual([58, 78, 98]);
    expect(cuts).toContain(25);
    expect(cuts).toContain(135);
    expect(info.lines).toBe(4 + 1 + 1);
  });

  it("보기 사이는 자를 수 있다 — 두 줄짜리 보기 ② 도 한 개로 센다", () => {
    const info = measureFlowInfo(mount(ITEM))!;
    const optionCuts = info.cuts.filter((c) => c.y > 490);
    // 각주|보기① · 보기①|② · ②|③ · ③|④ · ④|⑤
    expect(optionCuts).toHaveLength(5);
    expect(info.lines - optionCuts.at(-1)!.lines).toBe(1); // 마지막 보기만 남는 자리
    expect(info.lines - optionCuts.at(-2)!.lines).toBe(2);
  });

  it("번호 머리 · 발문 · 그림 · 머리 발문 줄 위에서는 본문 글줄이 0 이다(그 앞에서 자르지 않게)", () => {
    const info = measureFlowInfo(mount(ITEM))!;
    const header = info.cuts.find((c) => c.y > 140 && c.y < 144)!;
    expect(header.lines).toBe(3 + 1); // 머리 지문 + 머리 각주만
    const afterFigure = info.cuts.find((c) => c.y > 356 && c.y < 362)!;
    expect(afterFigure.lines).toBe(3 + 1 + 2); // + 주어진 글(2) · 그림 0
  });

  it("글 조각이 하나도 없으면 undefined — 통째로 싣는다", () => {
    const empty = mount(
      '<div data-measure-idx="0" data-top="0" data-h="50"><span></span></div>',
    );
    expect(measureFlowInfo(empty)).toBeUndefined();
  });
});

/** 정답지의 영어 해설 한 개 — 공통 지문 머리 · 번호 줄 · [해석] 세 줄 · [해설] 두 줄 · [오답 풀이] 이름 줄 + 두 보기 · [어휘] 한 줄 */
const SOLUTION = `
<section data-answer-solution="1" data-top="0" data-h="260">
  <div data-english-extract-answer-head>
    <div data-english-extract-answer-title data-top="0" data-h="20"></div>
    <div data-english-extract-answer-translation data-lines="22-38,42-58"></div>
  </div>
  <div data-solution-number data-top="64" data-h="20"></div>
  <div data-english-extract-answer>
    <div data-english-extract-answer-translation data-lines="86-102,106-122,126-142"></div>
    <div data-english-extract-answer-explanation data-lines="146-162,166-182"></div>
    <div data-english-extract-answer-distractors>
      <strong data-top="186" data-h="16"></strong>
      <div data-lines="206-222"></div>
      <div data-lines="226-242"></div>
    </div>
    <div data-english-extract-answer-vocabulary data-lines="246-260"></div>
  </div>
</section>`;

describe("measureAnswerFlow — 정답지의 영어 해설", () => {
  it("글줄마다 자를 수 있고 번호 줄 · 이름 줄은 다음 글줄과 붙어 다닌다", () => {
    const info = measureAnswerFlow(mount(SOLUTION))!;
    expect(info.lines).toBe(2 + 3 + 2 + 2 + 1);
    expect(info.cuts.map(({ y, lines }) => [y, lines])).toEqual([
      // 머리 이름(0~20) 뒤에는 자리가 없다
      [40, 1],
      [61, 2],
      // 번호 줄(64~84) 뒤에는 자리가 없다
      [104, 3],
      [124, 4],
      [144, 5],
      [164, 6],
      [184, 7],
      // [오답 풀이] 이름 줄(186~202) 뒤에는 자리가 없다
      [224, 8],
      [244, 9],
    ]);
  });
  it("해설이 없는 문항은 번호 줄뿐이라 자를 자리가 없다", () => {
    const bare = mount(
      '<section data-top="0" data-h="20"><div data-solution-number data-top="0" data-h="20"></div></section>',
    );
    expect(measureAnswerFlow(bare)).toBeUndefined();
  });
});

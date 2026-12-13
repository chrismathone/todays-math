/**
 * 실물 출력 검수의 **판정 표**(`triage.ts`)와 **원장님 확인표**를 지키는 시험.
 *
 * 원장님 지시(2026-12-08): «프린트해서 한번에 알아보게.» 확인표는 «종이로만 볼 것»을 여섯
 * 줄로 줄인 한 장이다. 판정 칸이 없는 새 항목이 조용히 «내부» 나 «통과» 로 사라지면 그 항목은
 * 영영 안 본다 — 그래서 **빠진 칸이 빨갛게** 하고, 확인표의 줄과 판정이 어긋나는 것도 막는다.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ITEMS, type PrintCheckItem } from "@/app/dev/print-check/items";
import { PAPER_SHEET } from "@/app/dev/print-check/paperSheet";
import { PrintCheckList } from "@/app/dev/print-check/PrintCheckList";
import {
  SHEET_LABEL,
  SHEET_ORDER,
  TRIAGE,
  heldIds,
  idsOnLine,
  partitionItems,
} from "@/app/dev/print-check/triage";

const itemIds = new Set(ITEMS.map((i) => i.id));
const notPassed = ITEMS.filter((i) => i.status !== "통과");

describe("판정 표 — 데이터", () => {
  it("통과가 아닌 모든 항목에 판정 칸이 있다 (새 항목이 판정 없이 들어오면 빨갛다)", () => {
    const missing = notPassed.filter((i) => !TRIAGE[i.id]).map((i) => i.id);
    expect(
      missing,
      "triage.ts 에 칸을 더한다 — 확인표(실물)인지 내부인지 정해야 한다",
    ).toEqual([]);
  });

  it("판정 표의 id 는 모두 items 에 있고, 이미 통과한 항목은 남아 있지 않다", () => {
    const stray = Object.keys(TRIAGE).filter((id) => !itemIds.has(id));
    expect(stray, "items 에 없는 id — 항목을 지웠으면 표에서도 지운다").toEqual(
      [],
    );
    const passed = Object.keys(TRIAGE).filter(
      (id) => ITEMS.find((i) => i.id === id)?.status === "통과",
    );
    expect(passed, "통과한 항목은 표에서 내린다").toEqual([]);
  });

  it("낡음으로 지운 셋은 항목에도 표에도 없다", () => {
    for (const id of [
      "print-info-color-20261019",
      "exam-report-styles",
      "exam-report-hifi",
    ]) {
      expect(itemIds.has(id), id).toBe(false);
      expect(TRIAGE[id], id).toBeUndefined();
    }
  });

  it("지운 항목의 조건은 대체 항목이 «승계» 로 이어받았다", () => {
    for (const id of ["print-c2-pyeongga-20261019", "template-a-t2-20261020"])
      expect(TRIAGE[id]?.how, id).toContain(
        "승계(옛 print-info-color-20261019)",
      );
    for (const id of [
      "exam-report-four-styles-H1-20261019",
      "exam-report-four-styles-grid-20261019",
    ])
      expect(TRIAGE[id]?.how, id).toContain("승계(옛 exam-report-styles)");
    expect(TRIAGE["exam-report-four-styles-H1-20261019"]?.how).toContain(
      "승계(옛 exam-report-hifi)",
    );
    expect(TRIAGE["exam-report-confirmed-print"]?.how).toContain(
      "승계(옛 exam-report-hifi)",
    );
  });

  it("모든 칸에 한 줄 · 준비 · 방법이 있고 한 줄은 60자 안이다", () => {
    for (const [id, e] of Object.entries(TRIAGE)) {
      expect(e.line.trim(), `${id} line`).not.toBe("");
      expect(e.line.length, `${id} line 길이`).toBeLessThanOrEqual(60);
      expect(e.prep.trim(), `${id} prep`).not.toBe("");
      expect(e.how.trim(), `${id} how`).not.toBe("");
      expect(SHEET_ORDER, `${id} 의 sheet`).toContain(e.sheet);
    }
    expect(Object.keys(SHEET_LABEL).sort()).toEqual([...SHEET_ORDER].sort());
  });

  it("실물 판정은 확인표 줄에 묶이거나 확인표 밖인 까닭이 있다", () => {
    for (const [id, e] of Object.entries(TRIAGE)) {
      if (e.verdict !== "실물") continue;
      expect(
        Boolean(e.paper?.length) || Boolean(e.hold),
        `${id}: 실물인데 줄도 까닭도 없다`,
      ).toBe(true);
    }
  });

  it("확인표 줄에 묶인 항목은 실물이거나 내부로 끝낸 뒤 종이에 남는 한 줄이 있다", () => {
    for (const [id, e] of Object.entries(TRIAGE)) {
      if (!e.paper?.length) continue;
      expect(
        e.verdict === "실물" || Boolean(e.remainder),
        `${id}: 줄에 묶였는데 실물도 아니고 남는 한 줄도 없다`,
      ).toBe(true);
    }
  });

  it("덤(선택)은 내부 항목에만 붙고 줄 번호는 1~6 이다", () => {
    const ok = new Set<number>([1, 2, 3, 4, 5, 6]);
    for (const [id, e] of Object.entries(TRIAGE)) {
      for (const n of [...(e.paper ?? []), ...(e.paperExtra ?? [])])
        expect(ok.has(n), `${id}: 줄 ${n}`).toBe(true);
      if (e.paperExtra?.length) {
        expect(e.verdict, `${id}: 덤은 내부 항목만`).toBe("내부");
        expect(e.paper, `${id}: 덤과 필수를 같이 두지 않는다`).toBeUndefined();
      }
    }
  });

  it("확인표 여섯 줄에는 각각 묶인 항목이 하나 이상이다", () => {
    expect(PAPER_SHEET.map((l) => l.no)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const line of PAPER_SHEET)
      expect(idsOnLine(line.no).length, `줄 ${line.no}`).toBeGreaterThan(0);
  });

  it("학생별 개념 백지의 배정지와 여분을 사진 검수 줄에서 확인한다", () => {
    const id = "concept-blank-assigned-print";
    expect(idsOnLine(4)).toContain(id);
    expect(TRIAGE[id]?.verdict).toBe("실물");
    const line = PAPER_SHEET.find((line) => line.no === 4);
    expect(line?.sources.some((s) => /배정지.*여분.*채점표/.test(s.what))).toBe(
      true,
    );
    expect(line?.check).toContain("배정 학생");
  });

  it("확인표 밖 실물은 까닭이 적혀 있다", () => {
    for (const id of heldIds())
      expect(TRIAGE[id]?.hold?.trim(), id).toBeTruthy();
  });

  it("분류는 항목을 하나도 빠뜨리거나 겹치지 않는다", () => {
    const p = partitionItems(ITEMS);
    const all = [
      ...p.onSheet,
      ...p.internal,
      ...p.stale,
      ...p.undecided,
      ...p.passed,
    ].map((i) => i.id);
    expect(all.length).toBe(ITEMS.length);
    expect(new Set(all).size).toBe(ITEMS.length);
    expect(p.undecided).toEqual([]);
  });
});

describe("원장님 확인표 — 화면", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("여섯 줄이 보이고 줄마다 뽑을 지면 · 확인 문구 · 통과/이상 칸 · 묶인 id 가 있다", () => {
    render(<PrintCheckList items={ITEMS} />);
    const sheet = document.getElementById("paper-sheet")!;
    expect(sheet).toBeTruthy();

    for (const line of PAPER_SHEET) {
      expect(
        within(sheet).getByRole("heading", { name: line.name }),
      ).toBeInTheDocument();
      expect(within(sheet).getByText(line.check)).toBeInTheDocument();
      for (const s of line.sources) expect(sheet.textContent).toContain(s.what);

      const marks = within(sheet)
        .getAllByRole("checkbox")
        .filter((m) => m.getAttribute("aria-label")?.includes(line.name));
      expect(marks.map((m) => m.getAttribute("aria-label")?.slice(-2))).toEqual(
        ["통과", "이상"],
      );

      for (const id of idsOnLine(line.no))
        expect(sheet.textContent, `줄 ${line.no} 의 ${id}`).toContain(id);
    }
    // 줄은 정확히 여섯이다 — 체크 칸은 줄마다 둘.
    expect(within(sheet).getAllByRole("checkbox")).toHaveLength(12);
  });

  it("«확인표 인쇄» 단추가 하나 있고 누르면 브라우저 인쇄를 부른다", async () => {
    const user = userEvent.setup();
    const print = vi.fn();
    vi.stubGlobal("print", print);
    render(<PrintCheckList items={ITEMS} />);

    const buttons = screen.getAllByRole("button", { name: "확인표 인쇄" });
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]!);
    expect(print).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it("인쇄에서는 확인표만 남는다 — 나머지 덩어리는 전부 print:hidden 이다", () => {
    const { container } = render(<PrintCheckList items={ITEMS} />);
    const blocks = Array.from(container.children);
    expect(blocks.length).toBeGreaterThanOrEqual(3);
    for (const el of blocks) {
      const kind = el.getAttribute("data-print");
      expect(kind, "모든 덩어리가 인쇄 표지를 단다").toBeTruthy();
      if (kind === "sheet") {
        expect(el.className).not.toContain("print:hidden");
      } else {
        expect(el.className).toContain("print:hidden");
      }
    }
    expect(
      container.querySelectorAll('[data-print="sheet"]'),
      "확인표는 하나",
    ).toHaveLength(1);
  });

  it("종이 체크 칸은 빈 네모다 — 인쇄에서만 보이는 빈 칸이 줄마다 둘 있다", () => {
    render(<PrintCheckList items={ITEMS} />);
    const sheet = document.getElementById("paper-sheet")!;
    const boxes = sheet.querySelectorAll(
      "span[aria-hidden].print\\:inline-block",
    );
    // 줄마다 통과 · 이상 둘 + 머리의 배경 그래픽 켬 · 끔 둘.
    expect(boxes.length).toBe(PAPER_SHEET.length * 2 + 2);
  });

  it("통과와 이상은 한 줄에 같이 서지 않는다", async () => {
    const user = userEvent.setup();
    render(<PrintCheckList items={ITEMS} />);
    const pass = screen.getByRole("checkbox", { name: /선과 모눈 통과/ });
    const fail = screen.getByRole("checkbox", { name: /선과 모눈 이상/ });

    await user.click(pass);
    expect((pass as HTMLInputElement).checked).toBe(true);
    await user.click(fail);
    expect((fail as HTMLInputElement).checked).toBe(true);
    expect((pass as HTMLInputElement).checked).toBe(false);
  });

  it("판정 칸이 없는 새 항목은 숨지 않고 빨간 칸에 뜬다", () => {
    const fake: PrintCheckItem = {
      id: "fake-new-item-without-triage",
      title: "판정 없이 들어온 시험용 항목",
      changed: "시험용",
      look: "시험용",
      lookFromSource: true,
      evidence: ["src/app/dev/print-check/items.ts"],
      status: "대기",
      changedOn: "2026-12-08",
    };
    render(<PrintCheckList items={[...ITEMS, fake]} />);
    expect(
      screen.getByRole("heading", { name: /판정 없는 항목 1건/ }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", {
        name: fake.title,
        hidden: true,
      }),
    ).toHaveLength(1);
  });
});

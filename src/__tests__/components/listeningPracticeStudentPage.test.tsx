/**
 * 운영 학생 화면(`/learn/english-listening/practice`)은 수정안 · 배정된 숙제만의 화면을 띄운다(원장님 2026-12-22
 * «수정안으로 바꾸기» · «배정된 숙제가 없으면 아무것도 할 수 없도록»).
 * 시연 표(«수정안» 머리표)는 달지 않는다 · 원천은 학생 API(운영 원천)다.
 */
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const seen: Record<string, unknown>[] = [];
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock(
  "@/components/learn/english-listening/practice/ListeningPracticeApp",
  () => ({
    ListeningPracticeApp: (props: Record<string, unknown>) => {
      seen.push(props);
      return null;
    },
  }),
);

import { ListeningPracticePage } from "@/components/learn/english-listening/practice/ListeningPracticePage";

describe("운영 학생 화면", () => {
  it("수정안 · 배정된 숙제만으로 띄운다 · 시연 표 없음 · 학생 번호 · 바로 열 숙제를 넘긴다", () => {
    const open = { homeworkId: "hw-1", date: "2026-12-22" };
    render(<ListeningPracticePage owner="student-1" openHomework={open} />);
    const props = seen.at(-1)!;
    expect(props.revised).toBe(true);
    expect(props.homeworkOnly).toBe(true);
    expect(props.openHomework).toEqual(open);
    expect(props.revisedLabel).toBeUndefined();
    expect(props.owner).toBe("student-1");
    expect(typeof (props.source as { startRun?: unknown }).startRun).toBe(
      "function",
    );
    // 나가기 · 끝은 영어듣기 첫 화면으로(원장님 2026-12-23 «나가기 누르니까 다시 이 화면으로»)
    (props.onHome as () => void)();
    expect(push).toHaveBeenCalledWith("/learn/english-listening");
  });
});

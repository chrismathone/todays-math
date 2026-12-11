/**
 * 실전 음원 주소의 번호는 **걸음 번호**다(세트 저장소 store.md §13 · 학생 화면 검토 M16) — 한 담화 두 물음(고2 · 고3 19 · 20 의 꼴)은
 * 한 걸음이라, 그 짝 뒤로는 걸음 번호와 문항 번호 · 문항 차례가 갈린다. 앞쪽에 짝이 있는 지어낸 세트(시연 `?fake=1`)로
 * 실제 실전 셈(`examSteps` · `projectExam` — 메모리 원천)을 돌려, 화면의 원천(`createHttpPracticeSource().examClip`)이 짓는
 * 주소를 본다. 지어낸 세트의 글은 모두 지어낸 것이다.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createHttpPracticeSource } from "@/components/learn/english-listening/practice/httpPracticeSource";
import { PRACTICE_MEDIA_BASE } from "@/components/learn/english-listening/practice/practiceMedia";
import { fakePracticeDevLibrary } from "@/lib/english/listening/practiceDevLibrary.server";
import { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";

describe("실전 음원 주소 — 걸음 번호(짝이 앞에 있는 세트)", () => {
  it("지어낸 세트의 2 · 3번은 한 담화 — 실전에서 한 걸음", () => {
    const set = fakePracticeDevLibrary().sets[0]!;
    const [first, second, third] = set.items;
    expect(second!.audio).toEqual(third!.audio);
    expect(first!.audio).not.toEqual(second!.audio);
  });

  it("짝 뒤의 문항(4번)은 걸음 2 — 주소는 /items/2/audio(문항 차례 3 · 번호 4 가 아니다)", async () => {
    const set = fakePracticeDevLibrary().sets[0]!;
    let at = Date.parse("2026-12-11T01:00:00.000Z");
    const local = createLocalPracticeSource({
      sets: [set],
      grade: "middle2",
      homework: null,
      setAudioUrl: () => "",
      imageUrl: () => "",
      now: () => new Date(at),
    });
    const http = createHttpPracticeSource();
    let exam = await local.startExam(set.setId);
    const urls: string[] = [];
    const numbers: number[][] = [];
    while (!exam.finished) {
      urls.push(http.examClip(exam)!.url);
      numbers.push(exam.step!.items.map((q) => q.number));
      exam = await local.examEvent(exam.examId, exam.revision, {
        type: "played",
        index: exam.current,
      });
      for (const q of exam.step!.items)
        exam = await local.examEvent(exam.examId, exam.revision, {
          type: "answer",
          index: exam.current,
          itemId: q.itemId,
          choice: 1,
        });
      at += 1000;
      exam = await local.examEvent(exam.examId, exam.revision, {
        type: "next",
        index: exam.current,
      });
    }
    expect(numbers).toEqual([[1], [2, 3], [4], [5]]);
    expect(urls).toEqual(
      [0, 1, 2, 3].map(
        (step) =>
          `${PRACTICE_MEDIA_BASE}/exams/${exam.examId}/items/${step}/audio`,
      ),
    );
  });
});

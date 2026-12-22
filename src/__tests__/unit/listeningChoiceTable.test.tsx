/** 표에서 한 줄을 고르는 문항 — 학생 · 선생님 화면이 글줄이 아니라 표로 보인다 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ItemScript } from "@/components/english/listening/practice-teacher/ItemScript";
import { ItemExplain } from "@/components/learn/english-listening/practice/PracticeBlocks";
import type { PracticeRunView } from "@/components/learn/english-listening/practice/types";
import {
  Choices,
  stemText,
} from "@/components/learn/english-listening/practice/parts";
import { choiceTable } from "@/components/learn/english-listening/practice/choiceTable";

const text = (...of: string[]) =>
  of.map((value) => ({ kind: "text" as const, text: value }));
const stemKo =
  "다음 표를 보면서 대화를 듣고, 남자가 가입할 동아리를 고르시오. (표: 동아리 · 요일 · 장소)";
const choices = text(
  "Chess · Monday · Library",
  "Drama · Tuesday · Music Room",
  "Soccer · Friday · Sports Field",
);

describe("표 문항", () => {
  it("칸 이름은 발문 끝에서, 줄은 보기에서 온다", () => {
    expect(choiceTable(stemKo, choices)).toEqual({
      stem: "다음 표를 보면서 대화를 듣고, 남자가 가입할 동아리를 고르시오.",
      head: ["동아리", "요일", "장소"],
      rows: [
        ["Chess", "Monday", "Library"],
        ["Drama", "Tuesday", "Music Room"],
        ["Soccer", "Friday", "Sports Field"],
      ],
    });
  });

  it("칸 수가 하나라도 다르거나 칸 이름이 없으면 글 그대로 둔다", () => {
    const uneven = text("Chess · Monday", "Drama · Tuesday · Music Room");
    expect(choiceTable(stemKo, uneven)).toBeNull();
    expect(stemText({ stemKo, choices: uneven })).toBe(stemKo);
    expect(choiceTable("남자가 가입할 동아리를 고르시오.", choices)).toBeNull();
    expect(
      choiceTable(stemKo, [
        { kind: "image", image: { key: "a.png", width: 1, height: 1 } },
      ]),
    ).toBeNull();
  });

  it("학생 — 줄을 누르면 그 번호를 고르고, 이름에 칸 이름이 붙는다", async () => {
    const onChange = vi.fn();
    render(
      <Choices
        name="q"
        stemKo={stemKo}
        choices={choices}
        value={null}
        onChange={onChange}
        imageUrl={() => ""}
      />,
    );
    await userEvent.click(screen.getByText("Music Room"));
    expect(onChange).toHaveBeenCalledWith(2);
    expect(
      screen.getByRole("radio", {
        name: "② 동아리 Drama, 요일 Tuesday, 장소 Music Room",
      }),
    ).toBeInTheDocument();
  });

  it("정답 · 해설 — 발문에 칸 이름 줄이 없고, 한 줄의 값마다 칸 이름이 붙는다", () => {
    const run = {
      answers: [1],
      question: { number: 1, stemKo, choices },
      steps: { explain: { correctAnswer: 2, script: [] } },
    } as unknown as PracticeRunView;
    render(<ItemExplain run={run} imageUrl={() => ""} />);
    expect(screen.queryByText(/\(표:/)).toBeNull();
    expect(
      screen.getByText("동아리 Drama · 요일 Tuesday · 장소 Music Room"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("동아리 Chess · 요일 Monday · 장소 Library"),
    ).toBeInTheDocument();
  });

  it("선생님 — 표의 정답 줄에 «정답»이 선다", () => {
    render(
      <ItemScript
        item={{ number: 1, stemKo, choices, answer: 3, sentences: [] }}
        imageUrl={() => ""}
      />,
    );
    const table = screen.getByRole("table");
    expect(
      within(table).getByRole("columnheader", { name: "요일" }),
    ).toBeInTheDocument();
    expect(screen.getByText("정답").closest("tr")).toHaveTextContent("Soccer");
  });
});

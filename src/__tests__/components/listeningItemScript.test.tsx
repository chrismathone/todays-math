/** 교사 «대본 보기» — 보기 그림이 보이고, 말하는 사람은 바뀔 때만 적는다(원장님 2026-12-22) */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ItemScript } from "@/components/english/listening/practice-teacher/ItemScript";

const line = (index: number, speaker: string, en: string) => ({
  index,
  speaker,
  en,
  ko: `${en} 해석`,
  startMs: index * 1000,
  endMs: index * 1000 + 900,
});
const image = (n: number) => ({
  kind: "image" as const,
  image: { key: `q01-c${n}.png`, width: 100, height: 80, alt: `보기 ${n}` },
});
const show = (over: Partial<Parameters<typeof ItemScript>[0]["item"]>) =>
  render(
    <ItemScript
      item={{
        number: 1,
        stemKo: "알맞은 것을 고르시오.",
        choices: [1, 2, 3, 4, 5].map(image),
        answer: 4,
        sentences: [],
        ...over,
      }}
      imageUrl={(key) => `/그림/${key}`}
    />,
  );

describe("듣기 문항과 대본", () => {
  it("보기 그림을 그대로 보이고 정답 하나에만 표시한다", () => {
    show({ stemImage: { key: "q01-stem.png", width: 300, height: 200 } });
    const choices = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(
      choices.map((choice) =>
        within(choice).getByRole("img").getAttribute("src"),
      ),
    ).toEqual([1, 2, 3, 4, 5].map((n) => `/그림/q01-c${n}.png`));
    expect(screen.getByAltText("1번 그림")).toHaveAttribute(
      "src",
      "/그림/q01-stem.png",
    );
    expect(choices.map((c) => c.textContent!.includes("정답"))).toEqual([
      false,
      false,
      false,
      true,
      false,
    ]);
  });

  it("표에서 고르는 문항은 번호를 한 번만 적는다", () => {
    show({
      choices: ["①", "②", "③", "④", "⑤"].map((text) => ({
        kind: "text" as const,
        text,
      })),
    });
    expect(screen.getByRole("list")).toHaveTextContent(/^①②③④정답⑤$/);
  });

  it("혼자 말하면 말하는 사람을 적지 않는다", () => {
    show({
      sentences: [
        line(0, "W", "People use this every day."),
        line(1, "W", "What is this?"),
      ],
    });
    expect(screen.getByLabelText("대본")).toHaveTextContent("What is this?");
    expect(screen.getByLabelText("대본")).not.toHaveTextContent(/여자|W /);
  });

  it("대화는 말하는 사람이 바뀔 때만 적는다", () => {
    show({
      sentences: [
        line(0, "M", "Hello."),
        line(1, "M", "How may I help you?"),
        line(2, "W", "Hi."),
        line(3, "W", "I need a brush."),
        line(4, "M", "Of course!"),
      ],
    });
    expect(
      screen.getAllByText(/^(여자|남자)$/).map((x) => x.textContent),
    ).toEqual(["남자", "여자", "남자"]);
  });
});

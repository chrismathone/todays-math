/**
 * `/dev/english-reading-result-sheet` 의 «주간 오답» 장면 — 지어낸 학생의 한 주. 묶기 · 채점은 제품 함수다.
 * 🔴 지문 · 문항 · 답은 모두 우리가 지은 글이다. 교재 원문을 붙이지 않는다.
 *
 * 긴 주는 지면이 넘치는 경우를 한 벌에 모은다: 문항 스물 넘게, 한 쪽보다 긴 문단, 한 쪽보다 긴 어법 문항, 긴 과제 이름, 긴 학생 답.
 */
import type { EnglishQuestion } from "@/contracts/english.contract";
import type { ReadingSourceSet } from "@/lib/english/reading/freeze";
import {
  weeklyWrongWeeks,
  type WeeklyWrongWeek,
} from "@/lib/english/reading/weekly/weeklyWrong";

import {
  weeklyDevRecords,
  weeklyRecord,
} from "../english-reading/weeklyFixture";

export const WEEKLY_SHEET_SCENES = [
  ["weekly", "주간 오답 — 짧은 주"],
  ["weekly-solved", "주간 오답 — 다시 맞힌 문항이 있는 주"],
  ["weekly-long", "주간 오답 — 긴 주"],
] as const;
export type WeeklySheetScene = (typeof WEEKLY_SHEET_SCENES)[number][0];

const NOW = new Date("2026-12-23T03:00:00.000Z");

/** 한 문단으로 이어지는 긴 글 — 빈 줄이 없어 한 쪽에 안 든다 */
const RIVER_LONG = [
  "For many years the river behind our school was only a line on the map.",
  "People crossed the old bridge every morning, but nobody stopped to look down at the water.",
  "Then, one summer, a group of students began to write down what they saw there.",
  "At first the notes were short: two ducks, a red bicycle, a strange smell near the third stone.",
  "By autumn the notebook had grown thick, and the students could tell which weeks had been dry and which had not.",
  "They noticed that the water rose quickly after rain because the fields nearby had been covered with roads.",
  "One of them, who had always been quiet in class, drew a map that showed where each drain met the river.",
  "The map surprised the town office, since two of the drains did not appear in any of its records.",
  "Instead of calling a company, the office asked the students to explain how they had found them.",
  "The students answered that they had simply walked along the bank with a bag of orange peels and watched where the peels came out.",
  "Orange peels float, they are easy to see, and they do no harm to the fish.",
  "The engineers laughed at the idea, but the next week they came back with orange peels of their own.",
  "Within a month the two forgotten drains were cleaned, and the smell near the third stone was gone.",
  "What the students learned was not only about water.",
  "They learned that a careful record becomes useful long after the day on which it was made.",
  "They also learned that people listen more willingly when a claim comes with a date, a place, and a drawing.",
  "The following spring, younger students asked if they could keep the notebook going.",
  "The older ones agreed, but they set one rule: write what you see before you write what you think.",
  "That rule was harder to follow than it sounded, because everyone wanted to explain things at once.",
  "Still, page after page, the habit grew, and the explanations became better because they were allowed to wait.",
  "Today the notebook fills eleven volumes, and the town office borrows them whenever a new road is planned.",
  "Visitors sometimes ask why the project never moved to a computer.",
  "The students reply that they did copy the numbers into a computer, but that the drawings and the stains of rain belong on paper.",
  "A page that has been wet, they say, tells you something about the day that a clean number cannot.",
  "Not every volume is exciting, and some weeks say nothing more than that the water was low and the wind was cold.",
  "Yet those quiet weeks are the ones the engineers value most, for they show what the river does when nothing special happens.",
  "Without them, nobody could say whether a flood was unusual or only a little earlier than the year before.",
  "In this way the dull pages hold up the interesting ones, much as the lower stones hold up the bridge.",
  "The quiet student who drew the first map now studies rivers at a university far from the sea.",
  "She still sends a postcard every year, and it always begins with the weather.",
  "Her younger brother keeps the notebook now, and he has added a column for the sounds he hears.",
  "He admits that the column is hard to use, because no two people describe a sound in the same words.",
  "Even so, he believes that someone, someday, will find a question that only the sounds can answer.",
  "Until then he writes them down, a line at a time, before he lets himself decide what they mean.",
].join(" ");

const RIVER_TWO_PARTS =
  "A small bakery near the station throws away almost nothing. " +
  "Bread that is left at night becomes breakfast for the workers who open the station in the morning. " +
  "The owner says that the idea came from a customer, not from her.\n\n" +
  "One evening the customer asked where the bread went after closing time. " +
  "The owner did not have a good answer, so she decided to find a better one. " +
  "Now other shops on the street do the same, and the workers have started to leave thank-you notes by the door.";

/** 한 쪽보다 긴 어법 문항 — 밑줄 다섯이 긴 글에 흩어져 있다 */
const LONG_GRAMMAR = [
  "①<u>Keeping</u> a garden on the roof of a school sounds easy until the first windy week arrives.",
  "The soil dries faster than it does on the ground, and the pots have to be tied down with rope.",
  "Our science club learned this in April, when half of the seedlings blew away before anyone noticed.",
  "The members were disappointed, but they did not give up; they moved the pots behind a low wall and tried again.",
  "Behind the wall the plants ②<u>was</u> safe from the wind, though they received less sun in the afternoon.",
  "To solve that problem, the club painted the wall white so that light would bounce back onto the leaves.",
  "It worked better than expected, and by June the tomatoes were taller than the wall itself.",
  "Meanwhile, bees had begun to visit the roof, which nobody ③<u>had planned</u> for at all.",
  "Some students were afraid of the bees, so the club put up a sign that explained how to walk past them calmly.",
  "The sign asked people to move slowly, to keep their drinks covered, and to leave the hives alone.",
  "After a few weeks even the most nervous students ate their lunch beside the flowers.",
  "The kitchen staff, who had watched the garden from their window, asked if they could use the herbs.",
  "The club agreed, and soon the lunch menu listed which herbs had come from upstairs.",
  "Students who had never touched a plant before started asking when the basil would be ready.",
  "By autumn the garden was producing more than the kitchen could use, so the club held a small market.",
  "The money they earned paid for new pots, a longer hose, and a book about winter vegetables.",
  "Winter was harder than anyone imagined, because the hose froze and the soil turned as hard as brick.",
  "The club covered the pots with old blankets that parents had donated, and checked them every morning.",
  "Not everything survived, but the onions did, and they became the pride of the February soup.",
  "Looking back, the members say that the garden taught them ④<u>to expect</u> trouble and to plan for it.",
  "They keep a list of every mistake on the storeroom door, and new members must read it before they plant anything.",
  "The list is long, a little funny, and more useful than any book ⑤<u>that</u> they have bought.",
  "At the bottom someone has written that the next mistake will be a new one, and everyone hopes that is true.",
].join(" ");

const q = (
  type: EnglishQuestion["type"],
  prompt: string,
  answer: string,
  explanation: string,
  options: string[] = [],
  evidence = "",
): EnglishQuestion => ({
  type,
  prompt,
  options,
  answer,
  explanation,
  evidence,
});

const LONG_SETS: ReadingSourceSet[] = [
  {
    id: "5e1f0c2a-0000-4000-8000-000000000011",
    revision: 1,
    title: "강을 적은 공책 — 열한 권의 기록이 도시를 바꾼 이야기",
    passage: RIVER_LONG,
    passageId: null,
    questions: [
      q(
        "어법",
        `다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?\n\n${LONG_GRAMMAR}`,
        "2",
        "주어 the plants 가 복수이므로 was 가 아니라 were 가 되어야 한다. 밑줄 ①은 문장의 주어 노릇을 하는 동명사, ③은 bees had begun 보다 앞선 때를 나타내는 과거완료, ④는 teach A to do 의 목적격 보어, ⑤는 any book 을 꾸미는 관계대명사다.",
        ["Keeping", "was", "had planned", "to expect", "that"],
        "Behind the wall the plants were safe from the wind",
      ),
      ...(
        [
          [
            "윗글의 주제로 가장 적절한 것은?",
            "why careful records become useful over time",
          ],
          [
            "윗글의 제목으로 가장 적절한 것은?",
            "Eleven Volumes of an Ordinary River",
          ],
          [
            "윗글에서 필자가 가장 중요하게 여기는 것은?",
            "writing what you see before what you think",
          ],
          [
            "윗글의 내용으로 보아 학생들이 귤껍질을 쓴 까닭은?",
            "because the peels float and do no harm to the fish",
          ],
          [
            "윗글의 «quiet weeks»가 값진 까닭으로 가장 적절한 것은?",
            "because they show what the river does on ordinary days",
          ],
          [
            "윗글을 읽고 답할 수 있는 물음으로 가장 적절한 것은?",
            "How did the students find the forgotten drains?",
          ],
        ] as const
      ).map(([prompt, right], order) =>
        q(
          "주제",
          prompt,
          "3",
          "기록은 적은 날보다 나중에 쓸모가 생긴다는 것이 글 전체를 꿰는 생각이다. 나머지 보기는 글에 나오지 않거나 한 문장에만 걸린다.",
          [
            "how to build a bridge over a small river",
            "the cost of cleaning the drains in a town",
            right,
            "reasons why computers are better than paper notebooks",
            `the ${["best", "worst", "first", "last", "only", "next"][order]} way to keep ducks near a school`,
          ],
          "a careful record becomes useful long after the day on which it was made",
        ),
      ),
      ...[
        "시청이 회사를 부르는 대신 학생들에게 물은 까닭을 우리말로 쓰시오.",
        "공책을 컴퓨터로 옮기지 않은 까닭을 우리말로 쓰시오.",
        "나이 많은 학생들이 정한 규칙 하나를 우리말로 쓰시오.",
        "다리의 아래 돌이 무엇에 빗댄 것인지 우리말로 쓰시오.",
      ].map((prompt) =>
        q(
          "서술형",
          prompt,
          "학생들이 직접 걸으며 적은 기록에 시청도 모르던 배수구가 있었기 때문이다.",
          "앞뒤 문장에서 까닭을 찾아 우리말 한 문장으로 옮긴다. 뜻이 같으면 표현이 달라도 맞은 것으로 본다.",
          [],
          "two of the drains did not appear in any of its records",
        ),
      ),
    ],
  },
  {
    id: "5e1f0c2a-0000-4000-8000-000000000012",
    revision: 1,
    title: "남은 빵이 가는 곳",
    passage: RIVER_TWO_PARTS,
    passageId: null,
    questions: [
      q(
        "빈칸 추론",
        "다음 글의 빈칸에 들어갈 말로 가장 적절한 것은?\n\nBread that is left at night becomes ______ for the workers who open the station in the morning.",
        "1",
        "아침에 역을 여는 사람들이 먹는 것이므로 breakfast 가 알맞다.",
        ["breakfast", "medicine", "furniture", "homework", "music"],
        "becomes breakfast for the workers",
      ),
      q(
        "문장 삽입",
        "글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?\n\nThe owner did not have a good answer, so she decided to find a better one.\n\nA small bakery near the station throws away almost nothing. ( ① ) One evening a customer asked where the bread went. ( ② ) Now other shops on the street do the same. ( ③ ) The workers have started to leave notes. ( ④ ) The notes hang by the door. ( ⑤ )",
        "2",
        "손님이 물은 뒤에 답을 찾기로 했다는 문장이 와야 이어진다.",
        ["①", "②", "③", "④", "⑤"],
        "so she decided to find a better one",
      ),
      ...[
        "윗글의 내용과 일치하지 않는 것은?",
        "윗글의 빵집에 대한 설명으로 옳지 않은 것은?",
        "윗글을 읽은 학생의 말 가운데 글의 내용과 다른 것은?",
      ].map((prompt) =>
        q(
          "내용 일치",
          prompt,
          "4",
          "남은 빵을 나누자는 생각은 가게 주인이 아니라 손님의 물음에서 나왔다.",
          [
            "가게는 거의 아무것도 버리지 않는다.",
            "남은 빵은 아침을 여는 사람들에게 간다.",
            "같은 거리의 다른 가게들도 따라 한다.",
            "이 일은 주인이 혼자 떠올린 것이다.",
            "일하는 사람들이 고맙다는 쪽지를 남긴다.",
          ],
          "the idea came from a customer, not from her",
        ),
      ),
      ...[
        "Bread that is left at night becomes breakfast for the workers.",
        "The owner says that the idea came from a customer, not from her.",
        "The owner did not have a good answer, so she decided to find a better one.",
        "Now other shops on the street do the same.",
      ].map((sentence) =>
        q(
          "해석",
          `다음 문장을 우리말로 해석하시오.\n\n${sentence}`,
          "밤에 남은 빵은 일하는 사람들의 아침이 된다.",
          "주어를 꾸미는 말을 먼저 묶고 동사를 찾는다.",
          [],
          sentence,
        ),
      ),
    ],
  },
];

const LONG_ANSWER =
  "학생들이 강가를 걸으면서 귤껍질을 띄워 보고 어디로 나오는지 하나하나 적어 두었는데, 그 공책에는 시청의 도면에 없는 배수구가 두 개나 있어서 시청 사람들이 어떻게 찾았는지 직접 듣고 싶어 했기 때문이라고 생각한다.";

function longWeek(): WeeklyWrongWeek {
  const count = LONG_SETS.reduce((sum, set) => sum + set.questions.length, 0);
  const ids = LONG_SETS.flatMap((set, at) =>
    set.questions.map((question, index) => ({
      id: `s${at + 1}q${index + 1}`,
      question,
    })),
  );
  const record = weeklyRecord({
    id: "7c000000-0000-4000-8000-000000000011",
    title:
      "겨울방학 대비 외부 지문 과제 — 강을 적은 공책 · 남은 빵이 가는 곳 (중2 2학기 기말 대비 보충, 어법과 서술형 포함)",
    sets: LONG_SETS,
    submittedAt: "2026-12-21T09:00:00.000Z",
    // 고르기는 모두 5번, 쓰기는 번갈아 긴 답 · 짧은 답 · 빈 답
    answers: Object.fromEntries(
      ids.map(({ id, question }, index) => [
        id,
        question.options.length
          ? "5"
          : [LONG_ANSWER, "모르겠다", ""][index % 3]!,
      ]),
    ),
    wrong: ids
      .filter(({ question }) => !question.options.length)
      .map(({ id }) => id),
  });
  const [week] = weeklyWrongWeeks([record], NOW);
  if (!week || week.count !== count)
    throw new Error(`긴 주의 오답이 ${count}개가 아닙니다: ${week?.count}`);
  return week;
}

export function weeklySheetWeek(scene: WeeklySheetScene): WeeklyWrongWeek {
  if (scene === "weekly-long") return longWeek();
  return weeklyWrongWeeks(weeklyDevRecords(NOW), NOW)[
    scene === "weekly" ? 0 : 1
  ]!;
}

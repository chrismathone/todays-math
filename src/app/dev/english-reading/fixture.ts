/**
 * `/dev/english-reading` 의 지어낸 과제 — 운영 자료가 아니다. 세트 둘을 제품 함수(`freezeReadingSnapshot`)로 얼려 과제 넷을 세운다:
 * 기본 규칙 · 제한 시간 10분 · 선생님이 정답을 여는 과제 · 답만 넣는 과제(종이로 풀고 답만).
 */
import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  freezeReadingSnapshot,
  type ReadingSourceSet,
} from "@/lib/english/reading/freeze";
import type { LocalReadingTask } from "@/lib/english/reading/localSource";

const FROG =
  "Scientists discovered a new kind of frog in the mountains last spring. " +
  "It seems that the frog sleeps during the day and comes out only after rain. " +
  "The frog, which is smaller than a coin, lives near cold streams where few people go. " +
  "Because the streams are drying up, many people want to protect its home before it is too late.";

const LIBRARY =
  "Our town library used to close at six, so students who finished club activities late could not borrow books. " +
  "Last month the library started to stay open until nine on weekdays. " +
  "Since then, the number of visitors has almost doubled, and the reading room is full every evening. " +
  "The librarians say that the change was small, but it made the library a place where people want to stay.";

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

/** 교사 시연(`/dev/english-reading-teacher`)도 이 세트를 쓴다 */
export const READING_DEV_SETS: ReadingSourceSet[] = [
  {
    id: "5e1f0c2a-0000-4000-8000-000000000001",
    revision: 1,
    title: "산속의 작은 개구리",
    passage: FROG,
    passageId: null,
    questions: [
      q(
        "어법",
        "다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?\n\n" +
          "Scientists ①<u>discovered</u> a new kind of frog in the mountains last spring. " +
          "It ②<u>seems</u> that the frog sleeps during the day and comes out only after rain. " +
          "The frog, which ③<u>is</u> smaller than a coin, lives near cold streams where few people go. " +
          "Because the streams are drying up, many people ④<u>wants</u> to protect ⑤<u>its</u> home before it is too late.",
        "4",
        "주어 many people 은 복수이므로 동사는 want 가 되어야 한다.",
        ["discovered", "seems", "is", "wants", "its"],
        "many people want to protect its home",
      ),
      q(
        "주제",
        "윗글의 주제로 가장 적절한 것은?",
        "2",
        "새로 발견된 개구리와 그 서식지를 지켜야 한다는 내용이다.",
        [
          "how frogs sleep during the day",
          "a newly found frog and the need to protect its home",
          "why mountain streams are cold",
          "the size of coins in different countries",
          "ways to find new animals after rain",
        ],
        "many people want to protect its home before it is too late",
      ),
      q(
        "내용 일치",
        "윗글의 내용과 일치하지 않는 것은?",
        "3",
        "개구리는 동전보다 작다고 했다.",
        [
          "개구리는 지난봄 산에서 발견되었다.",
          "개구리는 낮에 잠을 잔다.",
          "개구리는 동전보다 크다.",
          "개구리는 차가운 시냇물 근처에 산다.",
          "시냇물이 말라 가고 있다.",
        ],
        "The frog, which is smaller than a coin",
      ),
      q(
        "영영풀이",
        "다음 영영풀이에 해당하는 낱말을 윗글에서 찾아 쓰시오.\n\nto find something for the first time",
        "discovered / discover",
        "«처음으로 찾아내다»는 discover 이다.",
        [],
        "Scientists discovered a new kind of frog",
      ),
      q(
        "서술형",
        "사람들이 개구리의 서식지를 지키려는 까닭을 윗글에서 찾아 우리말로 쓰시오.",
        "시냇물이 말라 가고 있기 때문이다.",
        "Because the streams are drying up 에서 까닭을 찾는다.",
        [],
        "Because the streams are drying up",
      ),
    ],
  },
  {
    id: "5e1f0c2a-0000-4000-8000-000000000002",
    revision: 1,
    title: "늦게까지 여는 도서관",
    passage: LIBRARY,
    passageId: null,
    questions: [
      q(
        "문장 삽입",
        "글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?\n\n" +
          "Last month the library started to stay open until nine on weekdays.\n\n" +
          "Our town library used to close at six. ( ① ) Students who finished club activities late could not borrow books. ( ② ) " +
          "Since then, the number of visitors has almost doubled. ( ③ ) The reading room is full every evening. ( ④ ) " +
          "The librarians say that the change was small. ( ⑤ )",
        "2",
        "Since then 의 then 이 가리키는 때가 주어진 문장이다.",
        ["①", "②", "③", "④", "⑤"],
        "Since then, the number of visitors has almost doubled",
      ),
      q(
        "빈칸 추론",
        "윗글의 빈칸에 들어갈 말로 가장 적절한 것은?\n\nThe change was small, but it made the library a place where people want to ______.",
        "1",
        "마지막 문장의 want to stay 가 근거다.",
        ["stay", "leave", "hurry", "sleep", "complain"],
        "a place where people want to stay",
      ),
      q(
        "해석",
        "다음 문장을 우리말로 해석하시오.\n\nSince then, the number of visitors has almost doubled.",
        "그때부터 방문자 수가 거의 두 배가 되었다.",
        "the number of ~ 는 «~의 수», has doubled 는 «두 배가 되었다».",
        [],
        "Since then, the number of visitors has almost doubled",
      ),
    ],
  },
];

function freeze(sets: ReadingSourceSet[]) {
  const frozen = freezeReadingSnapshot(sets);
  if (!frozen.ok)
    throw new Error(
      `시연 자료를 얼리지 못했습니다: ${frozen.issues.map((issue) => issue.message).join(" · ")}`,
    );
  return frozen.snapshot;
}

const rules = (patch: Partial<EnglishReadingRules>): EnglishReadingRules => ({
  ...ENGLISH_READING_DEFAULT_RULES,
  ...patch,
});

const SETS = READING_DEV_SETS;

export function readingDevTasks(today: string): LocalReadingTask[] {
  const due = (days: number) => {
    const date = new Date(`${today}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  return [
    {
      id: "7a000000-0000-4000-8000-000000000001",
      title: "3주차 지문 — 개구리 · 도서관",
      startDate: today,
      dueDate: due(3),
      snapshot: freeze(SETS),
      rules: rules({}),
    },
    {
      id: "7a000000-0000-4000-8000-000000000002",
      title: "제한 시간 10분 — 개구리",
      startDate: today,
      dueDate: due(1),
      snapshot: freeze([SETS[0]!]),
      rules: rules({ timeLimitMinutes: 10 }),
    },
    {
      id: "7a000000-0000-4000-8000-000000000003",
      title: "선생님이 정답을 여는 과제 — 도서관",
      startDate: today,
      dueDate: due(5),
      snapshot: freeze([SETS[1]!]),
      rules: rules({
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
      }),
    },
    {
      id: "7a000000-0000-4000-8000-000000000004",
      title: "답만 넣기 — 종이로 푼 개구리",
      startDate: today,
      dueDate: null,
      snapshot: freeze([SETS[0]!]),
      rules: rules({ answerOnly: true }),
    },
  ];
}

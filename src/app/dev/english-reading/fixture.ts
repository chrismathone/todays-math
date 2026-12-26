/**
 * `/dev/english-reading` 의 지어낸 과제 — 운영 자료가 아니다. 제품 함수로 얼려 과제 일곱을 세운다. 세트 둘로 다섯:
 * 기본 규칙 · 제한 시간 10분 · 선생님이 정답을 여는 과제 · 답만 넣는 과제(종이로 풀고 답만) · 풀다 만 채 받는 기간이 지난 과제.
 * 은행 지문으로 둘: 은행 지문뿐인 과제(지문 넷을 오간다) · 세트 뒤에 은행 지문이 붙은 과제.
 */
import type { ReadingSource } from "@/components/learn/english-reading/source";
import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  freezeReadingSnapshot,
  freezeReadingTask,
  type ReadingSourceSet,
  type ReadingSourceUnit,
} from "@/lib/english/reading/freeze";
import {
  createLocalReadingSource,
  type LocalReadingTask,
} from "@/lib/english/reading/localSource";

import { pickDevUnit } from "./bankUnits";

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

function freezeBank(sets: ReadingSourceSet[], units: ReadingSourceUnit[]) {
  const frozen = freezeReadingTask(sets, ENGLISH_READING_DEFAULT_RULES, units);
  if (!frozen.ok)
    throw new Error(`시연 은행 과제를 얼리지 못했습니다: ${frozen.message}`);
  return frozen.snapshot;
}

const rules = (patch: Partial<EnglishReadingRules>): EnglishReadingRules => ({
  ...ENGLISH_READING_DEFAULT_RULES,
  ...patch,
});

const SETS = READING_DEV_SETS;

const dayFrom = (today: string, days: number) => {
  const date = new Date(`${today}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/** 마감이 여드레 전 — 늦게 받는 날(마감 뒤 7일)까지 지났다 */
const LATE_TASK = "7a000000-0000-4000-8000-000000000005";

export function readingDevTasks(today: string): LocalReadingTask[] {
  const due = (days: number) => dayFrom(today, days);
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
    {
      id: "7a000000-0000-4000-8000-000000000006",
      title: "지문 문항 6개",
      startDate: today,
      dueDate: due(4),
      snapshot: freezeBank(
        [],
        [
          pickDevUnit("고1-5-15"),
          pickDevUnit("고1-5-37", [2, 6]),
          pickDevUnit("고1-5-07"),
          pickDevUnit("고1-5-38", [4, 6]),
        ],
      ),
      rules: rules({}),
    },
    {
      id: "7a000000-0000-4000-8000-000000000007",
      title: "개구리 · 이어서 지문 문항",
      startDate: today,
      dueDate: due(6),
      snapshot: freezeBank(
        [SETS[0]!],
        [
          pickDevUnit("고1-5-14"),
          pickDevUnit("고1-5-36"),
          pickDevUnit("고1-5-26"),
        ],
      ),
      rules: rules({}),
    },
    {
      id: LATE_TASK,
      title: "받는 기간이 지난 과제 — 풀다 만 개구리 · 도서관",
      startDate: due(-12),
      dueDate: due(-8),
      snapshot: freeze(SETS),
      rules: rules({}),
    },
  ];
}

/**
 * 시연 원천 — 화면을 연 때를 그 날 낮 12시(학원 시각)로 놓고, 거기서부터 실제 시간이 흐른다(제한 시간이 실제로 준다).
 * 받는 기간이 지난 과제는 마감 전날로 시계를 돌려 둘째 묶음까지 풀다 만 것으로 세운다 — 메모리 원천은 부른 자리에서 바로 적는다.
 */
export function readingDevSource(today: string): ReadingSource {
  const noonOf = (date: string) =>
    Date.parse(`${date}T03:00:00.000Z`) - Date.now();
  let offset = noonOf(dayFrom(today, -9));
  const source = createLocalReadingSource({
    tasks: readingDevTasks(today),
    now: () => new Date(Date.now() + offset),
  });
  void source.start(LATE_TASK, { attempt: 1 });
  void source.save(LATE_TASK, {
    attempt: 1,
    revision: 1,
    answers: { s1q1: "4" },
    advance: true,
  });
  void source.save(LATE_TASK, {
    attempt: 1,
    revision: 2,
    answers: { s1q2: "2", s1q5: "시냇물이 말라 가고 있기 때문이다." },
    advance: false,
  });
  offset = noonOf(today);
  return source;
}

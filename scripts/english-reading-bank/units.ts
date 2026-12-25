/**
 * 지문 문항 은행 — 저장소 밖의 엔진 결과를 읽어 저장할 단위로 만든다. 싣는 도구(`load.mts`)와 시연 표본(`fixture.ts`)이 같이 쓴다.
 *
 *  - 지문 엔진: `<은행 뿌리>/고1/5/고1-5-07.json`(`state: "passed"` 인 것만)
 *  - 문항 엔진: `make.ts` · `explain.ts` 가 낸 `items.json`. 글은 지문 엔진의 것이라 이름(제목)을 그쪽에서 읽는다
 *
 * 🔴 지을 때 통과했어도 **지금** 기계 검사(`check.ts`)에 다시 댄다. 검사는 묶음을 더 지으면서 늘었다 — 앞 묶음에는 고1 시험 글보다 쉬운 글이
 * 남아 있다(2026-12-25: 132편 가운데 30편, 그 글로 만든 문항 125개 가운데 38개). 걸린 것은 까닭과 함께 뺀다.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { checkUnit } from "@/lib/english/passage-engine/check";
import { chartToDraw, type UnitDraft } from "@/lib/english/passage-engine/item";
import type { UnitSlot } from "@/lib/english/passage-engine/plan";
import { packReadingUnit } from "@/lib/english/reading-bank/pack";
import type { ReadingBankUnit } from "@/lib/english/reading-bank/unit";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

interface PassageRecord {
  slot: UnitSlot;
  scenario: { situation: string };
  draft: UnitDraft;
  state: string;
}
interface ItemRecord {
  slot: UnitSlot;
  draft: UnitDraft;
  issues: string[];
}
export interface ReadUnits {
  units: ReadingBankUnit[];
  /** 싣지 않은 것과 까닭 */
  refused: { name: string; why: string }[];
}
/**
 * 이름을 바로잡은 제목 — 상황 문장은 글보다 먼저 지어, 그 안의 사람 이름이 글에서 바뀐 것이 있다(제목은 «클라라», 글은 Olive).
 * 2026-12-25 뒤에 짓는 상황 문장에는 이름을 쓰지 않는다(`passage-engine/prompt.ts`).
 */
const RENAMED: Record<string, string> = {
  "고1-3-04":
    "구조견 훈련사 시험에서 개가 엉뚱한 곳으로 달려간 뒤 결과 편지를 기다리는 응시자",
  "고1-3-05":
    "학교 문집에 실린 자기 시에서 마지막 행이 빠졌다고 여겨 편집부에 따지러 가는 학생",
  "고1-3-11": "눈금자로 종이 한 장의 두께를 재려다 백 장을 쌓아 한꺼번에 잰 일",
  "고1-4-04": "풀숲에 홀로 웅크린 새끼 사슴을 보고 버려졌다고 여긴 소녀의 오후",
  "고1-4-06":
    "광장 바닥에 사흘 동안 분필 그림을 그린 화가에게 소나기가 쏟아진 일",
  "고1-5-04": "밤에 피아노를 친 다음 날 승강기에서 아래층 이웃과 마주친 일",
  "고1-5-05":
    "바다거북 알이 깨어나기를 사흘 밤째 해변에서 기다리다 포기하려던 소년의 일",
  "고1-5-06":
    "유리 공방 수습생으로 뽑힐 줄 알고 축하까지 미리 받은 지원자가 합격자 명단을 확인하는 일",
  "고1-5-12":
    "안경을 가지러 부엌에 갔다가 문을 지나며 왜 왔는지 잊고 거실로 돌아와 떠올린 일",
  "고1-5-23":
    "새 차의 온도를 올리려다 매끈한 터치스크린에서 눈을 떼지 못한 운전자의 일",
  "고1-5-30":
    "오랜 친구에게 늘 두던 데 놓아 달라고만 말했다가 열쇠를 잃을 뻔한 일",
  "고1-5-35":
    "학교 관현악단의 제1바이올린 단원이 연주회를 앞두고 제2바이올린으로 옮겨진 일",
  "고1-6-09":
    "희미한 별을 똑바로 보면 사라지고 살짝 비켜 보면 다시 나타나는 것을 알게 된 밤",
  "고1-8-10":
    "긴 여행에서 돌아와 현관문을 연 사람이 자기 집의 냄새를 처음으로 알아차린 일",
};
/** 글 하나의 이름 — 도표의 «가상의»는 지을 때의 당부라 뺀다 */
const titleOf = (name: string, situation: string) =>
  RENAMED[name] ?? situation.replace(/^가상의 /, "");

const read = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T;

async function pack(
  record: { slot: UnitSlot; draft: UnitDraft },
  engine: ReadingBankUnit["engine"],
  title: string,
  into: ReadUnits,
) {
  const { slot, draft } = record;
  const [why] = checkUnit(slot, draft);
  if (why) {
    into.refused.push({ name: slot.id, why });
    return;
  }
  let figure: string | null = null;
  if (draft.chart) {
    const drawn = await renderFigureSpec(chartToDraw(draft.chart));
    if (!drawn.ok) {
      into.refused.push({
        name: slot.id,
        why: `도표를 그리지 못했습니다: ${drawn.error}`,
      });
      return;
    }
    figure = drawn.svg;
  }
  into.units.push(packReadingUnit(record, { engine, title, figure }));
}

/** 지문 엔진의 한 묶음 */
export async function passageUnits(
  root: string,
  grade: string,
  batch: number,
): Promise<ReadUnits> {
  const folder = path.join(root, grade, String(batch));
  const out: ReadUnits = { units: [], refused: [] };
  for (const file of readdirSync(folder).sort()) {
    if (!/-\d+-\d+\.json$/.test(file)) continue;
    const { scenario, state, ...record } = read<PassageRecord>(
      path.join(folder, file),
    );
    if (state === "passed")
      await pack(
        record,
        "passage",
        titleOf(record.slot.id, scenario.situation),
        out,
      );
    else
      out.refused.push({
        name: record.slot.id,
        why: "검수를 통과하지 못했습니다.",
      });
  }
  return out;
}

/** 문항 엔진의 결과 */
export async function itemUnits(
  file: string,
  root: string,
): Promise<ReadUnits> {
  const out: ReadUnits = { units: [], refused: [] };
  for (const record of read<ItemRecord[]>(file)) {
    const { grade, batch, number } = record.slot;
    const name = `${grade}-${batch}-${String(number).padStart(2, "0")}`;
    const { scenario } = read<PassageRecord>(
      path.join(root, grade, String(batch), `${name}.json`),
    );
    await pack(record, "item", titleOf(name, scenario.situation), out);
  }
  return out;
}

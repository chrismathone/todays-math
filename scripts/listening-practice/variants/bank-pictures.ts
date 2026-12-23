/**
 * 뒤 묶음(10 ~ 15)의 그림을 새로 짠다 — 2026-12-23 원장님 «그림을 너무 재활용하는 것 아니냐». 1 ~ 9묶음의 배정은 그대로 둔다.
 * 장면 문항은 문항마다 다른 새 장면 하나씩. 다섯 장 보기는 한 벌을 두 번까지 · 같은 학년에서는 한 번만 쓰고 모자란 벌만 만든다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-pictures.ts [--jobs 3]
 *
 * 그릴 목록은 `_shared/pictures-6.json`, 배정은 `assets.json`. 새 장면을 다 받으면 다시 돌려도 같은 표를 낸다.
 */
import path from "node:path";
import { z } from "zod";
import { ENGLISH_ITEM_THEMES } from "../../../src/contracts/englishItem.contract";
import { loadPlans } from "./bank-plan";
import { STYLE_WORDS } from "./lib/bankItem";
import {
  ASSET_SYSTEM,
  assetSortOf,
  pictureId,
  pictureSchema,
  type Asset,
  type AssetTable,
} from "./lib/bankAssets";
import type { BankSlot } from "./lib/bankPlan";
import { loadAssets, newAsset, saveAssets, writeJson } from "./lib/bankStore";
import { CliPool, jsonFrom } from "./lib/cliPool";
import { BANK_SHARED_DIR, argValue } from "./lib/paths";

export const FRESH_FROM = 10;
const SET_USES = 2;

const SYSTEM = [
  ASSET_SYSTEM.split("\n").slice(0, -1).join("\n"),
  "- 🔴 이미 있는 그림과 장소나 하는 일이 닮으면 안 됩니다. 장소의 이름만 바꾸고 같은 동작을 하는 장면(카페에서 주문 → 빵집에서 주문)은 새 그림이 아닙니다. 사람이 하는 일 자체가 달라야 합니다.",
  "- 🔴 글자나 숫자가 들어가는 물건(시계 · 달력 · 표지판 · 가격표 · 책 표지 · 간판 · 등번호 · 화면의 글)과 상표 · 국기 · 알아볼 수 있는 실제 인물 · 건물은 넣지 않습니다. draw 는 «No letters or numbers.»로 맺습니다.",
  "- 답이 갈리는 점(개수 · 왼쪽 오른쪽 · 무늬 · 손에 든 것 · 하는 동작)이 그림에서 또렷해야 합니다. 개수는 하나 ~ 다섯, 무늬는 줄 · 물방울 · 체크 · 별 · 하트 · 꽃처럼 흑백에서도 보이는 것으로.",
  '- 칸마다 하나씩. JSON 배열 하나만: [{"id":"칸 이름","pictures":[{"alt":"…","draw":"…"}],"ideas":["…","…","…"]}]',
].join("\n");
const LETTERS =
  /\b(?:clocks?|calendars?|signs?|signboards?|banners?|posters?|labels?|price tags?|flags?|logos?|scoreboards?|newspapers?|keyboards?|menus?|tickets?|maps?|letters?|numbers?|numbered|words?)\b/i;
const answerSchema = z.array(
  z.object({
    id: z.string(),
    pictures: z.array(pictureSchema),
    ideas: z.array(z.string().trim().min(1).max(200)).min(1).max(6),
  }),
);
type Made = z.infer<typeof answerSchema>[number];

const OVERLAP_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["pairs"],
  properties: {
    pairs: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["a", "b", "why"],
        properties: {
          a: { type: "string" },
          b: { type: "string" },
          why: { type: "string" },
        },
      },
    },
  },
} as const;

/** 꼴의 흠 — 없으면 null. */
export function pictureIssue(made: Pick<Made, "pictures">, count: number) {
  if (made.pictures.length !== count) return `그림 ${count}장이어야 합니다.`;
  if (new Set(made.pictures.map((p) => p.alt)).size !== count)
    return "같은 그림이 있습니다.";
  for (const { draw } of made.pictures) {
    const style = STYLE_WORDS.exec(draw)?.[0];
    if (style) return `화풍의 말: ${style}`;
    const own = draw.replace(/\bNo [^.]*(?:letters|numbers)[^.]*\.?/gi, "");
    const letters = LETTERS.exec(own)?.[0];
    if (letters) return `글자나 숫자가 들어가는 물건: ${letters}`;
  }
  return null;
}

/** 꼴이 깨진 답은 버리고 다음 회에 다시 받는다. */
const read = (text: string): unknown => {
  try {
    return jsonFrom(text);
  } catch {
    console.warn("  다시 함: 답의 꼴");
    return null;
  }
};

const line = (id: string, a: Pick<Asset, "pictures">) =>
  `- ${id}: ${a.pictures.map((p) => p.alt).join(" / ")}`;

async function makeScenes(pool: CliPool, table: AssetTable, slots: BankSlot[]) {
  const old = table.assets.filter((a) => a.sort === "scene");
  const kept = new Map<string, Made>();
  const refused: string[] = [];
  for (let round = 0; round < 8 && kept.size < slots.length; round++) {
    const left = slots.filter((s) => !kept.has(s.id));
    const batches = Array.from(
      { length: Math.ceil(left.length / 12) },
      (_, i) => left.slice(i * 12, i * 12 + 12),
    );
    const fresh: Made[] = [];
    await Promise.all(
      batches.map(async (batch) => {
        const answer = answerSchema.safeParse(
          read(
            await pool.claude(
              SYSTEM,
              [
                `scene(그림 한 장)을 칸마다 하나씩 ${batch.length}개 짜 주세요. 학년에 맞는 일과 소재로 하고, 소재는 실마리일 뿐 장면이 또렷한 것이 먼저입니다.`,
                ...batch.map(
                  (s) =>
                    `- ${s.id}: ${s.grade} · 소재 ${ENGLISH_ITEM_THEMES[s.theme]}`,
                ),
                "",
                "[이미 있는 그림 — 장소와 하는 일이 겹치지 않게]",
                ...old.map((a) => line(a.id, a)),
                ...[...kept].map(([id, m]) => line(id, m)),
                ...(refused.length
                  ? ["", "[겹쳐서 버린 것 — 다시 쓰지 않는다]", ...refused]
                  : []),
              ].join("\n"),
            ),
          ),
        );
        if (!answer.success) return;
        for (const made of answer.data) {
          if (!batch.some((s) => s.id === made.id)) continue;
          const issue = pictureIssue(made, 1);
          if (issue) refused.push(`${line(made.id, made)} (${issue})`);
          else fresh.push(made);
        }
      }),
    );
    // 다른 모델이 옛 그림 · 새 그림 모두와 견준다.
    const { text } = await pool.judge(
      [
        "영어 듣기 시험지의 그림 설명들입니다. [새 그림]마다 [이미 있는 그림] 또는 다른 [새 그림]과 «같은 장면»인지 찾습니다.",
        "- 같은 장면: 하는 일이 같고 장소나 놓인 물건도 비슷해, 학생이 두 그림을 보면 «또 이 그림이네» 할 것. 장소의 이름만 바꾸고 같은 동작인 것도 같은 장면입니다.",
        "- 사람 수나 옷이 같은 것, 넓은 갈래(운동 · 요리)만 같은 것은 같은 장면이 아닙니다.",
        "- a 는 새 그림의 이름, b 는 겹친 상대의 이름. 없으면 빈 배열.",
        "",
        "[이미 있는 그림]",
        ...old.map((a) => line(a.id, a)),
        ...[...kept].map(([id, m]) => line(id, m)),
        "",
        "[새 그림]",
        ...fresh.map((m) => line(m.id, m)),
      ].join("\n"),
      OVERLAP_SCHEMA,
    );
    const { pairs } = JSON.parse(text) as {
      pairs: { a: string; b: string; why: string }[];
    };
    const drop = new Set<string>();
    for (const p of pairs) {
      const id = fresh.some((m) => m.id === p.a) ? p.a : p.b;
      const other = id === p.a ? p.b : p.a;
      if (!drop.has(other)) drop.add(id);
    }
    for (const m of fresh)
      if (drop.has(m.id)) refused.push(line(m.id, m));
      else kept.set(m.id, m);
    console.log(
      `장면 ${round + 1}회 · 받은 것 ${fresh.length} · 겹쳐서 버린 것 ${drop.size} · 모인 것 ${kept.size}/${slots.length}`,
    );
  }
  if (kept.size < slots.length)
    throw new Error(`새 장면 ${kept.size}/${slots.length} 에서 멈췄습니다.`);
  for (const s of slots) {
    const made = kept.get(s.id)!;
    table.use[s.id] = newAsset(table, "scene", made.pictures, made.ideas).id;
  }
}

async function makeSets(pool: CliPool, table: AssetTable, slots: BankSlot[]) {
  const gradeOf = (id: string) => id.split("-")[0];
  const users = () => {
    const out = new Map<string, string[]>();
    for (const [slot, id] of Object.entries(table.use))
      out.set(id, [...(out.get(id) ?? []), gradeOf(slot)]);
    return out;
  };
  for (const sort of ["alike", "mixed"] as const) {
    const own = slots.filter((s) => assetSortOf(s) === sort);
    const place = () => {
      const left: BankSlot[] = [];
      for (const s of own) {
        if (table.use[s.id]) continue;
        const now = users();
        const free = table.assets.find((a) => {
          const used = now.get(a.id) ?? [];
          return (
            a.sort === sort && used.length < SET_USES && !used.includes(s.grade)
          );
        });
        if (free) table.use[s.id] = free.id;
        else left.push(s);
      }
      return left;
    };
    for (let round = 0; round < 6; round++) {
      const left = place();
      if (!left.length) break;
      const perGrade = new Map<string, number>();
      for (const s of left)
        perGrade.set(s.grade, (perGrade.get(s.grade) ?? 0) + 1);
      const want = Math.max(
        Math.ceil(left.length / SET_USES),
        ...perGrade.values(),
      );
      const answer = answerSchema.safeParse(
        read(
          await pool.claude(
            SYSTEM,
            [
              `${sort}(다섯 장 한 벌)를 ${want}벌 짜 주세요. 쓸 학년: ${[...perGrade.keys()].join(" · ")}. id 는 new-1 부터.`,
              "",
              "[이미 있는 벌 — 물건이 겹치지 않게]",
              ...table.assets
                .filter((a) => a.kind === "set")
                .map((a) => line(a.id, a)),
            ].join("\n"),
          ),
        ),
      );
      if (!answer.success) continue;
      for (const made of answer.data.slice(0, want)) {
        const issue = pictureIssue(made, 5);
        if (issue) console.warn(`  버림: ${issue}`);
        else newAsset(table, sort, made.pictures, made.ideas);
      }
    }
    if (place().length) throw new Error(`${sort} 벌이 모자랍니다.`);
  }
}

async function main() {
  const pool = new CliPool(Number(argValue("--jobs") ?? 3));
  const table = loadAssets();
  const before = new Set(table.assets.map((a) => a.id));
  const slots = [...loadPlans().values()]
    .flatMap((p) => p.slots)
    .filter((s) => s.bundle >= FRESH_FROM && assetSortOf(s));
  for (const s of slots) delete table.use[s.id];
  await Promise.all([
    makeScenes(
      pool,
      table,
      slots.filter((s) => assetSortOf(s) === "scene"),
    ),
    makeSets(pool, table, slots),
  ]);
  const users = new Map<string, string[]>();
  for (const [slot, id] of Object.entries(table.use))
    users.set(id, [...(users.get(id) ?? []), slot]);
  const pictures = table.assets
    .filter((a) => !before.has(a.id))
    .flatMap((asset) =>
      asset.pictures.map((p, i) => ({
        file: `${pictureId(asset, i)}.png`,
        set: asset.kind === "set" ? asset.id : null,
        shape: asset.kind === "set" ? "보기(정사각형)" : "장면(8:5)",
        alt: p.alt,
        draw: p.draw,
        usedBy: users.get(asset.id) ?? [],
      })),
    );
  saveAssets(table);
  writeJson(path.join(BANK_SHARED_DIR, "pictures-6.json"), pictures);
  const idle = table.assets.filter((a) => !users.has(a.id)).map((a) => a.id);
  console.log(
    `새 그림 ${pictures.length}장(장면 ${pictures.filter((p) => !p.set).length} · 보기 ${pictures.filter((p) => p.set).length}) · 이제 안 쓰는 자산: ${idle.join(", ") || "없음"}`,
  );
  console.log(pool.summary());
}

if (process.argv[1]?.endsWith("bank-pictures.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });

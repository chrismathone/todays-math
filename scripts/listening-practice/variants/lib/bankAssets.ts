/**
 * 그림 자산표 — 은행의 그림 문항이 같이 쓰는 그림(2026-12-22 원장님 «같은 그림을 활용할 수도 있는 서로 다른 문제»).
 * 자산은 둘이다: 한 장(`scene`)과 다섯 장 보기 묶음(`set` — 비슷한 물건 다섯이나 서로 다른 물건 다섯). 날씨는 정해 둔 한 벌이다.
 * 원고의 그림 열쇠는 문항 자리가 아니라 자산 이름이다: `pending/bank-asset/{그림 이름}.png`.
 * 표는 `_shared/assets.json` — 자산 · 문항에서 자산으로 가는 표(`use`).
 */
import { z } from "zod";
import { BANK_FUNCTIONS, type BankSlot } from "./bankPlan";

const text = (max: number) => z.string().trim().min(1).max(max);
export const pictureSchema = z.object({ alt: text(200), draw: text(600) });
export type Picture = z.infer<typeof pictureSchema>;
export const assetSchema = z.object({
  id: z.string().regex(/^(?:scene|set)-\d{3}$/),
  kind: z.enum(["scene", "set"]),
  /** `set` 이 비슷한 물건 다섯(`alike` — 고르기)인지 서로 다른 물건 다섯(`mixed` — 가리키는 것 찾기)인지. */
  sort: z.enum(["scene", "alike", "mixed"]),
  /** 한 장이면 하나, 묶음이면 다섯. */
  pictures: z.array(pictureSchema).min(1).max(5),
  /** 이 그림으로 낼 수 있는 문제들. */
  ideas: z.array(text(200)).min(1).max(6),
});
export type Asset = z.infer<typeof assetSchema>;
export interface AssetTable {
  assets: Asset[];
  /** 문항 칸 → 자산 이름. */
  use: Record<string, string>;
}

const FOLDER = "pending/bank-asset";
/** 그림 하나의 이름 — 한 장은 자산 이름, 묶음은 «set-003-2», 날씨는 «weather-fog». */
export const pictureId = (asset: Asset, index: number) =>
  asset.kind === "scene" ? asset.id : `${asset.id}-${index + 1}`;
export const pictureKey = (id: string) => `${FOLDER}/${id}.png`;

/** 이 칸이 쓰는 자산의 갈래 — 그림이 없거나 날씨면 null. */
export function assetSortOf(
  slot: Pick<BankSlot, "grade" | "type" | "fn">,
): Asset["sort"] | null {
  const form = BANK_FUNCTIONS[slot.grade][slot.type]?.find(
    (f) => f.key === slot.fn,
  )?.form;
  if (form === "scene" || form === "scene_check") return "scene";
  if (form !== "picture") return null;
  return slot.fn === "refer" ? "mixed" : "alike";
}
/** 자산 하나를 몇 문항이 같이 쓰나(많아야). */
export const USES: Record<Asset["sort"], number> = {
  scene: 3,
  alike: 4,
  mixed: 3,
};

/**
 * 빈칸에 자산을 나눈다. 같은 자산은 같은 묶음(학년 · 묶음 · 난이도)에 두지 않고, 쓴 칸들과 학년 · 난이도 · 묻는 것이 가장 먼
 * 칸에 준다. 자산이 모자라면 모자란 수를 돌려준다.
 */
export function assignAssets(
  slots: BankSlot[],
  table: AssetTable,
): Record<Asset["sort"], number> {
  const byId = new Map(slots.map((s) => [s.id, s]));
  const users = new Map<string, BankSlot[]>(
    table.assets.map((a) => [a.id, []]),
  );
  for (const [slotId, assetId] of Object.entries(table.use)) {
    const slot = byId.get(slotId);
    if (slot) users.get(assetId)?.push(slot);
  }
  const short = { scene: 0, alike: 0, mixed: 0 };
  // 앞 묶음부터 채운다 — 중간에 멈춰도 쓴 그림이 적게.
  const open = slots
    .filter((s) => assetSortOf(s) && !table.use[s.id])
    .sort((a, b) => a.bundle - b.bundle);
  for (const slot of open) {
    const sort = assetSortOf(slot)!;
    const cost = (used: BankSlot[]) =>
      used.reduce(
        (n, u) =>
          n +
          (u.grade === slot.grade && u.level === slot.level ? 20 : 0) +
          (u.grade === slot.grade ? 4 : 0) +
          (u.level === slot.level ? 1 : 0) +
          (u.fn === slot.fn ? 2 : 0),
        0,
      );
    const [best] = table.assets
      .filter((a) => a.sort === sort)
      .map((a) => ({ a, used: users.get(a.id)! }))
      .filter(
        ({ used }) =>
          used.length < USES[sort] &&
          !used.some(
            (u) =>
              u.grade === slot.grade &&
              u.level === slot.level &&
              (u.bundle === slot.bundle || u.fn === slot.fn),
          ),
      )
      // 고르게 — 덜 쓴 것부터, 그다음 먼 것.
      .sort(
        (x, y) => x.used.length - y.used.length || cost(x.used) - cost(y.used),
      );
    if (!best) {
      short[sort]++;
      continue;
    }
    table.use[slot.id] = best.a.id;
    best.used.push(slot);
  }
  return short;
}

/** 그림이 모두 몇 장인가 — 쓰는 자산만(날씨 한 벌은 따로). */
export function pictureCount(table: AssetTable) {
  const used = new Set(Object.values(table.use));
  const of = (sort: Asset["sort"]) =>
    table.assets.filter((a) => a.sort === sort && used.has(a.id));
  const sum = (list: Asset[]) =>
    list.reduce((n, a) => n + a.pictures.length, 0);
  return {
    scene: sum(of("scene")),
    alike: sum(of("alike")),
    mixed: sum(of("mixed")),
  };
}

export const ASSET_SYSTEM = [
  "당신은 한국 중고등학생용 영어 듣기 시험지의 그림을 계획하는 사람입니다. 그림 하나로 서로 다른 문제 여럿을 낼 수 있게 짭니다.",
  "",
  "- scene: 그림 한 장. 상황이 한눈에 또렷한 장면이고, «그림의 상황에 맞는 대화 고르기»와 «그림에서 대화의 내용과 다른 것 고르기»를 모두 낼 수 있어야 합니다. 따로 짚을 수 있는 것이 다섯이어야 합니다(누가 무엇을 하는지 · 입은 옷의 무늬 · 물건의 모양 · 개수 · 놓인 자리).",
  "- alike: 같은 물건 다섯. 같은 크기와 각도이고 두세 가지(모양 · 무늬 · 개수 · 위치)만 서로 다릅니다. 조건을 하나씩 들으며 지울 수 있어야 하고, 다섯 가운데 어느 것이든 정답이 될 수 있어야 합니다.",
  "- mixed: 서로 다른 물건이나 동물 다섯. 쓰임 · 생김새가 두셋씩 겹쳐 «이것은 무엇인가»를 끝까지 들어야 알 수 있습니다. 다섯 가운데 어느 것이든 정답이 될 수 있어야 합니다.",
  "- draw 는 영어 한두 문장. 정답을 가르는 데 필요한 것만 적습니다. 인물은 많아야 셋, 배경은 장소를 알 수 있는 물건 두세 개까지. 장식 · 질감 · 분위기 · 화풍은 적지 않습니다.",
  "- 흑백으로 인쇄해도 풀려야 합니다. 색으로 가르지 않습니다. 그림 안에 글자 · 숫자를 넣지 않습니다. 실제 상표 · 실존 인물 금지.",
  "- alt 는 한국어 한 줄(그림에 보이는 것만). ideas 는 이 그림으로 낼 수 있는 서로 다른 문제 셋(한국어 한 줄씩 — 묻는 것과 정답).",
  "- 자산끼리 장소와 하는 일이 겹치지 않게 합니다. 학교 · 집만이 아니라 가게 · 거리 · 자연 · 일터 · 탈것 · 행사까지 고르게.",
  '- JSON 배열 하나만: [{"pictures":[{"alt":"…","draw":"…"}],"ideas":["…","…","…"]}] — scene 은 pictures 하나, alike · mixed 는 다섯.',
].join("\n");
export const assetPrompt = (
  sort: Asset["sort"],
  count: number,
  known: Asset[],
) =>
  [
    `갈래 ${sort} 자산을 ${count}개 짜 주세요.`,
    "",
    "[이미 있는 자산 — 겹치지 않게]",
    ...(known.length
      ? known.map((a) => `- ${a.pictures.map((p) => p.alt).join(" / ")}`)
      : ["(없음)"]),
  ].join("\n");

/**
 * 듣기 문항 은행 싣기의 속(원장님 2026-12-22) — 묶음 폴더 하나(`listening-bank/{학년}/{묶음}/{low|mid|high}`)를 읽어 계획을 세우고
 * (`planBankSetFolder`), 쓰라고 하면(`applyBankImportPlan`) 음원 → 비공개 음원 자산 · 그림 → 비공개 보관함(내용 지문마다 하나) ·
 * 묶음 → 은행 표에 넣는다. CLI 는 `scripts/listening-practice/load-bank-sets.mts`. 음원의 검사와 올리기는 회차 세트와 같은 부품이다
 * (`setImport.ts`).
 *
 *  - 폴더의 파일: `source.json`(원고) · `synthesis.json`(합성 기록) · `set.json` · `audio.mp3`. 음성이 없는 묶음, 원고를 고친 뒤 음성을
 *    다시 만들지 않은 묶음(합성 기록의 원고 지문이 다르다)은 거절한다.
 *  - 그림: 원고의 열쇠 `pending/bank-asset/{이름}.png` 는 자산 이름이다. 규격으로 줄여 둔 `{이름}.webp`(`shrinkBankPicture`)를 찾아
 *    열쇠 `bank/{이름}.webp` 와 실제 크기 · 지문을 적는다. 그림이 없거나 규격을 벗어나면 거절한다.
 *  - 같은 폴더를 두 번 돌려도 하나다 — 내용 지문이 같으면 쓰지 않고, 음원 자산과 그림의 자리가 내용에서 정해진다.
 * 계획은 글(대본 · 발문 · 보기)을 찍지 않는다.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  type ListeningPracticeImageRef,
} from "@/contracts/listeningPractice.contract";
import {
  listeningBankNameSchema,
  listeningBankSetSchema,
  listeningBankTitle,
  type ListeningBankName,
  type ListeningBankSet,
} from "@/contracts/listeningPracticeBank.contract";
import { practiceId } from "@/contracts/listeningPracticeHttp.contract";
import { BANK_IMAGE_MIME, type BankImageStore } from "./bankImages";
import { PRACTICE_CLIP_RULE, practiceImageRefs } from "./mediaMap";
import {
  cutSetClips,
  readSetAudio,
  sharedSteps,
  storeSetAudio,
  upperCaseIds,
  type PracticeAudioStore,
  type PracticeImportAudio,
  type PracticeImportClip,
  type PracticeImportRefusal,
} from "./setImport";
import {
  practiceContentSha256,
  putBankSetVersion,
  readBankSetState,
  type PracticeSetPutOutcome,
  type PracticeSetState,
} from "./setStore";
import type { PracticeDatabase } from "./store";

/** 그림의 규격(원장님 2026-12-22 «딱 시험지 수준의 일정한 용량 퀄리티로») — 보기 그림과 한 장 그림 */
export const BANK_PICTURE_SPECS = [
  { name: "보기 그림", width: 400, height: 400, maxBytes: 25 * 1024 },
  { name: "한 장 그림", width: 800, height: 500, maxBytes: 60 * 1024 },
] as const;
const QUALITY = 75;

const kb = (bytes: number) => `${Math.ceil(bytes / 1024)}KB`;

/** 원본 PNG → 규격 WebP. 가로세로 비가 규격과 다르거나 줄여도 상한을 넘으면 던진다 */
export async function shrinkBankPicture(original: Uint8Array): Promise<Buffer> {
  const { width, height } = await sharp(original).metadata();
  const spec = BANK_PICTURE_SPECS.find(
    (s) => Math.abs(width / height / (s.width / s.height) - 1) < 0.02,
  );
  if (!spec)
    throw new Error(
      `가로세로 비가 1:1 이나 8:5 가 아닙니다(${width}×${height}).`,
    );
  const bytes = await sharp(original)
    .flatten({ background: "#ffffff" })
    .resize(spec.width, spec.height, { fit: "fill" })
    .webp({ quality: QUALITY })
    .toBuffer();
  if (bytes.length > spec.maxBytes)
    throw new Error(
      `${spec.name}이 ${kb(spec.maxBytes)} 를 넘습니다(${kb(bytes.length)}).`,
    );
  return bytes;
}

/** 규격에 맞는 그림이면 그 크기, 아니면 까닭 */
async function pictureSize(
  bytes: Buffer,
): Promise<{ width: number; height: number } | string> {
  const meta = await sharp(bytes)
    .metadata()
    .catch(() => null);
  if (meta?.format !== "webp") return "WebP 가 아닙니다";
  const { width, height } = meta;
  const spec = BANK_PICTURE_SPECS.find(
    (s) => s.width === width && s.height === height,
  );
  if (!spec) return `규격 크기가 아닙니다(${width}×${height})`;
  return bytes.length > spec.maxBytes
    ? `${kb(spec.maxBytes)} 를 넘습니다(${kb(bytes.length)})`
    : { width, height };
}

export interface BankImportPlan {
  /** «중2/1/mid» — 폴더 이름에서 */
  label: string;
  set: ListeningBankSet | null;
  audio: PracticeImportAudio | null;
  clips: PracticeImportClip[];
  /** 열쇠마다 하나 */
  images: {
    key: string;
    sha256: string;
    width: number;
    height: number;
    bytes: Buffer;
  }[];
  contentSha256: string | null;
  refusals: PracticeImportRefusal[];
  warnings: string[];
}

const sha256 = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
const PICTURE_KEY = /^pending\/bank-asset\/([A-Za-z0-9][A-Za-z0-9_-]*)\.png$/;

/** 폴더 이름 «{학년}/{묶음}/{난이도}» → 묶음의 이름. 꼴이 다르면 null */
export function bankFolderName(folder: string): ListeningBankName | null {
  const [label, bank, kind] = path.normalize(folder).split(path.sep).slice(-3);
  const grade = Object.entries(LISTENING_PRACTICE_GRADE_LABELS).find(
    ([, name]) => name === label,
  )?.[0];
  const name = listeningBankNameSchema.safeParse({
    grade,
    bank: Number(bank),
    kind,
  });
  return name.success ? name.data : null;
}

/** 폴더 하나를 읽어 계획을 세운다 — 아무것도 쓰지 않고 DB 를 읽지 않는다 */
export async function planBankSetFolder(input: {
  folder: string;
  /** 규격으로 줄여 둔 그림 폴더 */
  pictures: string;
}): Promise<BankImportPlan> {
  const folder = path.resolve(input.folder);
  const plan: BankImportPlan = {
    label: folder.split(path.sep).slice(-3).join("/"),
    set: null,
    audio: null,
    clips: [],
    images: [],
    contentSha256: null,
    refusals: [],
    warnings: [],
  };
  const refuse = (code: string, message: string) => {
    plan.refusals.push({ code, message });
    return plan;
  };
  const file = (name: string) =>
    readFile(path.join(folder, name)).catch(() => null);

  const written = await file("set.json");
  const audioFound = await file("audio.mp3");
  if (!written || !audioFound)
    return refuse("AUDIO_MISSING", "음성이 아직 없는 묶음입니다.");
  const source = await file("source.json");
  let synthesized: unknown;
  try {
    synthesized = JSON.parse((await file("synthesis.json"))!.toString("utf8"));
  } catch {
    synthesized = null;
  }
  if (
    !source ||
    (synthesized as { sourceSha256?: unknown } | null)?.sourceSha256 !==
      sha256(source)
  )
    refuse(
      "AUDIO_STALE",
      "합성 기록(synthesis.json)이 지금 원고의 것이 아닙니다 — 원고를 고쳤으면 음성을 다시 만든 뒤 싣습니다.",
    );

  let raw: unknown;
  try {
    raw = JSON.parse(written.toString("utf8"));
  } catch {
    return refuse("SET_UNREADABLE", "set.json 을 읽지 못했습니다.");
  }
  const parsed = listeningBankSetSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return refuse(
      "CONTRACT",
      `계약을 지나지 못했습니다(${issue.path.join(".") || "묶음"} — ${issue.message}).`,
    );
  }
  const set = parsed.data;
  const upper = upperCaseIds(set);
  if (upper.length)
    refuse(
      "ID_CASE",
      `묶음의 uuid 는 소문자만 받습니다 — 대문자가 든 자리: ${upper.slice(0, 5).join(", ")}`,
    );
  const name = bankFolderName(folder);
  if (
    name?.grade !== set.grade ||
    name.bank !== set.bank ||
    name.kind !== set.kind
  )
    refuse(
      "FOLDER_MISMATCH",
      `폴더(${plan.label})와 묶음의 이름(${listeningBankTitle(set)})이 다릅니다.`,
    );
  sharedSteps(set, plan.warnings);

  plan.audio = await readSetAudio(
    path.join(folder, "audio.mp3"),
    set.items,
    refuse,
  );
  if (plan.audio) plan.clips = await cutSetClips(plan.audio, set.items, refuse);

  const placed = new Map<string, ListeningPracticeImageRef>();
  for (const ref of practiceImageRefs(set)) {
    const picture = PICTURE_KEY.exec(ref.key)?.[1];
    if (!picture) {
      refuse("IMAGE_KEY", `그림 열쇠가 자산 이름이 아닙니다: ${ref.key}`);
      continue;
    }
    const bytes = await readFile(
      path.join(input.pictures, `${picture}.webp`),
    ).catch(() => null);
    if (!bytes) {
      refuse("IMAGE_MISSING", `그림이 없습니다: ${picture}.webp`);
      continue;
    }
    const size = await pictureSize(bytes);
    if (typeof size === "string") {
      refuse("IMAGE_SPEC", `그림 ${picture}.webp — ${size}.`);
      continue;
    }
    const image = {
      key: `bank/${picture}.webp`,
      sha256: sha256(bytes),
      ...size,
    };
    plan.images.push({ ...image, bytes });
    placed.set(ref.key, image);
  }
  const place = <T extends ListeningPracticeImageRef>(ref: T): T => ({
    ...ref,
    ...placed.get(ref.key),
  });
  plan.set = {
    ...set,
    items: set.items.map((item) => ({
      ...item,
      ...(item.stemImage ? { stemImage: place(item.stemImage) } : {}),
      choices: item.choices.map((choice) =>
        choice.kind === "image"
          ? { ...choice, image: place(choice.image) }
          : choice,
      ),
    })),
  };

  if (plan.audio && !plan.refusals.length)
    plan.contentSha256 = practiceContentSha256({
      set: plan.set,
      audio: [
        {
          placeholder: plan.audio.placeholder,
          playbackSha256: plan.audio.playbackSha256,
        },
      ],
      images: Object.fromEntries(plan.images.map((i) => [i.key, i.sha256])),
      clipRule: PRACTICE_CLIP_RULE,
    });
  return plan;
}

/** 계획을 사람이 읽을 줄로 — 글(대본 · 발문 · 보기)은 찍지 않는다. `state` 를 안 주면 DB 를 읽지 않은 것이다 */
export function describeBankImportPlan(
  plan: BankImportPlan,
  state?: PracticeSetState | null,
): string[] {
  const lines = [`■ ${plan.label}`];
  if (plan.set)
    lines.push(
      `  ${listeningBankTitle(plan.set)} · 세트 ${plan.set.setId} · 문항 ${plan.set.items.length}`,
    );
  if (plan.audio)
    lines.push(
      `  음원 ${(plan.audio.bytes.length / 1024 / 1024).toFixed(1)}MB · ${(plan.audio.durationMs / 1000).toFixed(0)}초 · 문항 구간 ${plan.clips.length}개`,
    );
  lines.push(
    `  그림 ${plan.images.length}장 · ${kb(plan.images.reduce((n, i) => n + i.bytes.length, 0))}`,
  );
  if (state === undefined) lines.push("  판: DB 를 읽지 않았다(--against-db)");
  else if (state === null) lines.push("  판: 새 묶음 → 판 1");
  else {
    lines.push(
      state.contentSha256 === plan.contentSha256
        ? `  판: 그대로(판 ${state.currentVersion})`
        : `  판: 바뀜 → 판 ${state.currentVersion} 에서 새 판(옛 판은 남는다)`,
    );
    if (state.retired) lines.push("  거둔 묶음 → 다시 연다");
  }
  for (const w of plan.warnings) lines.push(`  ⚠ ${w}`);
  for (const r of plan.refusals) lines.push(`  ✗ ${r.code} — ${r.message}`);
  return lines;
}

export interface BankImportResult {
  outcome: PracticeSetPutOutcome;
  version: number;
  images: { inserted: number; existing: number };
}

/** 계획대로 쓴다 — 거절이 하나라도 있으면 아무것도 쓰지 않고 던진다. 차례: 음원 → 그림 → 묶음(한 거래) */
export async function applyBankImportPlan(
  plan: BankImportPlan,
  options: { ownerId: string },
  deps: {
    db: PracticeDatabase;
    audio: PracticeAudioStore;
    images: Pick<BankImageStore, "put">;
    now?: () => Date;
  },
): Promise<BankImportResult> {
  const { set, audio, contentSha256 } = plan;
  if (plan.refusals.length || !set || !audio || !contentSha256)
    throw new Error(
      `거절된 계획은 싣지 않습니다: ${plan.refusals.map((r) => r.code).join(", ") || "계획 불완전"}`,
    );
  const ownerId = practiceId(options.ownerId);
  const now = (deps.now ?? (() => new Date()))();
  const at = now.toISOString();
  const images = { inserted: 0, existing: 0 };
  const state = await readBankSetState(deps.db, set.setId);
  if (state && !state.retired && state.contentSha256 === contentSha256)
    return { outcome: "unchanged", version: state.currentVersion, images };

  const stored = await storeSetAudio(
    { set, audio, clips: plan.clips },
    ownerId,
    deps.audio,
    now,
  );
  for (const image of plan.images)
    images[await deps.images.put(image, { ownerId, now: at })]++;
  const put = await deps.db.transaction((tx) =>
    putBankSetVersion(tx, {
      set: stored.set,
      media: {
        ...stored.media,
        images: Object.fromEntries(
          plan.images.map(({ key, sha256, width, height, bytes }) => [
            key,
            {
              sha256,
              mimeType: BANK_IMAGE_MIME,
              width,
              height,
              bytes: bytes.length,
            },
          ]),
        ),
      },
      contentSha256,
      source: {
        folder: plan.label,
        audioSha256: audio.originalSha256,
        clipRule: PRACTICE_CLIP_RULE,
      },
      importedAt: at,
      importedBy: ownerId,
    }),
  );
  return { ...put, images };
}

/**
 * `/dev/listening-practice` 의 세트 · 음원 · 그림 — 저장소 밖 실제 세트를 읽거나, 없으면 지어낸 세트(D-166).
 *
 * 🔴 개발 서버 전용이다 — 부르는 곳은 `page.dev.tsx` · `route.dev.ts` 뿐이고(운영 빌드는 그 확장자를 모른다),
 *    둘 다 `devPageVisible()` 를 먼저 본다. 세트 · 음원 · 그림을 저장소에 넣지 않는다.
 *
 * 뿌리 `LISTENING_PRACTICE_DEV_ROOT`(예: `/Users/bagsoseon/todays-math-data`) 아래 두 곳을 읽는다.
 *  - 변형본 `listening-variants/{학년}/{해-회}/{low|mid|high}/set.json` — 음원은 같은 폴더의 `audio.mp3`.
 *  - 원본 `listening-original-sets/{학년}/{해-회}/set.json` — 음원은 `listening-originals/{학년}/{해-회}/audio.mp3`,
 *    그림은 세트 폴더의 `images/`(열쇠의 마지막 이름).
 * 폴더 하나만 볼 때는 `LISTENING_PRACTICE_DEV_DIR`(그 폴더의 `set.json` · `audio.mp3`).
 * 세트는 계약(`listeningPracticeSetSchema`)으로 거르고, 못 지난 세트는 까닭과 함께 따로 센다.
 * 🔴 파일은 여기서 지은 표(assetId → 파일 · 그림 열쇠 → 파일)에 든 것만 내 준다 — 요청의 경로로 파일을 찾지 않는다.
 */
import "server-only";

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  LISTENING_PRACTICE_GRADES,
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";

export interface PracticeDevLibrary {
  /** `root` = 저장소 밖 세트 · `fake` = 지어낸 세트 */
  origin: "root" | "fake";
  root: string | null;
  sets: ListeningPracticeSet[];
  /** 세트마다 어디서 왔나(목록 머리에 보인다) */
  labels: Record<string, string>;
  skipped: { file: string; reason: string }[];
  audio: Map<string, string>;
  images: Map<string, string>;
}

const GRADE_DIRS: Record<string, (typeof LISTENING_PRACTICE_GRADES)[number]> = {
  중1: "middle1",
  중2: "middle2",
  중3: "middle3",
  고1: "high1",
  고2: "high2",
  고3: "high3",
};

const dirs = (at: string) =>
  existsSync(at)
    ? readdirSync(at, { withFileTypes: true })
        .filter((d) => d.isDirectory() && !d.name.startsWith("_"))
        .map((d) => d.name)
        .sort()
    : [];

function readSet(
  file: string,
  library: PracticeDevLibrary,
): ListeningPracticeSet | null {
  try {
    const parsed = listeningPracticeSetSchema.safeParse(
      JSON.parse(readFileSync(file, "utf8")),
    );
    if (parsed.success) return parsed.data;
    const issue = parsed.error.issues[0];
    library.skipped.push({
      file,
      reason:
        `${issue?.path.join(".") ?? ""} ${issue?.message ?? "계약을 지나지 못함"}`.trim(),
    });
  } catch (error) {
    library.skipped.push({
      file,
      reason: error instanceof Error ? error.message : "읽지 못함",
    });
  }
  return null;
}

function addSet(
  library: PracticeDevLibrary,
  set: ListeningPracticeSet,
  label: string,
  audioFile: string,
  imageDir: string | null,
) {
  if (library.sets.some((s) => s.setId === set.setId)) {
    library.skipped.push({ file: label, reason: "세트 ID 가 겹침" });
    return;
  }
  library.sets.push(set);
  library.labels[set.setId] = label;
  for (const item of set.items) {
    if (existsSync(audioFile)) library.audio.set(item.audio.assetId, audioFile);
    if (!imageDir) continue;
    const keys = [
      ...(item.stemImage ? [item.stemImage.key] : []),
      ...item.choices.flatMap((c) => (c.kind === "image" ? [c.image.key] : [])),
    ];
    for (const key of keys) {
      const file = path.join(imageDir, path.basename(key));
      if (existsSync(file)) library.images.set(key, file);
    }
  }
}

/** 뿌리 · 폴더를 읽는다. 둘 다 없거나 읽은 세트가 0이면 지어낸 세트. */
export function loadPracticeDevLibrary(env: {
  root?: string;
  dir?: string;
}): PracticeDevLibrary {
  const library: PracticeDevLibrary = {
    origin: "root",
    root: env.root ?? env.dir ?? null,
    sets: [],
    labels: {},
    skipped: [],
    audio: new Map(),
    images: new Map(),
  };
  if (env.dir) {
    const set = readSet(path.join(env.dir, "set.json"), library);
    if (set)
      addSet(
        library,
        set,
        path.basename(env.dir),
        path.join(env.dir, "audio.mp3"),
        path.join(env.dir, "images"),
      );
  }
  if (env.root) {
    const variants = path.join(env.root, "listening-variants");
    for (const grade of dirs(variants).filter((g) => g in GRADE_DIRS))
      for (const round of dirs(path.join(variants, grade)))
        for (const kind of dirs(path.join(variants, grade, round))) {
          const folder = path.join(variants, grade, round, kind);
          if (!existsSync(path.join(folder, "set.json"))) continue;
          const set = readSet(path.join(folder, "set.json"), library);
          if (set)
            addSet(
              library,
              set,
              `변형 ${grade} ${round} ${kind}`,
              path.join(folder, "audio.mp3"),
              path.join(folder, "images"),
            );
        }
    const originals = path.join(env.root, "listening-original-sets");
    for (const grade of dirs(originals).filter((g) => g in GRADE_DIRS))
      for (const round of dirs(path.join(originals, grade))) {
        const folder = path.join(originals, grade, round);
        if (!existsSync(path.join(folder, "set.json"))) continue;
        const set = readSet(path.join(folder, "set.json"), library);
        if (set)
          addSet(
            library,
            set,
            `원본 ${grade} ${round}`,
            path.join(
              env.root,
              "listening-originals",
              grade,
              round,
              "audio.mp3",
            ),
            path.join(folder, "images"),
          );
      }
  }
  if (library.sets.length) return library;
  return { ...fakeLibrary(), skipped: library.skipped };
}

const CACHE_MS = 30_000;
let cached: { at: number; key: string; library: PracticeDevLibrary } | null =
  null;

/**
 * 개발 서버의 환경 변수로 읽은 자료 — 화면과 음원 길이 같은 표를 본다. 30초 동안 붙들어 두므로
 * 새 세트가 생기면 늦어도 30초 뒤 목록에 선다(변형본은 지금도 늘고 있다).
 */
export function practiceDevLibrary(): PracticeDevLibrary {
  const env = {
    root: process.env.LISTENING_PRACTICE_DEV_ROOT || undefined,
    dir: process.env.LISTENING_PRACTICE_DEV_DIR || undefined,
  };
  const key = `${env.root ?? ""}|${env.dir ?? ""}`;
  if (cached && cached.key === key && Date.now() - cached.at < CACHE_MS)
    return cached.library;
  cached = { at: Date.now(), key, library: loadPracticeDevLibrary(env) };
  return cached.library;
}

// ── 지어낸 세트 — 뿌리가 없을 때. 글 · 이름은 모두 지어낸 것이다(기출 글을 옮기지 않는다). ──

const FAKE_SET_ID = "5f0c6a1e-0d4b-4c39-9a51-6b1f0d2a7c01";
export const FAKE_ASSET_ID = "5f0c6a1e-0d4b-4c39-9a51-6b1f0d2a7c0a";
const FAKE_ITEM = (n: number) => `5f0c6a1e-0d4b-4c39-9a51-6b1f0d2a7c1${n}`;
/** 지어낸 음원 — 문장마다 이만큼 소리, 그 뒤 이만큼 쉼 */
const TONE_MS = 1600;
const GAP_MS = 400;

const FAKE_ITEMS: {
  type: string;
  stem: string;
  lines: [string, string, string][];
  choices: string[] | "pictures" | "numbers";
  answer: number;
  stemImage?: boolean;
  /**
   * 앞 문항과 한 담화(고2 · 고3 19 · 20 의 꼴) — 소리 · 문장을 앞 문항 것 그대로 쓴다. 실전에서 한 걸음이 되어 걸음 번호와
   * 문항 번호가 갈린다(실전 음원 주소는 걸음 번호 — 시험이 이 세트로 잰다).
   */
  sameTalk?: true;
}[] = [
  {
    type: "detail",
    stem: "대화를 듣고, 남자가 이번 주말에 할 일로 가장 적절한 것을 고르시오.",
    lines: [
      [
        "W",
        "Leo, what are you going to do this weekend?",
        "레오, 이번 주말에 뭐 할 거야?",
      ],
      [
        "M",
        "I was going to go camping with my family.",
        "가족이랑 캠핑 가려고 했어.",
      ],
      ["W", "Sounds fun. Where are you going?", "재밌겠다. 어디로 가?"],
      [
        "M",
        "Well, we canceled it because of the rain.",
        "음, 비 때문에 취소했어.",
      ],
      [
        "W",
        "That's too bad. Then what will you do?",
        "아쉽다. 그럼 뭐 할 거야?",
      ],
      [
        "M",
        "I'll fix my bike. The chain is broken.",
        "자전거를 고칠 거야. 체인이 끊어졌거든.",
      ],
    ],
    choices: [
      "캠핑 가기",
      "도서관 가기",
      "자전거 고치기",
      "할머니 댁 방문하기",
      "축구 연습하기",
    ],
    answer: 3,
  },
  {
    type: "gist",
    stem: "대화를 듣고, 두 사람이 하는 말의 주제로 가장 적절한 것을 고르시오.",
    lines: [
      [
        "W",
        "Jun, are you ready for the science fair tomorrow?",
        "준, 내일 과학 박람회 준비됐어?",
      ],
      [
        "M",
        "Almost. I still need to print my poster.",
        "거의. 아직 포스터를 뽑아야 해.",
      ],
      [
        "W",
        "The printer in the library is broken today.",
        "오늘 도서관 프린터가 고장 났어.",
      ],
      [
        "M",
        "Then I'll ask my teacher to print it after class.",
        "그럼 수업 끝나고 선생님께 뽑아 달라고 할게.",
      ],
    ],
    choices: [
      "과학 박람회 준비",
      "도서관 이용 시간",
      "새 프린터 구입",
      "숙제 마감일",
      "동아리 회원 모집",
    ],
    answer: 1,
  },
  {
    type: "detail",
    stem: "위 대화를 듣고, 남자가 수업이 끝난 뒤에 할 일로 가장 적절한 것을 고르시오.",
    lines: [],
    choices: [
      "포스터 그리기",
      "도서관 가기",
      "선생님께 부탁하기",
      "프린터 고치기",
      "발표 연습하기",
    ],
    answer: 3,
    sameTalk: true,
  },
  {
    type: "visual",
    stem: "대화를 듣고, 여자가 고른 필통으로 가장 적절한 것을 고르시오.",
    lines: [
      [
        "M",
        "Mina, which pencil case do you like?",
        "미나야, 어떤 필통이 좋아?",
      ],
      ["W", "I like the one with two pockets.", "주머니가 두 개인 게 좋아."],
      ["M", "Do you want the one with stars?", "별무늬 있는 걸로 할래?"],
      ["W", "No, I want the striped one.", "아니, 줄무늬로 할래."],
    ],
    choices: "pictures",
    answer: 4,
  },
  {
    type: "number",
    stem: "다음 표를 보면서 대화를 듣고, 두 사람이 고른 수업을 고르시오.",
    lines: [
      [
        "W",
        "Let's take a class together on Saturday.",
        "토요일에 같이 수업 듣자.",
      ],
      ["M", "Good idea. How about the drawing class?", "좋아. 그림 수업 어때?"],
      [
        "W",
        "It starts too early. I prefer the afternoon.",
        "너무 일찍 시작해. 오후가 좋아.",
      ],
      [
        "M",
        "Then let's take the one at two o'clock.",
        "그럼 두 시 수업으로 하자.",
      ],
    ],
    choices: "numbers",
    answer: 2,
    stemImage: true,
  },
];

function fakeSet(): ListeningPracticeSet {
  let at = 0;
  let talk: {
    start: number;
    end: number;
    sentences: ListeningPracticeSet["items"][number]["sentences"];
  } | null = null;
  const items = FAKE_ITEMS.map((spec, k) => {
    // 앞 문항과 한 담화면 그 소리 · 문장 그대로
    const start = spec.sameTalk && talk ? talk.start : at;
    const sentences =
      spec.sameTalk && talk
        ? talk.sentences
        : spec.lines.map(([speaker, en, ko], index) => {
            const s = at;
            at += TONE_MS;
            const sentence = { index, speaker, en, ko, startMs: s, endMs: at };
            at += GAP_MS;
            return sentence;
          });
    const end = spec.sameTalk && talk ? talk.end : at;
    talk = { start, end, sentences };
    const number = k + 1;
    const choices =
      spec.choices === "pictures"
        ? [1, 2, 3, 4, 5].map((c) => ({
            kind: "image" as const,
            image: {
              key: `dev/fake/q${number}-c${c}.png`,
              width: 320,
              height: 200,
              alt: `${number}번 보기 ${c}`,
            },
          }))
        : spec.choices === "numbers"
          ? ["①", "②", "③", "④", "⑤"].map((text) => ({
              kind: "text" as const,
              text,
            }))
          : spec.choices.map((text) => ({ kind: "text" as const, text }));
    return {
      itemId: FAKE_ITEM(number),
      number,
      type: spec.type,
      stemKo: spec.stem,
      ...(spec.stemImage
        ? {
            stemImage: {
              key: `dev/fake/q${number}-stem.png`,
              width: 640,
              height: 260,
              alt: `${number}번 표`,
            },
          }
        : {}),
      choices,
      answer: spec.answer,
      audio: { assetId: FAKE_ASSET_ID, startMs: start, endMs: end },
      sentences,
    };
  });
  return listeningPracticeSetSchema.parse({
    setId: FAKE_SET_ID,
    grade: "middle2",
    year: 2025,
    round: 1,
    kind: "low",
    approval: LISTENING_SOURCE_APPROVAL_D166,
    items,
  });
}

/** 지어낸 세트만 — 시연의 `?fake=1`(뿌리가 있어도 지어낸 글로 화면을 재고 찍는다 · 짧은 소리라 실전 · 회차 끝까지 금방 간다) */
export function fakePracticeDevLibrary(): PracticeDevLibrary {
  return fakeLibrary();
}

/** 지어낸 세트의 그림 열쇠인가 — 뿌리가 있어도 자리 그림을 내 준다 */
export function isFakePracticeImageKey(key: string): boolean {
  return fakeSet().items.some(
    (i) =>
      i.stemImage?.key === key ||
      i.choices.some((c) => c.kind === "image" && c.image.key === key),
  );
}

function fakeLibrary(): PracticeDevLibrary {
  const set = fakeSet();
  return {
    origin: "fake",
    root: null,
    sets: [set],
    labels: { [set.setId]: "지어낸 세트" },
    skipped: [],
    audio: new Map(),
    images: new Map(),
  };
}

/** 지어낸 음원 — 문장 자리마다 짧은 소리(화자마다 높이가 다르다), 그 밖은 쉼. 16bit 모노 WAV. */
export function fakePracticeWav(): Uint8Array {
  const set = fakeSet();
  const rate = 16_000;
  const endMs = Math.max(...set.items.map((i) => i.audio.endMs)) + 500;
  const samples = Math.ceil((endMs / 1000) * rate);
  const pcm = new Int16Array(samples);
  for (const item of set.items)
    for (const s of item.sentences) {
      const hz = s.speaker === "M" ? 330 : 523;
      const from = Math.floor((s.startMs / 1000) * rate);
      const to = Math.floor((s.endMs / 1000) * rate);
      for (let i = from; i < to; i++) {
        const t = (i - from) / rate;
        const fade = Math.min(1, t / 0.05, (to - i) / rate / 0.05);
        const beat = 0.6 + 0.4 * Math.sin(2 * Math.PI * 3 * t);
        pcm[i] = Math.round(
          9000 * fade * beat * Math.sin(2 * Math.PI * hz * t),
        );
      }
    }
  const bytes = new Uint8Array(44 + pcm.byteLength);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) =>
    [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  bytes.set(new Uint8Array(pcm.buffer), 44);
  return bytes;
}

/** 그림이 아직 없을 때의 빈 틀 — 시안의 «그림 자리»와 같은 말 */
export function placeholderSvg(label: string): string {
  const safe = label.replace(/[<>&"]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><rect width="320" height="200" fill="#f5f9ff"/><rect x="0.5" y="0.5" width="319" height="199" fill="none" stroke="#dde3ec"/><text x="160" y="96" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#596c86">그림 자리</text><text x="160" y="118" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#596c86">${safe}</text></svg>`;
}

/** 파일이 뿌리 안에 있나 — 표가 가리키는 파일도 한 번 더 본다 */
export function insideRoot(file: string, root: string | null): boolean {
  if (!root) return false;
  const relative = path.relative(path.resolve(root), path.resolve(file));
  return !!relative && !relative.startsWith("..") && !path.isAbsolute(relative);
}

export function fileSize(file: string): number {
  return statSync(file).size;
}

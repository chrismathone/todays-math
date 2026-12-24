/**
 * 새 원작을 운영 문제은행과 견준다. **읽기 전용 거래**에서만 돈다.
 *   npx tsx --conditions=react-server --env-file=<env> scripts/qa/high-items/compare-live.ts <결과.json>
 *
 * 같은 과목(공통수학1)의 모든 행을 승인 · 잠금 · 검수 상태와 관계없이 읽는다. 회복한 행도 들어 있다.
 * 중2 · 중3과 다른 고등 과목에서는 같은 발문만 찾는다. 결과에는 운영 문항의 번호만 적고 본문은 적지 않는다.
 */
import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { highCourseFamilies } from "@/lib/examStudy/families/high/course";
import { COURSE_EDITIONS } from "./adoption/manifest";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";
import { readOnly, safeCode } from "../../db/problem-actual-format";
import { renamed, skeleton, textKey, wording } from "./shape";

type Live = {
  id: string;
  code: string | null;
  externalId: string | null;
  source: string;
  section: string;
  content: string;
  open: boolean;
};
const index = (rows: readonly Live[], key: (s: string) => string) => {
  const map = new Map<string, Live[]>();
  for (const r of rows) {
    const k = key(r.content);
    const list = map.get(k);
    if (list) list.push(r);
    else map.set(k, [r]);
  }
  return map;
};

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("결과를 적을 파일을 적는다");
  // `--edition common2`: 그 과목의 등록부와 그 과목의 행을 견준다. 없으면 공통수학1 의 공개한 판이다.
  const at = process.argv.indexOf("--edition");
  const own = at < 0 ? undefined : COURSE_EDITIONS[process.argv[at + 1]!];
  if (at >= 0 && !own) throw new Error(`모르는 판: ${process.argv[at + 1]}`);
  const grade = own?.course ?? "공통수학1";
  const families = own ? highCourseFamilies(own.course) : highItemFamilies();
  const items = families.flatMap((f) => {
    const size = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
    return Array.from({ length: size }, (_, v) => ({
      key: `${f.id}#${v}`,
      family: f.id,
      section: highLesson(f.high.lesson).section,
      content: f.generate(0, v).content,
    }));
  });
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  try {
    const { course, elsewhere, revision } = await readOnly(
      client,
      async (tx) => {
        await tx.$executeRaw`SET LOCAL statement_timeout = '60s'`;
        const course = await tx.$queryRaw<Live[]>`
          SELECT p.id::text AS id, p.problem_code AS code, p.external_id AS "externalId",
            p.source::text AS source, u.section, p.content,
            (p.review_status = 'approved' AND p.direct_use_allowed) AS open
          FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
          WHERE u.grade = ${grade}`;
        // 곱셈 공식과 인수분해는 중3에서도 나온다. 중3과 다른 고등 과목의 발문도 같은 열쇠로 견준다.
        const others = await tx.$queryRaw<Live[]>`
          SELECT p.id::text AS id, p.problem_code AS code, p.external_id AS "externalId",
            p.source::text AS source, u.grade AS section, split_part(p.content, E'\n①', 1) AS content,
            (p.review_status = 'approved' AND p.direct_use_allowed) AS open
          FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
          WHERE u.grade <> ${grade} AND (u.grade !~ '^[초중]' OR u.grade IN ('중2', '중3'))`;
        const mine = new Map(items.map((i) => [textKey(i.content), i.key]));
        const elsewhere = others.flatMap((r) => {
          const item = mine.get(textKey(r.content));
          return item
            ? [{ item, id: r.id, code: r.code, grade: r.section, open: r.open }]
            : [];
        });
        const [revision] = await tx.$queryRaw<{ v: string }[]>`
          SELECT format_version AS v FROM public.bank_read_revision WHERE id = 1`;
        return { course, elsewhere, revision };
      },
    );
    const sections = new Set(items.map((i) => i.section));
    const same = course.filter((r) => sections.has(r.section));
    const report: Record<string, unknown> = {
      at: new Date().toISOString(),
      formatVersion: revision?.v ?? null,
      newItems: items.length,
      liveCourseRows: course.length,
      liveSameLessonRows: same.length,
      liveSameLessonOpen: same.filter((r) => r.open).length,
      liveBySource: Object.fromEntries(
        [...new Set(same.map((r) => r.source))].map((s) => [
          s,
          same.filter((r) => r.source === s).length,
        ]),
      ),
      sameTextInOtherGrades: elsewhere,
    };
    for (const [name, key] of [
      ["sameText", textKey],
      ["sameSkeleton", skeleton],
      ["sameRenamed", renamed],
      ["sameWording", wording],
    ] as const) {
      const live = index(course, key);
      report[name] = items.flatMap((i) => {
        const hits = live.get(key(i.content));
        return hits
          ? [
              {
                item: i.key,
                live: hits.map((h) => ({
                  id: h.id,
                  code: h.code,
                  externalId: h.externalId,
                  source: h.source,
                  open: h.open,
                  sameLesson: h.section === i.section,
                })),
              },
            ]
          : [];
      });
    }
    writeFileSync(out, JSON.stringify(report, null, 1) + "\n");
    const size = (name: string) => (report[name] as unknown[]).length;
    const kinds = (name: string) => [
      ...new Set(
        (report[name] as { item: string }[]).map((r) => r.item.split("#")[0]),
      ),
    ];
    console.log(
      JSON.stringify(
        {
          ...report,
          sameText: size("sameText"),
          sameSkeleton: size("sameSkeleton"),
          sameRenamed: size("sameRenamed"),
          sameWording: size("sameWording"),
          skeletonFamilies: kinds("sameSkeleton"),
          renamedFamilies: kinds("sameRenamed"),
          wordingFamilies: kinds("sameWording").length,
        },
        null,
        1,
      ),
    );
  } finally {
    await client.$disconnect();
  }
}
main().catch((e: unknown) => {
  // 접속 정보나 문항 글이 오류 문장에 섞일 수 있어 코드만 남긴다.
  console.error(safeCode(e));
  process.exitCode = 1;
});

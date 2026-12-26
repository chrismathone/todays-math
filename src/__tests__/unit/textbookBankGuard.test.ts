// @vitest-environment node
/**
 * 교재가 문제 표를 읽는 질의는 전부 한 조건(`TEXTBOOK_BANK_ROW_SQL` · `TEXTBOOK_BANK_PROBLEM_SQL`)을 쓴다 — 전수 가드.
 *
 * 원장님 2026-12-17: 교재에는 «우리 엔진» 문항만. 조건은 `src/lib/textbook/server/bankSource.ts` 한 곳에 있다.
 * 교훈 2026-10-07 «가드를 화면마다 손으로 달았더니 여덟 장이 빠져 있었다» — 판정 함수를 시험하는 것과
 * «그 함수를 안 부른 질의»를 세는 것은 다른 일이다. 그래서 `src/lib/textbook` · `src/app/api/textbook` 아래의
 * 글자 그대로의 SQL 을 전부 읽어, 문제 표(`problem`)를 읽는데 이 조건이 없는 질의를 센다.
 * 고르기가 아닌 읽기(잠금 · 등록 · 이미 실린 배치의 정체 · 강의 확인 문제 · 시험지 다시 출제)는 까닭과 함께 허용 목록에 둔다.
 * 허용 목록의 줄이 더는 아무 질의와도 맞지 않으면 그것도 운다(죽은 줄은 가드가 아니다).
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOTS = ["src/lib/textbook", "src/app/api/textbook"];
const GUARDS = ["TEXTBOOK_BANK_ROW_SQL", "TEXTBOOK_BANK_PROBLEM_SQL"];
/** 문제 표를 읽는 자리(스키마 머리 `public.` · `"public".` 를 붙여도) — `"textbook_problem_snapshot"` 같은 다른 표는 안 걸린다 */
const READS_PROBLEM =
  /\b(?:FROM|JOIN)\s+(?:"?public"?\s*\.\s*)?"?problem"?(?![\w"])/i;
/** Prisma 모델로 문제 표를 읽는 자리 — 교재는 지금 원시 SQL 만 쓴다. 생기면 조건을 한 곳으로 모을 길부터 찾는다 */
const PRISMA_PROBLEM = /\.problem\.(?:find\w*|count|aggregate|groupBy)\s*\(/;

/** 고르기가 아닌 읽기 — 파일 · 그 질의에만 있는 글 · 까닭 */
const ALLOWED: Array<{ file: string; marker: string; reason: string }> = [
  {
    file: "src/lib/textbook/server/items.ts",
    marker: "AND ${HAND_REGISTERED_SQL} AND",
    reason:
      "loadHandRegisteredIds — 패키지 가져오기가 «은행 문항» 주장 가운데 손으로 등록한 꼴인지만 본다(그 배치는 잇지 않은 배치로 싣는다, 원장님 «직접 쓴 원고 문항의 등록은 그대로»). 잇지 않는다",
  },
  {
    file: "src/lib/textbook/server/items.ts",
    marker: "AND ${NON_LECTURE_PROBLEM_SQL}",
    reason:
      "loadLinkedProblemRows — «없는 문항»과 «엔진이 아닌 문항»을 가르고(담기 · 다시 캡처 · 연결 · 가져오기), 등록 직후의 확인과 내가 등록한 후보의 연결에 쓴다. 새로 고르는 것이 아니다",
  },
  {
    file: "src/lib/textbook/server/itemLink.ts",
    marker: '"user_id" = $2::uuid AND ${HAND_REGISTERED_SQL}',
    reason:
      "연결 — 이 배치에서 내가 «새 문항으로 등록»한 후보인지만 본다(원고에서 직접 쓴 문항은 엔진이 아니어도 잇는다, 원장님 2026-12-17)",
  },
  {
    file: "src/lib/textbook/server/itemRegister.ts",
    marker: `"review_status" = 'pending'`,
    reason:
      "배치를 은행에 등록하기 전에 내가 올린 검수 대기 후보가 있는지만 본다",
  },
  {
    file: "src/lib/textbook/server/quickCreate.ts",
    marker:
      'SELECT "id" FROM "problem" WHERE "id" IN ${uuidList("$1")} FOR SHARE',
    reason:
      "담기 직전의 잠금 — 강의 확인 문제까지 함께 잠그고, 일반 문항의 자격은 바로 뒤 loadProblemRows(엔진 조건)가 다시 본다",
  },
  {
    file: "src/lib/textbook/server/reissue.ts",
    marker: `LEFT JOIN "problem" p ON p."id" = s."problem_id"`,
    reason:
      "발행본의 배치로 시험지를 다시 출제한다 — 교재가 은행에서 고르는 길이 아니라 학습지 · 시험지 출제 쪽이다",
  },
  {
    file: "src/lib/textbook/server/quickCreate/dailyTestLink.ts",
    marker: `ORDER BY s."round", i."position"`,
    reason:
      "일일테스트 연계 — 차시의 미리 만든 시험지 문항과 그 유형만 읽는다(교재 후보에서 빼고 유형을 안다). 고르기는 엔진 조건이 든 appendProblemStages 질의가 한다",
  },
  {
    file: "src/lib/textbook/server/quickCreate/dailyTestLink.ts",
    marker: `JOIN "problem" q ON q."question_group_key" = p."question_group_key"`,
    reason:
      "일일테스트 연계 — 시험지 문항과 같은 문항의 다른 형식을 교재 후보에서 빼려고 id 만 읽는다. 더하는 것이 아니라 빼는 목록이다",
  },
  {
    file: "src/lib/textbook/server/lectureChecks.ts",
    marker: `p.external_id LIKE 'lecture:%'`,
    reason:
      "강의 확인 문제의 교재 고정 픽(원장님 필수 지시 2026-12-12) — 은행 고르기 조건과 따로 간다",
  },
];

/** 주석 · 따옴표 글 · 템플릿 글을 갈라 읽는 작은 어휘 분석기. 템플릿 안의 `${}` 는 바깥 템플릿의 글에 넣는다 */
function sqlLiterals(source: string): { text: string; code: string } {
  const literals: string[] = [];
  let code = "";
  let i = 0;
  const readTemplate = (): string => {
    // source[i] === "`"
    let out = "`";
    i++;
    while (i < source.length) {
      const c = source[i]!;
      if (c === "\\") {
        out += source.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (c === "`") {
        out += c;
        i++;
        return out;
      }
      if (c === "$" && source[i + 1] === "{") {
        out += "${";
        i += 2;
        let depth = 1;
        while (i < source.length && depth > 0) {
          const d = source[i]!;
          if (d === "`") {
            out += readTemplate();
            continue;
          }
          if (d === '"' || d === "'") {
            out += readQuoted(d);
            continue;
          }
          if (d === "{") depth++;
          if (d === "}") depth--;
          out += d;
          i++;
        }
        continue;
      }
      out += c;
      i++;
    }
    return out;
  };
  const readQuoted = (quote: string): string => {
    let out = quote;
    i++;
    while (i < source.length) {
      const c = source[i]!;
      if (c === "\\") {
        out += source.slice(i, i + 2);
        i += 2;
        continue;
      }
      out += c;
      i++;
      if (c === quote || c === "\n") break;
    }
    return out;
  };
  while (i < source.length) {
    const c = source[i]!;
    if (c === "/" && source[i + 1] === "/") {
      const end = source.indexOf("\n", i);
      i = end < 0 ? source.length : end;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      i = end < 0 ? source.length : end + 2;
      continue;
    }
    if (c === "`") {
      const text = readTemplate();
      literals.push(text);
      code += "``";
      continue;
    }
    if (c === '"' || c === "'") {
      literals.push(readQuoted(c));
      code += '""';
      continue;
    }
    code += c;
    i++;
  }
  return { text: literals.join("\u0000"), code };
}

function literalsOf(source: string): string[] {
  return sqlLiterals(source).text.split("\u0000");
}

function sourceFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

interface Finding {
  file: string;
  literal: string;
}

function audit(files: Array<{ file: string; source: string }>) {
  const unguarded: Finding[] = [];
  const prisma: string[] = [];
  const used = new Map<(typeof ALLOWED)[number], number>(
    ALLOWED.map((entry) => [entry, 0]),
  );
  for (const { file, source } of files) {
    const { code } = sqlLiterals(source);
    if (PRISMA_PROBLEM.test(code)) prisma.push(file);
    for (const literal of literalsOf(source)) {
      if (!READS_PROBLEM.test(literal)) continue;
      if (GUARDS.some((guard) => literal.includes(guard))) continue;
      const allowed = ALLOWED.filter(
        (entry) => entry.file === file && literal.includes(entry.marker),
      );
      if (allowed.length === 1) {
        used.set(allowed[0]!, used.get(allowed[0]!)! + 1);
        continue;
      }
      unguarded.push({ file, literal: literal.slice(0, 160) });
    }
  }
  return { unguarded, prisma, used };
}

const repoFiles = () =>
  ROOTS.flatMap((root) => sourceFiles(root)).map((file) => ({
    file: file.split(path.sep).join("/"),
    source: readFileSync(file, "utf8"),
  }));

describe("교재가 문제 표를 읽는 질의는 한 조건만 쓴다 — 전수", () => {
  it("허용 목록 밖에서 조건 없이 문제 표를 읽는 질의가 없다", () => {
    const files = repoFiles();
    expect(files.length).toBeGreaterThan(50);
    const { unguarded, prisma } = audit(files);
    expect(unguarded).toEqual([]);
    expect(prisma).toEqual([]);
  });

  it("허용 목록의 줄은 각각 정확히 한 질의에만 맞는다 — 죽은 줄을 남기지 않는다", () => {
    const { used } = audit(repoFiles());
    expect(
      [...used].map(([entry, count]) => [entry.file, entry.marker, count]),
    ).toEqual(ALLOWED.map((entry) => [entry.file, entry.marker, 1]));
  });

  it("조건을 쓰는 질의가 교재의 고르기 자리마다 실제로 있다(분모가 0 이 아니다)", () => {
    const guarded = repoFiles().flatMap(({ file, source }) =>
      literalsOf(source)
        .filter(
          (literal) =>
            READS_PROBLEM.test(literal) &&
            GUARDS.some((guard) => literal.includes(guard)),
        )
        .map(() => file),
    );
    expect(new Set(guarded)).toEqual(
      new Set([
        "src/lib/textbook/server/items.ts",
        "src/lib/textbook/server/quickCreate.ts",
        "src/lib/textbook/server/quickCreate/availability.ts",
        "src/lib/textbook/server/quickCreate/indexes.ts",
        "src/lib/textbook/server/quickCreate/problemStages.ts",
      ]),
    );
  });
});

describe("가드가 무는가 — 합성 원천으로", () => {
  const file = "src/lib/textbook/server/new.ts";
  const run = (source: string) => audit([{ file, source }]);

  it("조건 없는 새 질의를 잡는다 — 주석 속 백틱 · 따옴표 SQL · JOIN 까지", () => {
    const source = [
      "// 주석의 `코드` 표기는 글이 아니다 — `FROM problem` 이라 적혀 있어도",
      '/* 여러 줄 주석 `FROM "problem"` */',
      'const a = await sql.query(`SELECT p.id FROM "problem" p WHERE p.unit_id = $1`);',
      "const b = await sql.query('SELECT id FROM problem WHERE id = $1');",
      'const c = `SELECT 1 FROM "unit" u JOIN "problem" p ON p.unit_id = u.id`;',
      "const d = `SELECT p.id FROM public.problem p WHERE p.unit_id = $1`;",
      'const e = `SELECT 1 FROM "unit" u JOIN "public"."problem" p ON p.unit_id = u.id`;',
      'const f = `SELECT 1 FROM public."problem" p`;',
    ].join("\n");
    expect(run(source).unguarded.map((f) => f.literal)).toEqual([
      '`SELECT p.id FROM "problem" p WHERE p.unit_id = $1`',
      "'SELECT id FROM problem WHERE id = $1'",
      '`SELECT 1 FROM "unit" u JOIN "problem" p ON p.unit_id = u.id`',
      "`SELECT p.id FROM public.problem p WHERE p.unit_id = $1`",
      '`SELECT 1 FROM "unit" u JOIN "public"."problem" p ON p.unit_id = u.id`',
      '`SELECT 1 FROM public."problem" p`',
    ]);
  });

  it("조건을 쓴 질의 · 다른 표 · 문제 블록 글자는 지나간다", () => {
    const source = [
      'const a = `SELECT "id" FROM "problem" p WHERE ${TEXTBOOK_BANK_ROW_SQL}`;',
      'const b = `SELECT 1 FROM "problem" p WHERE p.id IN ${uuidList("$1")} AND ${TEXTBOOK_BANK_PROBLEM_SQL}`;',
      'const c = `SELECT 1 FROM "textbook_problem_snapshot" s`;',
      'const d = `SELECT 1 FROM public.problem_metadata m JOIN "public"."problem_family" f ON true`;',
      'if (block.kind === "problem") {}',
    ].join("\n");
    expect(run(source).unguarded).toEqual([]);
  });

  it("손으로 쓴 엔진 조건은 조건으로 치지 않는다 — 한 곳의 상수만 인정한다", () => {
    const source =
      "const a = `SELECT 1 FROM \"problem\" p WHERE p.external_id LIKE 'engine-%' AND ${NON_LECTURE_ROW_SQL}`;";
    expect(run(source).unguarded).toHaveLength(1);
  });

  it("Prisma 모델로 문제 표를 읽는 자리를 잡는다", () => {
    expect(run("await prisma.problem.findMany({ where: {} });").prisma).toEqual(
      [file],
    );
    expect(run("// prisma.problem.findMany(").prisma).toEqual([]);
  });
});

/**
 * 기출분석 라우트 시험용 메모리 DB — Prisma 의 `mathlab*` 표 몇 개를 흉내 낸다(운영 · 공유 DB 에 닿지 않는다).
 * 라우트가 쓰는 질의 모양만 안다: 같음 · in · not · lt · startsWith · contains · OR · AND · 관계 some/none,
 * select/include 의 관계(orderBy createdAt · take · where), 트랜잭션(실패하면 되돌림).
 */
type Row = Record<string, unknown>;
type Where = Record<string, unknown>;

export type FakeTables = {
  paper: Row[];
  analysis: Row[];
  extension: Row[];
  correction: Row[];
  school: Row[];
  user: Row[];
  /** 총평 갈래(ea-commentary) — 학원 이름 · 네이버 복사 기록. 없으면 빈 표 */
  branch?: Row[];
  articleCopy?: Row[];
};

let seq = 0;
const cuid = (p: string) => `${p}${(++seq).toString(36).padStart(6, "0")}`;
const clone = <T>(v: T): T => structuredClone(v);

function cmp(
  value: unknown,
  cond: unknown,
  rel: (key: string) => Row[],
): boolean {
  if (
    cond === null ||
    typeof cond !== "object" ||
    cond instanceof Date ||
    Array.isArray(cond)
  )
    return eq(value, cond);
  const c = cond as Record<string, unknown>;
  return Object.entries(c).every(([op, arg]) => {
    switch (op) {
      case "equals":
        return eq(value, arg);
      case "in":
        return (arg as unknown[]).some((a) => eq(value, a));
      case "not":
        return arg !== null && typeof arg === "object" && !(arg instanceof Date)
          ? !cmp(value, arg, rel)
          : !eq(value, arg);
      case "lt":
        return value instanceof Date && arg instanceof Date
          ? value < arg
          : (value as number) < (arg as number);
      case "startsWith":
        return typeof value === "string" && value.startsWith(arg as string);
      case "contains":
        return (
          typeof value === "string" &&
          (c.mode === "insensitive"
            ? value.toLowerCase().includes(String(arg).toLowerCase())
            : value.includes(String(arg)))
        );
      case "mode":
        return true;
      default:
        throw new Error(`fake db: 모르는 조건 ${op}`);
    }
  });
}
const eq = (a: unknown, b: unknown) =>
  a instanceof Date && b instanceof Date
    ? a.getTime() === b.getTime()
    : a === b;

export function createFakeDb(t: FakeTables) {
  t.branch ??= [];
  t.articleCopy ??= [];
  const relations: Record<
    string,
    Record<string, (row: Row) => Row[] | Row | null>
  > = {
    paper: {
      teacher: (r) => t.user.find((u) => u.id === r.teacherId) ?? null,
      analyses: (r) => t.analysis.filter((a) => a.examPaperId === r.id),
      school: (r) => t.school.find((s) => s.id === r.schoolId) ?? null,
    },
    analysis: {
      extensions: (r) => t.extension.filter((e) => e.analysisId === r.id),
      analyzedByUser: (r) => t.user.find((u) => u.id === r.analyzedBy) ?? null,
      examPaper: (r) => t.paper.find((p) => p.id === r.examPaperId) ?? null,
    },
    extension: {},
    correction: {},
    school: {},
    user: {},
    branch: {},
    articleCopy: {},
  };
  const childTable: Record<string, keyof FakeTables> = {
    analyses: "analysis",
    extensions: "extension",
    teacher: "user",
    analyzedByUser: "user",
    school: "school",
    examPaper: "paper",
  };

  function matches(
    table: keyof FakeTables,
    row: Row,
    where: Where | undefined,
  ): boolean {
    if (!where) return true;
    return Object.entries(where).every(([key, cond]) => {
      if (cond === undefined) return true;
      if (key === "OR")
        return (cond as Where[]).some((w) => matches(table, row, w));
      if (key === "AND")
        return (cond as Where[]).every((w) => matches(table, row, w));
      // 겹친 유일 열쇠(`analysisId_agentType: { analysisId, agentType }`) — 칸 이름이 아니면 펼쳐 맞춘다
      if (
        key.includes("_") &&
        !(key in row) &&
        cond &&
        typeof cond === "object" &&
        !Array.isArray(cond) &&
        !(cond instanceof Date)
      )
        return matches(table, row, cond as Where);
      const rel = relations[table]![key];
      if (rel) {
        const kids = rel(row);
        const list = Array.isArray(kids) ? kids : kids ? [kids] : [];
        const c = cond as Record<string, Where>;
        const sub = childTable[key]!;
        if (c.some) return list.some((k) => matches(sub, k, c.some));
        if (c.none) return !list.some((k) => matches(sub, k, c.none));
        throw new Error(`fake db: 관계 조건 ${key}`);
      }
      return cmp(row[key], cond, () => []);
    });
  }

  function shape(table: keyof FakeTables, row: Row, args: Row = {}): Row {
    const spec = (args.select ?? args.include) as Row | undefined;
    const out: Row = args.select ? {} : clone(row);
    if (!spec) return out;
    for (const [key, val] of Object.entries(spec)) {
      if (!val) continue;
      const rel = relations[table]![key];
      if (!rel) {
        out[key] = clone(row[key]);
        continue;
      }
      const sub = childTable[key]!;
      const kids = rel(row);
      const opts = (val === true ? {} : val) as {
        where?: Where;
        orderBy?: Row;
        take?: number;
        select?: Row;
        include?: Row;
      };
      if (Array.isArray(kids)) {
        let list = kids.filter((k) => matches(sub, k, opts.where));
        if (opts.orderBy) list = order(list, opts.orderBy);
        if (opts.take) list = list.slice(0, opts.take);
        out[key] = list.map((k) => shape(sub, k, opts));
      } else out[key] = kids ? shape(sub, kids, opts) : null;
    }
    return out;
  }

  function order(list: Row[], orderBy: Row | Row[]): Row[] {
    const keys = (Array.isArray(orderBy) ? orderBy : [orderBy]).flatMap((o) =>
      Object.entries(o),
    );
    return [...list].sort((a, b) => {
      for (const [k, dir] of keys) {
        const av =
          a[k] instanceof Date
            ? (a[k] as Date).getTime()
            : (a[k] as string | number);
        const bv =
          b[k] instanceof Date
            ? (b[k] as Date).getTime()
            : (b[k] as string | number);
        if (av === bv) continue;
        return (av < bv ? -1 : 1) * (dir === "desc" ? -1 : 1);
      }
      return 0;
    });
  }

  function model(table: keyof FakeTables, prefix: string) {
    const rows = () => t[table]!;
    const find = (
      args: {
        where?: Where;
        orderBy?: Row;
        skip?: number;
        take?: number;
        distinct?: string[];
      } = {},
    ) => {
      let list = rows().filter((r) => matches(table, r, args.where));
      if (args.orderBy) list = order(list, args.orderBy);
      if (args.distinct) {
        const seen = new Set<string>();
        list = list.filter((r) => {
          const k = args.distinct!.map((d) => String(r[d])).join("|");
          return seen.has(k) ? false : (seen.add(k), true);
        });
      }
      if (args.skip) list = list.slice(args.skip);
      if (args.take) list = list.slice(0, args.take);
      return list;
    };
    const apply = (row: Row, data: Row) => {
      for (const [k, v] of Object.entries(data)) {
        if (v === undefined) continue;
        if (v && typeof v === "object" && "increment" in (v as Row))
          row[k] = (row[k] as number) + ((v as Row).increment as number);
        else row[k] = clone(v);
      }
      if ("updatedAt" in row) row.updatedAt = new Date();
    };
    return {
      findMany: async (args: Row = {}) =>
        find(args).map((r) => shape(table, r, args)),
      findFirst: async (args: Row = {}) => {
        const r = find(args)[0];
        return r ? shape(table, r, args) : null;
      },
      findUnique: async (args: { where: Where } & Row) => {
        const r = rows().find((x) => matches(table, x, args.where));
        return r ? shape(table, r, args) : null;
      },
      findUniqueOrThrow: async (args: { where: Where } & Row) => {
        const r = rows().find((x) => matches(table, x, args.where));
        if (!r) throw new Error("not found");
        return shape(table, r, args);
      },
      count: async (args: Row = {}) => find(args).length,
      create: async (args: { data: Row } & Row) => {
        const now = new Date();
        const row: Row = {
          id: cuid(prefix),
          createdAt: now,
          ...clone(args.data),
        };
        if (table === "paper") {
          row.updatedAt = now;
          row.status ??= "PENDING";
          row.analysisStep ??= 0;
          row.errorMessage ??= null;
          row.schoolId ??= null;
          row.examStats ??= null;
          row.unit ??= null;
          row.category ??= null;
        }
        if (
          table === "analysis" &&
          !t.paper.some((p) => p.id === row.examPaperId)
        )
          throw new Error("fake db: 외래 키");
        rows().push(row);
        return shape(table, row, args);
      },
      createMany: async (args: { data: Row[] }) => {
        for (const d of args.data)
          rows().push({ id: cuid(prefix), createdAt: new Date(), ...clone(d) });
        return { count: args.data.length };
      },
      update: async (args: { where: Where; data: Row } & Row) => {
        const row = rows().find((x) => matches(table, x, args.where));
        if (!row) throw new Error("fake db: 고칠 행이 없다");
        apply(row, args.data);
        return shape(table, row, args);
      },
      upsert: async (
        args: { where: Where; create: Row; update: Row } & Row,
      ) => {
        const row = rows().find((x) => matches(table, x, args.where));
        if (row) {
          apply(row, args.update);
          return shape(table, row, args);
        }
        const created: Row = {
          id: cuid(prefix),
          createdAt: new Date(),
          ...clone(args.create),
        };
        rows().push(created);
        return shape(table, created, args);
      },
      updateMany: async (args: { where: Where; data: Row }) => {
        const list = rows().filter((x) => matches(table, x, args.where));
        for (const row of list) apply(row, args.data);
        return { count: list.length };
      },
      delete: async (args: { where: Where }) => {
        const i = rows().findIndex((x) => matches(table, x, args.where));
        if (i < 0) throw new Error("fake db: 지울 행이 없다");
        const [row] = rows().splice(i, 1);
        if (table === "paper") cascadePaper(row!.id as string);
        return row;
      },
      deleteMany: async (args: { where: Where }) => {
        const keep = rows().filter((x) => !matches(table, x, args.where));
        const gone = rows().filter((x) => matches(table, x, args.where));
        t[table] = keep;
        if (table === "analysis")
          for (const a of gone)
            t.extension = t.extension.filter((e) => e.analysisId !== a.id);
        return { count: gone.length };
      },
    };
  }
  function cascadePaper(paperId: string) {
    const ids = new Set(
      t.analysis.filter((a) => a.examPaperId === paperId).map((a) => a.id),
    );
    t.analysis = t.analysis.filter((a) => a.examPaperId !== paperId);
    t.extension = t.extension.filter((e) => !ids.has(e.analysisId));
  }

  const client = {
    mathlabExamPaper: model("paper", "p"),
    mathlabExamAnalysis: model("analysis", "a"),
    mathlabExamAnalysisExtension: model("extension", "e"),
    mathlabMetadataCorrectionLog: model("correction", "c"),
    mathlabSchool: model("school", "s"),
    mathlabArticleCopyEvent: model("articleCopy", "k"),
    branch: model("branch", "b"),
    mathlabExamPromptTemplate: { findFirst: async () => null },
    mathlabExamErrorPattern: { findMany: async () => [] },
    mathlabExamQuestionReference: { findMany: async () => [] },
    $queryRaw: async () => [],
    // 둘째 인자(격리 수준 등)는 받지 않는다 — 메모리 DB 는 한 번에 하나라 뜻이 없다
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const snapshot = clone(t);
      try {
        return await fn(client);
      } catch (error) {
        Object.assign(t, snapshot);
        throw error;
      }
    },
  };
  return client;
}

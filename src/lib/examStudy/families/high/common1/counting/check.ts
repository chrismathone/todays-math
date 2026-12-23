/**
 * 경우의 수 차시의 검산 도구. 인쇄된 발문의 글만 읽고 저작 쪽 도구(`kit.ts`)를 가져오지 않는다.
 *
 * 순열 · 조합의 공식을 쓰지 않는다. 줄 세우기, 뽑기, 나누기를 모두 실제로 늘어놓고 발문의 조건을 하나씩
 * 대어 센다. 너무 커서 늘어놓을 수 없는 문항은 만들지 않는다(`LIMIT`).
 */
import { int as intOf, need } from "../../check";

export { need };
/** 한 문항에서 늘어놓는 경우의 수의 상한 */
const LIMIT = 4_000_000;
let budget = 0;
const spend = (k = 1) => {
  budget += k;
  if (budget > LIMIT) {
    budget = 0;
    throw Error("늘어놓을 경우가 너무 많습니다.");
  }
};
/** 검산 하나를 시작할 때 센 수를 비운다. */
export const fresh = () => {
  budget = 0;
};
/** 발문의 자리에서 읽은 정수 */
export const int = (s: string) => intOf(s.replace(/\\,/g, ""));
/** `$1$, $2$, $3$`처럼 늘어놓은 수 */
export const ints = (s: string) =>
  [...s.matchAll(/-?\d+/g)].map((m) => Number(m[0]));
export const range = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/** 서로 다른 것 가운데 r개를 뽑아 한 줄로 늘어놓은 것 전부 */
export function lines<T>(items: readonly T[], r = items.length): T[][] {
  const out: T[][] = [];
  const used = items.map(() => false);
  const cur: T[] = [];
  const go = () => {
    if (cur.length === r) {
      spend();
      out.push([...cur]);
      return;
    }
    items.forEach((it, i) => {
      if (used[i]) return;
      used[i] = true;
      cur.push(it);
      go();
      cur.pop();
      used[i] = false;
    });
  };
  go();
  return out;
}
/** 서로 다른 것 가운데 k개를 뽑은 묶음 전부(차례 없이, 앞의 것부터) */
export function picks<T>(items: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const cur: T[] = [];
  const go = (from: number) => {
    if (cur.length === k) {
      spend();
      out.push([...cur]);
      return;
    }
    for (let i = from; i < items.length; i++) {
      cur.push(items[i]);
      go(i + 1);
      cur.pop();
    }
  };
  go(0);
  return out;
}
/** 자리마다 고를 수 있는 것의 목록에서 하나씩 고른 것 전부 */
export function tuples<T>(choices: readonly (readonly T[])[]): T[][] {
  let out: T[][] = [[]];
  for (const list of choices) {
    const next: T[][] = [];
    for (const t of out)
      for (const v of list) {
        spend();
        next.push([...t, v]);
      }
    out = next;
  }
  return out;
}
/** 부분집합 전부 */
export function subsets<T>(items: readonly T[]): T[][] {
  return tuples(items.map(() => [false, true])).map((mask) =>
    items.filter((_, i) => mask[i]),
  );
}
export const count = <T>(list: readonly T[], ok: (t: T) => boolean) =>
  list.reduce((s, t) => s + (ok(t) ? 1 : 0), 0);
/** 서로 다른 것만 센다(열쇠로 가른다). */
export const kinds = <T>(list: readonly T[], key: (t: T) => string) =>
  new Set(list.map(key)).size;
/**
 * 사람(또는 물건)마다 조의 번호를 붙인 것 전부에서, 조의 크기가 sizes와 같은 나눔을 읽는다.
 * labelled가 false이면 조의 이름이 없으므로 조들의 묶음이 같은 것은 하나로 센다.
 */
export function groupings(
  people: readonly string[],
  sizes: readonly number[],
  labelled: boolean,
): string[][][] {
  const out = new Map<string, string[][]>();
  for (const t of tuples(people.map(() => sizes.map((_, i) => i)))) {
    const groups = sizes.map((_, g) => people.filter((_, i) => t[i] === g));
    // i번째 조에 sizes[i]명이 든 것만 본다.
    if (groups.some((g, i) => g.length !== sizes[i])) continue;
    // 이름 있는 조는 차례가 곧 이름이다. 이름이 없으면 묶음의 차례를 지운다.
    const k = labelled
      ? groups.map((g) => g.join(",")).join("|")
      : groups
          .map((g) => g.join(","))
          .sort()
          .join("|");
    out.set(k, groups);
  }
  return [...out.values()];
}
/** 점과 그 점을 잇는 길에서, from에서 to까지 같은 점을 두 번 지나지 않는 길 전부 */
export function walks(
  edges: readonly (readonly [string, string])[],
  from: string,
  to: string,
): string[][] {
  const out: string[][] = [];
  const go = (path: string[]) => {
    spend();
    const at = path[path.length - 1];
    if (at === to) {
      out.push([...path]);
      return;
    }
    for (const [a, b] of edges) {
      const next = a === at ? b : b === at ? a : null;
      if (next && !path.includes(next)) go([...path, next]);
    }
  };
  go([from]);
  return out;
}
/* ── 그림 읽기 ────────────────────────────────────────────────────────── */

type Pt = readonly [number, number];
type Raw = {
  version?: string;
  axes?: boolean;
  points?: { at: Pt; open?: boolean }[];
  segments?: { from: Pt; to: Pt; dashed?: boolean }[];
  labels?: { at: Pt; text: string }[];
  polygons?: unknown[];
  curves?: unknown[];
};
const near = (a: Pt, b: Pt) =>
  Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
function raw(spec: unknown): Raw {
  const s = spec as Raw | null;
  need(
    !!s && s.version === "graph-1" && s.axes === false,
    "풀이에 필요한 그림이 없습니다.",
  );
  need(
    !s!.polygons?.length && !s!.curves?.length,
    "그림에 길이 아닌 것이 있습니다.",
  );
  return s!;
}
/** 이름이 붙은 점. 점마다 이름이 하나 있어야 하고 이름은 점에만 붙는다. */
function named(s: Raw) {
  const dots = (s.points ?? []).map((p) => {
    need(!p.open, "속이 빈 점이 있습니다.");
    const label = (s.labels ?? []).filter((l) => near(l.at, p.at));
    need(label.length === 1, "점의 이름을 읽을 수 없습니다.");
    return { at: p.at, name: label[0].text };
  });
  need(
    (s.labels ?? []).length === dots.length,
    "점이 아닌 곳에 이름표가 있습니다.",
  );
  need(
    new Set(dots.map((d) => d.name)).size === dots.length,
    "같은 이름의 점이 있습니다.",
  );
  return dots;
}
/**
 * 마을(이름 붙은 점)과 그 사이의 길을 그린 그림을 읽는다. 길은 두 마을을 곧게 잇는 선분이고,
 * 점에서 끝나지 않는 선 · 같은 두 마을을 두 번 잇는 선 · 다른 마을을 지나는 선은 거절한다.
 */
export function readTowns(spec: unknown) {
  const s = raw(spec);
  const dots = named(s);
  const lines = (s.segments ?? []).map((g): [Pt, Pt] => {
    need(!g.dashed, "점선은 길이 아닙니다.");
    return [g.from, g.to];
  });
  const edges = lines.map(([a, b]) => {
    const [p, q] = [a, b].map((e) => dots.find((d) => near(d.at, e)));
    need(!!p && !!q && p !== q, "마을에서 끝나지 않는 길이 있습니다.");
    for (const d of dots) {
      if (d === p || d === q) continue;
      const [ax, ay] = p!.at;
      const [bx, by] = q!.at;
      const [x, y] = d.at;
      const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      const inside =
        Math.min(ax, bx) - 1e-9 <= x &&
        x <= Math.max(ax, bx) + 1e-9 &&
        Math.min(ay, by) - 1e-9 <= y &&
        y <= Math.max(ay, by) + 1e-9;
      need(!(Math.abs(cross) < 1e-9 && inside), "길이 다른 마을을 지납니다.");
    }
    return [p!.name, q!.name].sort() as [string, string];
  });
  need(
    new Set(edges.map((e) => e.join("|"))).size === edges.length,
    "같은 두 마을을 잇는 길이 겹칩니다.",
  );
  return {
    names: dots.map((d) => d.name).sort(),
    edges,
    drawn: { dots: dots.map(({ at, name }) => ({ at, name })), lines },
  };
}
/**
 * 가로와 세로로 곧은 길을 그린 그림을 읽는다. 길은 정수 좌표의 교차로를 한 칸씩 잇는 선분으로 쪼개고,
 * 이름은 교차로에 찍은 점에만 붙는다.
 */
export function readStreets(spec: unknown) {
  const s = raw(spec);
  const dots = named(s);
  const lines = (s.segments ?? []).map((g): [Pt, Pt] => {
    need(!g.dashed, "점선은 길이 아닙니다.");
    return [g.from, g.to];
  });
  const steps = new Set<string>();
  const key = (a: Pt, b: Pt) => {
    const [p, q] = [a, b].sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    return `${p[0]},${p[1]}|${q[0]},${q[1]}`;
  };
  for (const [a, b] of lines) {
    for (const v of [...a, ...b])
      need(Number.isInteger(v), "교차로가 아닌 곳에서 끝나는 길이 있습니다.");
    need(a[0] === b[0] || a[1] === b[1], "곧지 않은 길이 있습니다.");
    const n = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    need(n > 0, "길이가 없는 길이 있습니다.");
    const [dx, dy] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    for (let i = 0; i < n; i++) {
      const k = key(
        [a[0] + dx * i, a[1] + dy * i],
        [a[0] + dx * (i + 1), a[1] + dy * (i + 1)],
      );
      need(!steps.has(k), "겹친 길이 있습니다.");
      steps.add(k);
    }
  }
  for (const d of dots)
    need(
      [...steps].some((k) => k.split("|").includes(`${d.at[0]},${d.at[1]}`)),
      "길 위에 있지 않은 점이 있습니다.",
    );
  const place = (name: string): Pt => {
    const d = dots.find((u) => u.name === name);
    need(!!d, `그림에 ${name}가 없습니다.`);
    return d!.at;
  };
  /** from에서 to까지, 오른쪽이나 위쪽으로만 한 칸씩 가는 길 전부(지나는 교차로의 목록) */
  const shortest = (from: Pt, to: Pt): Pt[][] => {
    const out: Pt[][] = [];
    const go = (path: Pt[]) => {
      spend();
      const at = path[path.length - 1];
      if (near(at, to)) {
        out.push([...path]);
        return;
      }
      for (const next of [
        [at[0] + 1, at[1]],
        [at[0], at[1] + 1],
      ] as Pt[])
        if (next[0] <= to[0] && next[1] <= to[1] && steps.has(key(at, next)))
          go([...path, next]);
    };
    go([from]);
    return out;
  };
  return {
    names: dots.map((d) => d.name).sort(),
    place,
    steps,
    shortest,
    drawn: { dots: dots.map(({ at, name }) => ({ at, name })), lines },
  };
}

/** 1부터 n까지의 자연수 가운데 조건에 맞는 것 */
export const naturals = (n: number, ok: (v: number) => boolean) =>
  range(1, n).filter(ok);
export const gcd = (a: number, b: number): number =>
  b ? gcd(b, a % b) : Math.abs(a);

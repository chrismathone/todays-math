/**
 * 경우의 수 확장 판(HC10303 · HC10304)이 함께 쓰는 거름: 발문의 수 하나를 1 늘려도 검산의 답이 그대로인 조건은
 * 고르지 않는다. 변조 시험(`scripts/qa/high-items/mutations.ts`)이 «그 조건이 답에 닿지 않는다»로 읽는 우연이다 —
 * `{}_{n}\mathrm{C}_{r}={}_{n}\mathrm{C}_{n-r}`(남학생 $5$명에서 $2$명 · $3$명), 키가 작은 학생과 큰 학생의 수가
 * 맞바뀌는 것 같은 것. 공개한 판과 공용 틀은 고치지 않고, 확장 판의 `More.test`에 덧붙인다.
 */
import { template, type HighSpec, type More } from "../spec";

const seen = new Map<string, string | false>();

/** 바꾸어도 답이 같은 자리가 있으면 그 까닭을 돌려준다. */
export function steady(s: HighSpec, args: readonly unknown[]): string | false {
  let made;
  try {
    made = s.make(...(args as never[]));
  } catch {
    return false;
  }
  const form = made.form ?? 0;
  // 틀 번호를 `signed` 로 넘기지 않는다(81ceebf88 의 `template` 은 인자가 하나였다 — 동작은 그대로).
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    (p) => template(p),
  );
  const t = forms[form];
  const memo = `${s.key}|${form}|${JSON.stringify(made.slots)}`;
  const hit = seen.get(memo);
  if (hit !== undefined) return hit;
  const ask = (slots: readonly string[]) => {
    const read = t.read(t.print(slots));
    if (!read) return undefined;
    return JSON.stringify(
      s.check(read, form, [], {} as never, made.figure).answer,
    );
  };
  let out: string | false = false;
  try {
    const slots = made.slots.map(String);
    const base = ask(slots);
    if (base !== undefined)
      slots.forEach((slot, i) => {
        if (out || s.idle?.slots.includes(i)) return;
        for (const m of slot.matchAll(/(?<![\d.^])\d+/g)) {
          const next =
            slot.slice(0, m.index) +
            String(Number(m[0]) + 1) +
            slot.slice(m.index! + m[0].length);
          try {
            if (ask(slots.map((v, j) => (i === j ? next : v))) === base) {
              out = `발문의 ${slot}을(를) ${next}(으)로 바꾸어도 답이 같습니다.`;
              return;
            }
          } catch {
            // 검산이 거절하면 그 변조는 잡힌다.
          }
        }
      });
  } catch {
    out = false;
  }
  seen.set(memo, out);
  return out;
}

/** 공개한 유형을 늘리는 법마다 `steady`를 `test`에 덧붙인다. */
export function firm(
  specs: readonly HighSpec[],
  record: Readonly<Record<string, More<never>>>,
): Readonly<Record<string, More<never>>> {
  return Object.fromEntries(
    Object.entries(record).map(([key, m]) => {
      const s = specs.find((x) => x.key === key);
      if (!s) throw Error(`공개한 유형이 없습니다: ${key}`);
      const test = m.test as
        | ((...x: readonly unknown[]) => string | false | null | undefined)
        | undefined;
      return [
        key,
        { ...m, test: (...a: never[]) => test?.(...a) || steady(s, a) },
      ];
    }),
  );
}

/** 새 구조의 `more.test`에 `steady`를 덧붙인다. */
export function firmSpecs(specs: readonly HighSpec[]): readonly HighSpec[] {
  return specs.map((s) =>
    s.more
      ? {
          ...s,
          more: {
            ...s.more,
            test: (...a: never[]) =>
              (
                s.more!.test as
                  | ((
                      ...x: readonly unknown[]
                    ) => string | false | null | undefined)
                  | undefined
              )?.(...a) || steady(s, a),
          },
        }
      : s,
  );
}

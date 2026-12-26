/**
 * 변조 시험. 발문의 수와 부호를 하나씩 바꾸고, 검산이 저작한 답과 중간값을 거절하는지 본다.
 * 거절되지 않은 변조는 «그 조건이 답과 해설에 닿지 않는다»는 뜻이므로 모두 알린다.
 */
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import {
  answerKey,
  matches,
  pieceOf,
} from "@/lib/examStudy/families/high/check";
import {
  inspectSpec,
  type HighItemFamily,
} from "@/lib/examStudy/families/high/family";
import { choiceFigureKey } from "@/lib/examStudy/families/high/figureKey";
import { template } from "@/lib/examStudy/families/high/spec";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { circledValueRaw } from "@/lib/math/circledNumber";

export function changed(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index + 1),
  );
  return [...numbers, ...signs];
}
type Row = Record<string, unknown>;
type Shape = {
  points: Record<string, [number, number]>;
  segments: Record<string, [string, string]>;
  dimensions: Record<
    string,
    { points: [string, string]; label: string; bow: number; side: string }
  >;
  labels?: Record<string, { text: string; position: string }>;
};
/** 치수선이 있는 도형의 변조. 치수선의 양 끝을 다른 점으로 옮긴 것까지 낸다. */
function changedShapes(spec: unknown): [string, unknown][] {
  const s = spec as Shape;
  const out: [string, unknown][] = [];
  const alter = (name: string, edit: (s: Shape) => void) => {
    const copy = structuredClone(s);
    edit(copy);
    out.push([name, copy]);
  };
  for (const [id, d] of Object.entries(s.dimensions)) {
    alter(`치수선 지움 ${d.label}`, (c) => delete c.dimensions[id]);
    const v = Number(d.label.replaceAll("$", ""));
    for (const w of [v + 1, v - 1])
      alter(`길이 바꿈 ${d.label}`, (c) => {
        c.dimensions[id].label = `$${w}$`;
      });
    for (const k of [0, 1] as const)
      for (const p of Object.keys(s.points))
        if (!d.points.includes(p))
          alter(`치수선의 끝을 옮김 ${d.label}`, (c) => {
            c.dimensions[id].points[k] = p;
          });
    alter("치수선을 안쪽에 둠", (c) => (c.dimensions[id].side = "in"));
    alter("치수선을 편 것", (c) => (c.dimensions[id].bow = 0));
  }
  for (const id of Object.keys(s.points))
    for (const k of [0, 1] as const)
      alter("점 옮김", (c) => (c.points[id][k] += 9));
  for (const id of Object.keys(s.segments))
    alter("선분 지움", (c) => delete c.segments[id]);
  const names = Object.keys(s.labels ?? {});
  names.forEach((id, i) => {
    alter("이름 지움", (c) => delete c.labels![id]);
    const other = names[(i + 1) % names.length];
    if (other === id) return;
    alter("이름 바꿈", (c) => {
      const [a, b] = [c.labels![id], c.labels![other]];
      [a.text, b.text] = [b.text, a.text];
    });
  });
  return out;
}
/**
 * 그림 스펙의 변조. 하나만 바꾼 것과, 적힌 수 · 점 · 점선을 함께 옮겨 그림 안에서는 앞뒤가 맞는 것을
 * 모두 낸다. 첫 변조는 그림을 빼는 것이다.
 */
export function changedFigures(spec: unknown): [string, unknown][] {
  const out: [string, unknown][] = [["그림 없음", null]];
  const alter = (name: string, edit: (s: Record<string, Row[]>) => void) => {
    const copy = structuredClone(spec) as Record<string, Row[]>;
    edit(copy);
    out.push([name, copy]);
  };
  if ((spec as Row).version === 2) return [...out, ...changedShapes(spec)];
  const s = spec as Record<string, Row[]> & { axes?: boolean };
  const num = (l: Row) => /^\$(-?\d+)\$$/.exec(String(l.text))?.[1];
  s.labels.forEach((l, i) => {
    alter(`글자 지움 ${l.text}`, (c) => c.labels.splice(i, 1));
    const v = num(l);
    if (v === undefined) return;
    alter(`수 바꿈 ${v}`, (c) => (c.labels[i].text = `$${Number(v) + 1}$`));
    if (s.axes === false) return;
    const at = l.at as number[];
    const k = at[1] === 0 && at[0] === Number(v) ? 0 : 1;
    alter(`함께 옮김 ${v}`, (c) => {
      const move = (p: number[]) => {
        if (p[k] === Number(v)) p[k] += 1;
      };
      c.labels[i].text = `$${Number(v) + 1}$`;
      move(c.labels[i].at as number[]);
      for (const d of c.points ?? []) move(d.at as number[]);
      for (const g of (c.segments ?? []).filter((g) => g.dashed)) {
        move(g.from as number[]);
        move(g.to as number[]);
      }
    });
  });
  s.points?.forEach((_, i) => {
    alter("점 지움", (c) => c.points.splice(i, 1));
    alter("점 옮김", (c) => ((c.points[i].at as number[])[0] += 1));
    alter("끝점 뒤집음", (c) => (c.points[i].open = !c.points[i].open));
  });
  s.curves?.forEach((curve, i) => {
    alter("곡선 지움", (c) => c.curves.splice(i, 1));
    if (curve.type === "radical" || curve.type === "inverse") {
      const keys = curve.type === "radical" ? ["amplitude", "xScale"] : ["k"];
      for (const key of [...keys, "xShift", "yShift"])
        alter("곡선의 " + key + " 바꿈", (c) => {
          const value = Number(curve[key]);
          c.curves[i][key] = value === -1 ? 1 : value + 1;
        });
    } else {
      (curve.coefficients as number[]).forEach((_, k) =>
        alter(
          "계수 바꿈",
          (c) => ((c.curves[i].coefficients as number[])[k] += 1),
        ),
      );
    }
    for (const k of [0, 1])
      alter("범위 바꿈", (c) => {
        const d = c.curves[i].domain as number[];
        d[k] += (d[1 - k] - d[k]) / 4;
      });
  });
  s.polygons?.forEach((p, i) =>
    (p.points as number[][]).forEach((_, k) =>
      alter(
        "꼭짓점 옮김",
        (c) => ((c.polygons[i].points as number[][])[k][0] += 1),
      ),
    ),
  );
  s.segments?.forEach((_, i) =>
    alter("선분 지움", (c) => c.segments.splice(i, 1)),
  );
  return out;
}
export const figures = { items: 0, tried: 0, rejected: 0 };

/** idle: 답에 닿지 않는 수라고 저작이 밝힌 자리에서, 바꾸어도 답과 중간값이 같은 것 */
export const tally = { tried: 0, rejected: 0, idle: 0 };
export const idleBy = new Map<string, number>();
export function mutations(
  f: HighItemFamily,
  items: readonly ExamStudyDraft[],
): string[] {
  const s = f.high.spec;
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    (p) => template(p, s.signed),
  );
  const out: string[] = [];
  for (const item of items) {
    const { form, slots } = item.parameters as {
      form: number;
      slots: string[];
    };
    const choices = parseProblemContent(item.content).choices.map((c) =>
      c.trim(),
    );
    const answer =
      s.format === "객관식"
        ? choices[circledValueRaw(item.answer) - 1]
        : item.answer;
    slots.forEach((slot, i) => {
      for (const next of changed(slot)) {
        const swapped = slots.map((v, j) => (i === j ? next : v));
        // 틀을 다시 지나 인쇄되는 발문과 같은 글자를 읽게 한다.
        let read: string[] | undefined;
        try {
          read = forms[form].read(forms[form].print(swapped));
        } catch {
          continue;
        }
        if (!read) continue;
        tally.tried++;
        let kept = false;
        try {
          const r = inspectSpec(s, read, form, choices, item.figureSpec);
          kept =
            matches(answer, r.answer) &&
            r.facts.flat().every((x) => pieceOf(item.solution, x));
        } catch {
          kept = false;
        }
        if (!kept) tally.rejected++;
        else if (s.idle?.slots.includes(i)) {
          tally.idle++;
          idleBy.set(f.id, (idleBy.get(f.id) ?? 0) + 1);
        } else out.push(`변조를 통과시킴: ${slot} → ${next} | ${item.content}`);
      }
    });
    if (item.figureSpec) {
      figures.items++;
      for (const [name, spec] of changedFigures(item.figureSpec)) {
        figures.tried++;
        const altered = { ...item, figureSpec: spec } as ExamStudyDraft;
        if (f.verify(altered).valid)
          out.push(`그림 변조를 통과시킴: ${name} | ${item.content}`);
        else figures.rejected++;
      }
    }
    if (s.format !== "서술형") {
      const wrong = { ...item, answer: item.answer + "$0$" };
      if (f.verify(wrong).valid) out.push("바꾼 답을 통과시킴");
    }
    // 보기마다 그림인 문항은 보기 글이 모두 «[그림]»이라 그림의 내용으로 견준다.
    const values = item.choiceFigureSpecs?.length
      ? item.choiceFigureSpecs.map(choiceFigureKey)
      : choices.map(answerKey);
    if (choices.length && new Set(values).size !== 5)
      out.push("값이 같은 보기");
  }
  return out;
}

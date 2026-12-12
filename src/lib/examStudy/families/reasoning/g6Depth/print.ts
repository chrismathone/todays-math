import { mathJosa } from "@/lib/elementary/format";
import type { MethodMark, ReasoningCase } from "../types";

function method({ full, partial, alternative, error }: MethodMark): MethodMark {
  return {
    full: mathJosa(full),
    partial: mathJosa(partial),
    alternative: mathJosa(alternative),
    error: mathJosa(error),
  };
}

// Keep the machine-read question and answer unchanged. Only the explanatory
// sentences have particles whose spelling depends on a computed value.
export function printed(item: ReasoningCase): ReasoningCase {
  const [first, second, ...others] = item.methods;
  return {
    ...item,
    steps: item.steps.map(mathJosa),
    methods: [method(first), method(second), ...others.map(method)],
  };
}

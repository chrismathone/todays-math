import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningCase } from "../types";

function method({ full, partial, alternative, error }: MethodMark): MethodMark {
  return {
    full: reasoningJosa(full),
    partial: reasoningJosa(partial),
    alternative: reasoningJosa(alternative),
    error: reasoningJosa(error),
  };
}

// Keep the machine-read question and answer unchanged. Only the explanatory
// sentences have particles whose spelling depends on a computed value.
export function printed(item: ReasoningCase): ReasoningCase {
  const [first, second, ...others] = item.methods;
  return {
    ...item,
    steps: item.steps.map(reasoningJosa),
    methods: [method(first), method(second), ...others.map(method)],
  };
}

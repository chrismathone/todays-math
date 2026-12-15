"use client";

import { useRef, useState } from "react";
import {
  choiceStockAdoptionResponseSchema,
  type ChoiceStockAdoptionRequest,
} from "@/contracts/choiceStockAdoption.contract";
import {
  reasoningAdoptionResponseSchema,
  type ReasoningAdoptionRequest,
} from "@/contracts/reasoningAdoption.contract";

type Batch =
  | { format: "객관식"; request: ChoiceStockAdoptionRequest }
  | { format: "서술형"; request: ReasoningAdoptionRequest };

type Outcome =
  | { ok: true; created: number; existing: number }
  | { ok: false; status?: number; message: string };

const sizeOf = (batch: Batch) =>
  batch.format === "객관식"
    ? batch.request.items.length
    : batch.request.itemIds.length;

async function stage(batch: Batch): Promise<Outcome> {
  const objective = batch.format === "객관식";
  try {
    const response = await fetch(
      objective
        ? "/api/problems/choice-stock/adopt"
        : "/api/problems/reasoning/adopt",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batch.request),
      },
    );
    const value = await response.json().catch(() => null);
    if (!response.ok)
      return {
        ok: false,
        status: response.status,
        message:
          typeof value?.error?.message === "string"
            ? value.error.message
            : "보관 결과를 확인할 수 없습니다.",
      };
    const parsed = (
      objective
        ? choiceStockAdoptionResponseSchema
        : reasoningAdoptionResponseSchema
    ).safeParse(value);
    if (
      !parsed.success ||
      parsed.data.data.created + parsed.data.data.existing !== sizeOf(batch)
    )
      return { ok: false, message: "확인한 문항 수가 요청과 다릅니다." };
    return {
      ok: true,
      created: parsed.data.data.created,
      existing: parsed.data.data.existing,
    };
  } catch {
    return {
      ok: false,
      message: "연결이 끊겼습니다. 같은 묶음을 다시 확인해 주세요.",
    };
  }
}

export function StockImport({
  choices,
  written,
}: {
  choices: ChoiceStockAdoptionRequest[];
  written: ReasoningAdoptionRequest[];
}) {
  const batches: Batch[] = [
    ...choices.map((request) => ({ format: "객관식" as const, request })),
    ...written.map((request) => ({ format: "서술형" as const, request })),
  ];
  const total = batches.reduce((sum, batch) => sum + sizeOf(batch), 0);
  const [outcomes, setOutcomes] = useState<Record<number, Outcome>>({});
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const confirmed = Object.values(outcomes).reduce(
    (summary, value) =>
      value.ok
        ? {
            created: summary.created + value.created,
            existing: summary.existing + value.existing,
          }
        : summary,
    { created: 0, existing: 0 },
  );
  const errors = Object.entries(outcomes).flatMap(([index, value]) =>
    value.ok
      ? []
      : [
          {
            index: Number(index),
            message: value.message,
          },
        ],
  );
  const remaining = total - confirmed.created - confirmed.existing;

  async function start() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const waiting = batches
        .map((batch, index) => ({ batch, index }))
        .filter(({ index }) => !outcomes[index]?.ok);
      for (let offset = 0; offset < waiting.length;) {
        // Choice batches can lock many of the same lessons while they check
        // bank collisions. Send those one at a time to avoid timeouts.
        const parallel = waiting[offset].batch.format === "객관식" ? 1 : 3;
        const group = waiting.slice(offset, offset + parallel);
        offset += group.length;
        const results = await Promise.all(
          group.map(
            async ({ batch, index }) => [index, await stage(batch)] as const,
          ),
        );
        setOutcomes((prior) => ({ ...prior, ...Object.fromEntries(results) }));
        if (
          results.some(
            ([, result]) =>
              !result.ok && (result.status === 401 || result.status === 403),
          )
        )
          break;
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="max-w-3xl rounded-lg border border-control bg-surface p-5">
      <h2 className="text-base font-semibold text-ink">중등 수학 문항</h2>
      <p className="mt-2 text-text-2">
        객관식{" "}
        {choices
          .reduce((sum, item) => sum + item.items.length, 0)
          .toLocaleString("ko-KR")}
        개 · 서술형{" "}
        {written
          .reduce((sum, item) => sum + item.itemIds.length, 0)
          .toLocaleString("ko-KR")}
        개
      </p>
      <p className="mt-1 text-text-2">
        검수 대기에 담은 문항은 승인 후 출제할 수 있습니다.
      </p>
      <button
        type="button"
        className="mt-4 min-h-11 rounded-lg bg-ink px-4 font-medium text-white disabled:opacity-50"
        disabled={busy || remaining === 0}
        onClick={() => void start()}
      >
        {busy
          ? "담는 중…"
          : remaining === 0
            ? "보관 확인 완료"
            : errors.length
              ? "남은 문항 다시 확인"
              : "검수 대기에 담기"}
      </button>
      <p className="mt-3 tabular-nums" role="status">
        신규 {confirmed.created.toLocaleString("ko-KR")}개 · 기존{" "}
        {confirmed.existing.toLocaleString("ko-KR")}개 · 확인 남음{" "}
        {remaining.toLocaleString("ko-KR")}개
      </p>
      {errors.length > 0 && (
        <details className="mt-3" open>
          <summary>확인할 묶음 {errors.length}개</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errors.map(({ index, message }) => (
              <li key={index}>
                {batches[index]?.format} 묶음 {index + 1} · {message}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

"use client";

/** `/dev/english-bank-exam` 의 손 — 은행 시험지 API 넷만 메모리판으로 받고, 화면은 제품 그대로 세운다. */
import { useEffect, useState } from "react";

import EnglishExamBuilder from "@/components/english/EnglishExamBuilder";
import workroom from "@/components/unified/Workroom.module.css";

import { createBankSheetDevApi } from "../english-reading/bankSheetApi";

function installBankApi() {
  const api = createBankSheetDevApi();
  const original = window.fetch;
  const local: typeof fetch = async (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : input,
      window.location.href,
    );
    const answer = api.handle(
      url.pathname,
      typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    );
    return answer === undefined
      ? original.call(window, input, init)
      : Response.json(answer);
  };
  window.fetch = local;
  return () => {
    if (window.fetch === local) window.fetch = original;
  };
}

export function BankExamDevClient({ network }: { network: boolean }) {
  // 은행을 끼운 뒤에 화면을 세운다 — 화면은 서자마자 범위를 부른다
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const remove = network ? undefined : installBankApi();
    let live = true;
    void Promise.resolve().then(() => live && setReady(true));
    return () => {
      live = false;
      remove?.();
    };
  }, [network]);
  return (
    <div className={workroom.workspace} data-product="english">
      <main className={workroom.viewContent}>
        {ready && (
          <EnglishExamBuilder
            exams={[]}
            refreshKey={0}
            onOpenSet={() => undefined}
          />
        )}
      </main>
    </div>
  );
}

"use client";

import { useRef } from "react";
import { BindingDialog } from "@/components/textbook/binding/BindingDialog";
import type { BindingCoverFields } from "@/lib/textbook/binding/spread";

const COVER: BindingCoverFields = {
  title: "중2 수와 식",
  displayCode: "M2-1·B",
  schoolLevel: "middle",
  grade: 2,
  semester: 1,
  volume: 2,
  academy: undefined,
};

/** 학생용 212쪽 · 교사용 252쪽 · 정답과 해설 48쪽 — 발행 PDF 의 쪽 수(앞표지 포함)를 흉내 낸다 */
const EDITIONS = [
  { edition: "student", pageCount: 213, coverIsFirstPage: true },
  { edition: "teacher", pageCount: 253, coverIsFirstPage: true },
  { edition: "solutions", pageCount: 49, coverIsFirstPage: true },
] as const;

export function TextbookBindingDev() {
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <main
      style={{ minHeight: "100vh", background: "var(--learn-bg, #f4f6fa)" }}
    >
      <BindingDialog
        editionId="00000000-0000-4000-8000-000000000001"
        cover={COVER}
        editions={[...EDITIONS]}
        fetchBundle={async (_id, edition) =>
          new Blob([`개발 화면 — ${edition} 묶음 자리(실제 PDF 아님)`], {
            type: "text/plain",
          })
        }
        onClose={() => undefined}
        returnFocus={opener}
      />
    </main>
  );
}

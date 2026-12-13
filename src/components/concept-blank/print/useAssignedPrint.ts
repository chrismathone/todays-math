"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ConceptBlankBank,
  ConceptBlankSelection,
} from "@/contracts/conceptBlank.contract";
import {
  PRINT_DEFAULTS,
  type PrintRoster,
} from "@/contracts/conceptBlankPrint.contract";
import { duplicateRosterNumbers } from "@/lib/concept-blank/printRosterNumbers";
import { buildPrintPlan, printPlanDigest } from "@/lib/concept-blank/printPlan";
import {
  printBatchHref,
  printKeysHref,
  type PrintPart,
} from "@/lib/concept-blank/printNavigation";
import { printSource, printError } from "./printSource";
import { printNumber } from "../paper/PaperParts";
import type { PrintPerson } from "./PrintPickers";

type SelectedRoster = { classId: string; data?: PrintRoster; error?: string };
export function useAssignedPrint(
  bank: ConceptBlankBank,
  selection: ConceptBlankSelection | null,
  manual: boolean,
  part: PrintPart,
  active: boolean,
) {
  const [group, setGroup] = useState<{ classId: string }>(),
    [loaded, setLoaded] = useState<SelectedRoster>();
  const [selected, setSelected] = useState<string[]>(),
    [focus, setFocus] = useState("");
  const [options, setOptions] = useState(PRINT_DEFAULTS);
  const [receipt, setReceipt] = useState<{ href: string; id?: string }>();
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const request = useRef<{ id: string; contents: string }>(undefined);
  const busy = useRef(false);
  const chooseClass = useCallback((classId: string) => {
    setReceipt(undefined);
    setGroup({ classId });
    setLoaded(undefined);
    setSelected(undefined);
    setFocus("");
    setError("");
  }, []);
  useEffect(() => {
    if (!group || !active) return;
    const controller = new AbortController();
    void printSource.roster(group.classId, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setLoaded({ ...group, data });
      },
      (cause) => {
        if (!controller.signal.aborted)
          setLoaded({ ...group, error: printError(cause) });
      },
    );
    return () => controller.abort();
  }, [group, active]);
  const roster = loaded?.data;
  const mismatch =
    !!selected &&
    !!roster &&
    selected.some((id) => !roster.students.some((p) => p.id === id));
  const chosen = useMemo(() => {
    if (!roster) return [];
    const numbers = duplicateRosterNumbers(roster.students);
    return roster.students
      .filter((p) => !selected || selected.includes(p.id))
      .map((p) => ({ ...p, rosterOrdinal: numbers.get(p.id) }));
  }, [roster, selected]);
  const all = !!chosen.length && chosen.length === roster?.students.length;
  const { spareCount, printName } = options;
  const variants = options.variants && !manual;
  const people = useMemo<PrintPerson[]>(
    () => [
      ...chosen.map((p, i) => ({
        ...p,
        spare: false,
        ordinal: i + 1,
        version: variants ? i + 1 : 1,
      })),
      ...Array.from({ length: spareCount }, (_, i) => ({
        id: "spare-" + i,
        name: "여분 " + printNumber(i + 1),
        spare: true,
        ordinal: i + 1,
        version: 1,
      })),
    ],
    [chosen, variants, spareCount],
  );
  const activePerson =
    people.find((p) => p.id === focus && (part !== "key" || !p.spare)) ??
    people[0];
  const identity = useMemo(
    () =>
      roster && activePerson
        ? {
            ordinal: activePerson.ordinal,
            spare: activePerson.spare,
            spareCount,
            className: roster.group.name,
            name:
              printName && !activePerson.spare ? activePerson.name : undefined,
            version: variants ? activePerson.version : undefined,
          }
        : undefined,
    [roster, activePerson, spareCount, printName, variants],
  );
  const { plan, reason } = useMemo(() => {
    if (!roster)
      return {
        reason:
          loaded?.error ??
          (group ? "학생 명단을 불러오는 중입니다." : "반과 학생을 고르세요."),
      };
    if (mismatch)
      return { reason: "명단이 바뀌었습니다. 학생을 다시 골라 주세요." };
    if (!chosen.length) return { reason: "학생을 한 명 이상 고르세요." };
    if (!selection) return { reason: "단원과 형식, 문항 수를 정하세요." };
    try {
      return {
        plan: buildPrintPlan(selection, bank, {
          studentCount: chosen.length,
          spareCount,
          variants,
        }),
      };
    } catch (cause) {
      return { reason: printError(cause) };
    }
  }, [
    selection,
    bank,
    chosen.length,
    spareCount,
    variants,
    roster,
    mismatch,
    group,
    loaded?.error,
  ]);
  const total =
    (part !== "key" ? (plan?.studentPages ?? 0) : 0) +
    (part !== "student" ? (plan?.keyPages ?? 0) : 0);
  const counts = [
    ...(part !== "key"
      ? [`학생지 ${chosen.length}부`, `여분 ${spareCount}부`]
      : []),
    ...(part !== "student" ? [`채점표 ${plan?.versions.length ?? 0}부`] : []),
  ].join(" · ");
  const confirm = async () => {
    if (!plan || !selection || !roster || !total || busy.current) return false;
    busy.current = true;
    setPending(true);
    setError("");
    setReceipt(undefined);
    // 인쇄 확인을 누른 순간에 창을 연다. 차단한 브라우저에는 발행을 반복하지 않고 같은 주소를 제공한다.
    let popup: Window | null = null;
    try {
      popup = window.open("", "_blank");
      if (popup) {
        popup.opener = null;
        popup.document.title = "개념 백지 · 인쇄";
        popup.document.body.textContent = "인쇄할 지면을 준비하고 있습니다.";
      }
    } catch {
      // 브라우저가 빈 창이나 새 창의 문서 접근을 막아도 저장을 한 번만 시도한다.
      popup = null;
    }
    try {
      let id: string | undefined, href: string;
      if (part === "key") {
        const keys = buildPrintPlan(selection, bank, {
          variants,
          studentCount: plan.versions.length,
          spareCount: 0,
        });
        href = printKeysHref(
          selection,
          keys.versions.length,
          variants,
          await printPlanDigest(keys),
        );
      } else {
        const data = {
          selection,
          classId: roster.group.id,
          studentIds: chosen.map((p) => p.id),
          all,
          spareCount,
          printName,
          variants,
          rosterDigest: roster.rosterDigest,
          previewDigest: await printPlanDigest(plan),
        };
        const contents = JSON.stringify(data);
        if (request.current?.contents !== contents)
          request.current = { id: crypto.randomUUID(), contents };
        const result = await printSource.issue({
          ...data,
          requestId: request.current.id,
        });
        id = result.id;
        href = printBatchHref(id, part);
        request.current = undefined;
      }
      setReceipt({ id, href });
      // 발행을 마친 뒤의 탭 이동 오류는 재발행 사유가 아니다. 같은 링크를 화면에 남긴다.
      try {
        if (popup && !popup.closed) popup.location.replace(href);
      } catch {
        popup?.close();
      }
      return true;
    } catch (cause) {
      popup?.close();
      setError(printError(cause));
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  };
  return {
    roster,
    group,
    chooseClass,
    chosen,
    all,
    activePerson,
    identity,
    people,
    variants,
    printName,
    spareCount,
    plan,
    reason,
    counts,
    total,
    pending,
    receipt,
    error,
    confirm,
    focus: setFocus,
    select: (ids?: string[]) => {
      setSelected(ids);
      setFocus("");
    },
    options: (values: Partial<typeof PRINT_DEFAULTS>) =>
      setOptions((current) => ({ ...current, ...values })),
    resetError: () => setError(""),
  };
}
export type AssignedPrintState = ReturnType<typeof useAssignedPrint>;

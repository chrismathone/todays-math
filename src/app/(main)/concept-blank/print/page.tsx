/** New ?s= selections POST an issue from IssuePrint. ?p= reprints frozen bytes without consulting today's bank.
 * This GET never writes or launches Chromium. Issuance failure leaves the existing printable paper usable. */
import { buildPrintPlan, printPlanDigest } from "@/lib/concept-blank/printPlan";
import { assignedPrintEnabled } from "@/lib/concept-blank/scan/printGate";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import type { ConceptBlankSheet } from "@/contracts/conceptBlank.contract";
import ConceptBlankPaper from "@/components/concept-blank/ConceptBlankPaper";
import PrintNow from "@/components/concept-blank/paper/PrintNow";
import IssuePrint from "@/components/concept-blank/IssuePrint";
import { parseConceptBlankView } from "@/components/concept-blank/paper/view";
import { composeSheets } from "@/lib/concept-blank/compose";
import { decodeSelection } from "@/lib/concept-blank/selectionCodec";
import { encodeSheetCode } from "@/lib/concept-blank/sheetCode";
import { getSessionUser } from "@/lib/session";

import styles from "./print.module.css";

export const metadata = { referrer: "no-referrer", title: "개념 백지 · 인쇄" };

type ConceptBlankPrintPageProps = {
  searchParams: Promise<{
    s?: string | string[];
    p?: string | string[];
    batch?: string | string[];
    copy?: string | string[];
    keys?: string | string[];
    variants?: string | string[];
    check?: string | string[];
    view?: string | string[];
    print?: string | string[];
  }>;
};

export default async function ConceptBlankPrintPage({
  searchParams,
}: ConceptBlankPrintPageProps) {
  const [session, query] = await Promise.all([getSessionUser(), searchParams]);
  if (!session) redirect("/login");
  if (!session.menus?.includes("conceptBlank")) notFound();

  const view = parseConceptBlankView(query.view);
  const autoPrint =
    (Array.isArray(query.print) ? query.print[0] : query.print) === "1";
  const issuedId = Array.isArray(query.p) ? query.p[0] : query.p;
  if (query.batch !== undefined) {
    const id = z.uuidv4().safeParse(query.batch);
    const copy =
      query.copy === undefined
        ? undefined
        : typeof query.copy === "string" && /^[1-9]\d{0,2}$/.test(query.copy)
          ? Number(query.copy)
          : null;
    if (
      !id.success ||
      copy === null ||
      query.s !== undefined ||
      issuedId !== undefined ||
      query.keys !== undefined
    )
      notFound();
    const [{ readPrintBatch }, { scanDatabase }] = await Promise.all([
      import("@/lib/concept-blank/scan/printBatch"),
      import("@/lib/concept-blank/scan/database.server"),
    ]);
    const css =
      "/api/concept-blank/scan/print-batches?format=css&batch=" +
      id.data +
      (copy ? "&copy=" + copy : "");
    let artifact: Awaited<ReturnType<typeof readPrintBatch>>;
    try {
      artifact = await readPrintBatch(
        { kind: "teacher", id: session.id },
        id.data,
        view,
        scanDatabase,
        copy,
      );
    } catch (error) {
      if (error instanceof Error && "status" in error)
        return (
          <p className={styles.notice} role="alert">
            {error.message}
          </p>
        );
      throw error;
    }
    return (
      <main className={styles.shell}>
        <link rel="stylesheet" href={css} />
        <div
          className={styles.frozen}
          dangerouslySetInnerHTML={{
            __html: artifact.pages.map((p) => p.html).join(""),
          }}
        />
        <PrintNow autoPrint={autoPrint} stylesheetHref={css} />
      </main>
    );
  }
  if (issuedId !== undefined) {
    if (!z.uuid().safeParse(issuedId).success)
      return (
        <p className={styles.notice} role="alert">
          주소를 확인해 주세요.
        </p>
      );
    const [{ readIssuedScanArtifact }, { scanDatabase }] = await Promise.all([
      import("@/lib/concept-blank/scan/issuance"),
      import("@/lib/concept-blank/scan/database.server"),
    ]);
    let artifact: Awaited<ReturnType<typeof readIssuedScanArtifact>>;
    try {
      artifact = await readIssuedScanArtifact(
        { kind: "teacher", id: session.id },
        issuedId,
        view,
        scanDatabase,
      );
    } catch (error) {
      if (error instanceof Error && "status" in error)
        return (
          <p className={styles.notice} role="alert">
            {error.message}
          </p>
        );
      throw error;
    }
    return (
      <main className={styles.shell}>
        <link
          rel="stylesheet"
          href={`/api/concept-blank/scan/issued/${issuedId}?format=css&view=${view}`}
        />
        <div
          className={styles.frozen}
          dangerouslySetInnerHTML={{
            __html: artifact.pages.map((p) => p.html).join(""),
          }}
        />
        <PrintNow
          autoPrint={autoPrint}
          stylesheetHref={`/api/concept-blank/scan/issued/${issuedId}?format=css&view=${view}`}
        />
      </main>
    );
  }

  const code = Array.isArray(query.s) ? query.s[0] : query.s;
  const selection = decodeSelection(code);
  if (!selection)
    return (
      <p className={styles.notice} role="alert">
        주소를 확인해 주세요.
      </p>
    );

  let sheets: ConceptBlankSheet[];
  const { getConceptBlankBankForSections } =
    await import("@/lib/concept-blank/bank/runtime");
  const bank = getConceptBlankBankForSections(selection.sections);
  if (query.keys !== undefined) {
    if (
      !assignedPrintEnabled(session.id) ||
      view !== "key" ||
      typeof query.keys !== "string" ||
      !/^[1-9]\d{0,2}$/.test(query.keys) ||
      (query.variants !== "0" && query.variants !== "1") ||
      Number(query.keys) > 500 ||
      (query.variants === "0" && query.keys !== "1")
    )
      notFound();
    const variants = query.variants === "1";
    let plan: ReturnType<typeof buildPrintPlan>;
    try {
      plan = buildPrintPlan(selection, bank, {
        variants,
        studentCount: Number(query.keys),
        spareCount: 0,
      });
      if ((await printPlanDigest(plan)) !== query.check) throw new RangeError();
    } catch {
      return (
        <p role="alert" className={styles.notice}>
          문항이 바뀌었습니다. 출제 화면에서 다시 확인해 주세요.
        </p>
      );
    }
    return (
      <main className={styles.shell}>
        {plan.versions.map((v, i) => (
          <ConceptBlankPaper
            key={i}
            view="key"
            sheets={v.sheets}
            keyVersion={variants ? i + 1 : undefined}
            code={
              !variants && !selection.pick
                ? encodeSheetCode(selection, bank)
                : undefined
            }
          />
        ))}
        {autoPrint ? <PrintNow /> : null}
      </main>
    );
  }
  try {
    sheets = composeSheets(selection, bank);
  } catch (error) {
    if (selection.pick === undefined || !(error instanceof RangeError))
      throw error;
    return (
      <p className={styles.notice} role="alert">
        선택한 문항을 현재 문항 은행에서 확인할 수 없습니다. 개념 백지에서
        문항을 다시 골라 주세요.
      </p>
    );
  }

  // 자동 선택만 지면 코드로 표현할 수 있다. 정확한 선택은 주소의 문항 ID를 그대로 인쇄한다.
  return (
    <main className={styles.shell}>
      <IssuePrint selection={selection} view={view} autoPrint={autoPrint}>
        <ConceptBlankPaper
          code={
            sheets.length && selection.pick === undefined
              ? encodeSheetCode(selection, bank)
              : undefined
          }
          sheets={sheets}
          view={view}
        />
      </IssuePrint>
    </main>
  );
}

"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ConceptUnit } from "@/contracts/conceptAdmin.contract";
import {
  batchResponseSchema,
  productionReceiptSchema,
  productionResponseSchema,
  signedProductionSchema,
  PRODUCTION_MAX_BYTES,
  type ProductionView,
  type BatchRequest,
  type BatchView,
} from "@/contracts/conceptProduction.contract";
import { requestJson, messageOf, type Load } from "./conceptRequest";
import { BatchPreview, BatchReceipt } from "./ConceptBatchPreview";
import { BatchPicker } from "./ConceptBatchPicker";
import { RegisterForm, type PanelNotice } from "./ConceptUnitPanel";
import Icon from "./WorkspaceIcon";
import WorkProgress from "./WorkProgress";
import WorkspacePageHeader from "./WorkspacePageHeader";
import ws from "./Workroom.module.css";
import s from "./ConceptView.module.css";

const stages = ["제작 목록", "강의 고르기", "미리 보기", "등록 · 게시"];
const post = (input: BatchRequest) =>
  requestJson("/api/concept/batch", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(30_000),
  });
function receivedAt(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

function ProductionSummary({
  list,
  onInspect,
  disabled,
}: {
  disabled: boolean;
  list: ProductionView;
  onInspect: (button: HTMLButtonElement) => void;
}) {
  const { rows } = list;
  const grade = (r: ProductionView["rows"][number]) => r.grade || "차시 미확인";
  const grades = [...new Set(rows.map(grade))].sort((a, b) =>
    a.localeCompare(b, "ko"),
  );
  const count = (action: ProductionView["rows"][number]["action"]) =>
    rows.filter((r) => r.action === action).length;
  const blocked = rows.filter(
    (r) => r.action === "mismatch" || r.action === "blocked",
  );
  const first = blocked[0];
  return (
    <section className={s.stack}>
      <div className={s.pair}>
        <h2>제작 목록</h2>
        <small>제작 도구에서 받음 · {receivedAt(list.receivedAt)}</small>
      </div>
      <div className={s.tableCard}>
        <table
          className={`${s.table} ${s.sourceTable}`}
          aria-label="제작 목록 요약"
        >
          <thead>
            <tr>
              {["학년", "제작", "업로드", "게시 가능", "영상 불일치"].map(
                (label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {grades.map((g) => {
              const group = rows.filter((r) => grade(r) === g);
              return (
                <tr key={g}>
                  <td>
                    <b>{g}</b>
                  </td>
                  <td>{group.length}편</td>
                  <td>{group.filter((r) => r.privacy).length}편</td>
                  <td>{group.filter((r) => r.ready).length}편</td>
                  <td>
                    {group.filter((r) => r.action === "mismatch").length}편
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={s.info}>
        <b>
          {grades.every((g) => g.startsWith("중")) ? "중등" : "전체"}{" "}
          {rows.length}편 · 업로드 {rows.filter((r) => r.privacy).length}편
        </b>
        <p>
          새로 등록 {count("create")}편 · 초안에 주소 연결 {count("attach")}편 ·
          이미 게시 {rows.filter((r) => r.status === "published").length}편 ·
          내림 {rows.filter((r) => r.status === "archived").length}편 · 영상
          불일치 {count("mismatch")}편
        </p>
      </div>
      {first && (
        <div className={s.card}>
          <h3 className={s.warning}>확인이 필요한 강의</h3>
          <p>
            {grade(first)} · {first.title}
            {blocked.length > 1 ? ` 외 ${blocked.length - 1}편` : ""}
          </p>
          <small>
            {first.action === "mismatch"
              ? "올린 영상과 현재 제작본이 다릅니다. 이번 등록에서 제외합니다."
              : first.reason}
          </small>
          <button
            type="button"
            className={s.link}
            disabled={disabled}
            onClick={(e) => onInspect(e.currentTarget)}
          >
            다른 제작본 확인
            <Icon name="chevron" size={14} />
          </button>
        </div>
      )}
    </section>
  );
}

type Props = {
  unit: ConceptUnit | null;
  busy: boolean;
  notice: PanelNotice | null;
  manual: boolean;
  onManual: (open: boolean) => void;
  onRegister: (raw: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onClose: () => void;
};

export default function ConceptBatch({
  unit,
  busy,
  notice,
  manual,
  onManual,
  onRegister,
  onRefresh,
  onClose,
}: Props) {
  const [source, setSource] = useState<Load<ProductionView | null>>({
    status: "loading",
  });
  const [ids, setIds] = useState<string[]>([]);
  const [picker, setPicker] = useState<"all" | "attention" | null>(null);
  const [preview, setPreview] = useState<BatchView | null>(null);
  const [receipt, setReceipt] = useState<BatchView | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [exception, setException] = useState(false);
  const [fileOpen, setFileOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const fetching = useRef(0),
    writing = useRef(false);
  const load = useCallback((signal?: AbortSignal) => {
    const request = ++fetching.current;
    return requestJson(
      "/api/concept/production",
      signal
        ? { signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) }
        : undefined,
    )
      .then((body) => {
        if (signal?.aborted || request !== fetching.current) return;
        const { data } = productionResponseSchema.parse(body);
        setSource({ status: "ready", data });
        setIds(
          data?.rows.filter((row) => row.ready).map((row) => row.lectureId) ??
            [],
        );
      })
      .catch((error) => {
        if (!signal?.aborted && request === fetching.current)
          setSource({ status: "error", message: messageOf(error) });
      });
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const list = source.status === "ready" ? source.data : null;
  const hasDraft = list?.rows.some((r) => r.action === "draft");
  const selected = list?.rows.filter((r) => ids.includes(r.lectureId)) ?? [];
  const initial = list?.rows.every(
    (r) => r.ready === ids.includes(r.lectureId),
  );
  const stage = receipt ? 3 : picker ? 1 : preview ? 2 : 0;
  const disabled = busy || pending;
  const choose = (button: HTMLButtonElement, attention = false) => {
    opener.current = button;
    setPicker(attention ? "attention" : "all");
  };
  function reload() {
    setReceipt(null);
    setPreview(null);
    setError("");
    setFile(null);
    setFileOpen(false);
    onManual(false);
    setSource({ status: "loading" });
    void load();
  }
  async function confirm(publish?: boolean) {
    if (writing.current || !list || !ids.length || error || receipt) return;
    const selection = { revision: list.revision, ids };
    let input: BatchRequest;
    if (publish === undefined) input = { action: "preview", ...selection };
    else {
      if (!preview) return;
      input = {
        action: "apply",
        ...selection,
        publish,
        planId: preview.planId,
      };
    }
    writing.current = true;
    setPending(true);
    try {
      const { data } = batchResponseSchema.parse(await post(input));
      if (input.action === "preview") setPreview(data);
      else {
        setReceipt(data);
        setPreview(null);
        await onRefresh();
      }
    } catch (e) {
      setPreview(null);
      setError(
        e instanceof Error && e.name === "Error"
          ? e.message
          : input.action === "apply"
            ? "저장 결과를 확인하지 못했습니다. 목록을 다시 불러오세요."
            : "미리 보기를 불러오지 못했습니다.",
      );
      if (input.action === "apply") await onRefresh();
    } finally {
      writing.current = false;
      setPending(false);
    }
  }
  async function importFile() {
    if (writing.current || !file) return;
    writing.current = true;
    setPending(true);
    setError("");
    try {
      if (file.size > PRODUCTION_MAX_BYTES)
        throw new Error("제작 목록 파일은 1MiB까지 받습니다.");
      const parsed = signedProductionSchema.safeParse(
        JSON.parse(await file.text()),
      );
      if (!parsed.success)
        throw new Error("서명한 제작 목록 파일을 선택하세요.");
      productionReceiptSchema.parse(
        await post({ action: "import", document: parsed.data }),
      );
      reload();
      await onRefresh();
    } catch (e) {
      setError(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "제작 목록 파일을 확인하세요.",
      );
    } finally {
      writing.current = false;
      setPending(false);
    }
  }
  return (
    <>
      <WorkspacePageHeader
        title="강의 묶음 등록"
        description="업로드 후 제작 도구가 보낸 강의와 유튜브 주소를 확인하고 게시합니다."
      >
        <button
          type="button"
          className={ws.outlineButton}
          onClick={onClose}
          disabled={disabled}
        >
          <span className={s.back}>
            <Icon name="chevron" size={16} />
          </span>
          이번 주 진도
        </button>
      </WorkspacePageHeader>
      <ol className={s.steps} aria-label="등록 순서">
        {stages.map((name, i) => (
          <li
            key={name}
            aria-current={stage === i ? "step" : undefined}
            data-complete={stage > i}
          >
            <b>{stage > i ? <Icon name="check" size={14} /> : i + 1}</b>
            {name}
          </li>
        ))}
      </ol>
      {(error || source.status === "error") && (
        <div className={s.errorPanel} role="alert">
          {error || (source.status === "error" && source.message)}
          <button
            type="button"
            className={ws.outlineButton}
            onClick={reload}
            disabled={disabled}
          >
            목록 다시 불러오기
          </button>
        </div>
      )}
      {source.status === "loading" ? (
        <WorkProgress label="제작 목록을 불러오는 중입니다…" />
      ) : receipt ? (
        <BatchReceipt data={receipt} onReload={reload} />
      ) : preview ? (
        <BatchPreview
          data={preview}
          busy={disabled}
          onApply={(publish) => void confirm(publish)}
          onChoose={choose}
        />
      ) : (
        <div className={s.chooseGrid}>
          {list ? (
            <ProductionSummary
              list={list}
              disabled={disabled || !!error}
              onInspect={(button) => choose(button, true)}
            />
          ) : (
            <section className={s.card}>
              <h2>제작 목록</h2>
              {source.status === "ready" && (
                <>
                  <p>목록 없음</p>
                  <small>제작 도구가 보낸 강의가 여기에 표시됩니다.</small>
                </>
              )}
              {source.status === "ready" && (
                <button
                  type="button"
                  className={s.link}
                  onClick={reload}
                  disabled={disabled}
                >
                  목록 다시 불러오기
                </button>
              )}
            </section>
          )}
          <div className={s.stack}>
            {list && (
              <section className={`${s.card} ${s.stack}`}>
                <h2>강의 고르기</h2>
                <p>
                  {selected[0] ? (
                    <>
                      <b>
                        {ids.length}편 {initial ? "기본 " : ""}선택
                      </b>{" "}
                      · {selected[0].title}
                      {ids.length > 1 ? ` 외 ${ids.length - 1}편` : ""}
                    </>
                  ) : (
                    "게시 가능한 강의가 없습니다."
                  )}
                </p>
                <small>
                  {ids.length
                    ? "제작본과 일치하고 게시할 수 있는 강의가 기본으로 선택됩니다. 주소가 없으면 직접 고른 강의만 초안으로 저장합니다."
                    : hasDraft
                      ? "주소가 없는 강의는 직접 고르면 초안으로만 저장할 수 있습니다."
                      : "목록에서 보류 사유와 기존 등록 상태를 확인하세요."}
                </small>
                <div className={s.actions}>
                  <button
                    type="button"
                    className={ws.outlineButton}
                    onClick={(e) => choose(e.currentTarget)}
                    disabled={disabled || !!error}
                  >
                    {ids.length
                      ? "선택 바꾸기"
                      : hasDraft
                        ? "강의 고르기"
                        : "목록 확인"}
                  </button>
                  {ids.length > 0 && (
                    <button
                      type="button"
                      className={ws.primaryButton}
                      disabled={disabled || !!error}
                      onClick={() => void confirm()}
                    >
                      미리 보기
                      <Icon name="arrow" size={16} />
                    </button>
                  )}
                </div>
              </section>
            )}
            <section>
              <button
                type="button"
                className={s.quiet}
                disabled={disabled}
                aria-expanded={exception}
                onClick={() => setException(!exception)}
              >
                <Icon name="down" size={16} />
                제작 목록을 쓸 수 없을 때
              </button>
              {exception && (
                <div className={s.stack}>
                  <div className={s.actions}>
                    <button
                      type="button"
                      className={s.link}
                      disabled={disabled}
                      onClick={() => {
                        onManual(false);
                        setFileOpen(true);
                      }}
                    >
                      목록 파일 가져오기
                      <Icon name="chevron" size={14} />
                    </button>
                    <button
                      type="button"
                      className={s.link}
                      disabled={disabled}
                      onClick={() => {
                        setFileOpen(false);
                        onManual(true);
                      }}
                    >
                      한 편만 등록
                      <Icon name="chevron" size={14} />
                    </button>
                  </div>
                  {fileOpen && (
                    <section className={s.card}>
                      <label className={s.field}>
                        서명한 제작 목록
                        <input
                          type="file"
                          accept=".json,application/json"
                          disabled={disabled}
                          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      <p className={s.sideNote}>
                        15분 안에 만든 목록으로 전체 제작 목록을 교체합니다.
                        등록과 게시는 따로 확정합니다.
                      </p>
                      <button
                        type="button"
                        disabled={!file || disabled}
                        className={ws.outlineButton}
                        onClick={() => void importFile()}
                      >
                        목록 가져오기
                      </button>
                    </section>
                  )}
                  {(manual || notice) && (
                    <section aria-label="한 편만 등록" className={s.card}>
                      {manual && (
                        <RegisterForm
                          unit={unit}
                          busy={disabled}
                          onSubmit={async (raw) => {
                            await onRegister(raw);
                            await load();
                          }}
                          onCancel={() => onManual(false)}
                        />
                      )}
                      {notice && (
                        <p
                          role={notice.kind === "error" ? "alert" : "status"}
                          className={
                            notice.kind === "error" ? s.noticeError : s.noticeOk
                          }
                        >
                          {notice.text}
                        </p>
                      )}
                    </section>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
      {picker && list && (
        <BatchPicker
          rows={list.rows}
          ids={ids}
          attention={picker === "attention"}
          returnFocus={opener}
          onClose={() => setPicker(null)}
          onPick={(selected) => {
            setIds(selected);
            setPicker(null);
            setPreview(null);
          }}
        />
      )}
    </>
  );
}

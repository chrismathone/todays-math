import { useState, type ReactNode } from "react";
import { ENGLISH_GRADES } from "@/contracts/english.contract";
import {
  englishPassageListResponseSchema,
  englishPassageResponseSchema,
  type EnglishBankMakerSeed,
  type EnglishPassageDetail,
} from "@/contracts/englishBank.contract";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import w from "@/components/unified/Workroom.module.css";
import { bankUrl, useBankQuery } from "./bankClient";
import { BankError, BankLoading, BankPagination } from "./BankFeedback";
import PassageEditor from "./PassageEditor";
import PassageImport from "./PassageImport";
import {
  PassageArchive,
  passageMakerPath,
  PassageRights,
  PassageUse,
} from "./PassageActions";
import LibraryFrame, { LibraryEmpty, LibraryRow } from "./LibraryFrame";
import m from "../maker/maker.module.css";
import l from "./library.module.css";
import b from "./EnglishResourceBank.module.css";

type Editor = (
  | { kind: "create" }
  | { kind: "import" }
  | { kind: "edit" | "rights"; passage: EnglishPassageDetail }
) & { key: string };
export default function PassageBank({
  active,
  allowedMenus,
  busy,
  guard,
  onState,
  onUsePassage,
  onOpenSet,
  onNotice,
  nav,
  kinds,
  startRegister = false,
  onRegisterListening,
}: {
  active: boolean;
  allowedMenus: WorkspaceMenu[];
  busy: boolean;
  guard: (action: () => void) => void;
  onState: (dirty: boolean, busy: boolean) => void;
  onUsePassage: (seed: EnglishBankMakerSeed) => void;
  onOpenSet: (id: string) => void;
  onNotice?: (message: string) => void;
  /** 머리의 탭 */
  nav?: ReactNode;
  /** 지문 | 듣기 고르기 */
  kinds?: ReactNode;
  /** 등록 칸을 연 채로 시작한다 — 빈 듣기 자료함에서 «지문 등록»을 눌러 왔을 때 */
  startRegister?: boolean;
  onRegisterListening?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState("");
  const [source, setSource] = useState("");
  const [archived, setArchived] = useState("false");
  const [filter, setFilter] = useState({
    q: "",
    grade: "",
    source: "",
    archived: "false",
  });
  const [cursors, setCursors] = useState<string[]>([""]);
  const [generation, setGeneration] = useState(0);
  const [selected, setSelected] = useState("");
  const [saved, setSaved] = useState<EnglishPassageDetail | null>(null);
  const [editor, setEditor] = useState<Editor | null>(() =>
    startRegister ? { kind: "create", key: crypto.randomUUID() } : null,
  );
  const [actionError, setActionError] = useState("");
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const canMake = allowedMenus.includes("english-maker");
  const canMaterials = canMake || allowedMenus.includes("english-school");
  const canSets = allowedMenus.includes("english-library");
  const list = useBankQuery(
    active
      ? bankUrl("/api/english/passages", {
          ...filter,
          cursor: cursors[cursors.length - 1],
          limit: 20,
        })
      : null,
    englishPassageListResponseSchema,
    generation,
  );
  const detail = useBankQuery(
    active && selected ? `/api/english/passages/${selected}` : null,
    englishPassageResponseSchema,
    generation,
  );
  const passage =
    detail.status === "ready" && detail.data.data.id === selected
      ? detail.data.data
      : saved?.id === selected
        ? saved
        : null;
  const closeEditor = () => {
    setEditor(null);
    onState(false, false);
  };
  const select = (id: string) =>
    guard(() => {
      closeEditor();
      setSelected(id);
      setSaved(null);
      setNotice("");
      setActionError("");
    });
  const reloadDetail = () =>
    guard(() => {
      closeEditor();
      setSaved(null);
      setGeneration((v) => v + 1);
    });
  const finish = (value: EnglishPassageDetail, candidateIds: string[] = []) => {
    closeEditor();
    setActionError("");
    setSelected(value.id);
    setSaved(value);
    setDuplicates(candidateIds);
    setGeneration((v) => v + 1);
    const message = value.archivedAt
      ? "보관을 해제했습니다. 과거 원문과 사용 이력은 보존됩니다."
      : "지문을 저장했습니다.";
    setNotice(message);
    onNotice?.(message);
  };
  const applyFilter = (patch: Partial<typeof filter> = {}) => {
    setFilter({
      q: query.trim(),
      grade,
      source: source.trim(),
      archived,
      ...patch,
    });
    setCursors([""]);
  };
  const filtered = Boolean(
    filter.q || filter.grade || filter.source || filter.archived === "true",
  );
  const empty =
    list.status === "ready" &&
    !list.data.data.length &&
    !filtered &&
    cursors.length === 1 &&
    !editor &&
    !selected;
  const register = (
    <>
      <button
        type="button"
        className={w.primaryButton}
        disabled={busy}
        onClick={() =>
          guard(() => {
            setEditor({ kind: "create", key: crypto.randomUUID() });
            onState(false, false);
            setNotice("");
          })
        }
      >
        지문 등록
      </button>
      {empty && onRegisterListening ? (
        <button
          type="button"
          className={w.outlineButton}
          disabled={busy}
          onClick={onRegisterListening}
        >
          듣기 등록
        </button>
      ) : null}
      {canMaterials || canSets ? (
        <button
          type="button"
          className={w.outlineButton}
          disabled={busy}
          onClick={() =>
            guard(() => {
              setEditor({ kind: "import", key: crypto.randomUUID() });
              onState(false, false);
              setNotice("");
            })
          }
        >
          기존 자료 가져오기
        </button>
      ) : null}
    </>
  );
  const open = passage && !editor ? passage : null;
  const path = open ? passageMakerPath(open) : null;
  const confirmedRights = open?.rights.status === "confirmed";
  const allowed = (use: "generation_input" | "external_model") =>
    open?.rights.allowedUses.includes(use) ? "허용" : "미확인";
  return (
    <LibraryFrame
      name="지문"
      nav={nav}
      kinds={kinds}
      loading={list.status === "loading"}
      foot={empty ? null : register}
      actions={
        open && !open.archivedAt ? (
          <>
            <button
              type="button"
              className={w.outlineButton}
              disabled={busy}
              onClick={() =>
                setEditor({
                  kind: "edit",
                  passage: open,
                  key: crypto.randomUUID(),
                })
              }
            >
              원문 편집
            </button>
            <PassageArchive
              passage={open}
              onSaved={finish}
              onState={onState}
              locked={busy}
            />
            {canMake && open.text.length <= 24_000 ? (
              <PassageUse
                key={`${open.id}-${open.revision}`}
                active={active}
                passage={open}
                onUse={onUsePassage}
                onState={onState}
                onError={setActionError}
                locked={busy}
              />
            ) : null}
          </>
        ) : null
      }
      notice={
        <>
          {notice ? (
            <p role="status" className={m.strip}>
              {notice}
            </p>
          ) : null}
          {open && actionError ? (
            <p role="alert" className={m.strip} data-tone="danger">
              {actionError}
            </p>
          ) : null}
        </>
      }
      filters={
        <form
          className={l.filters}
          aria-label="지문 검색"
          onSubmit={(event) => {
            event.preventDefault();
            applyFilter();
          }}
        >
          <div className={l.search}>
            <input
              type="search"
              aria-label="제목·원문 검색"
              maxLength={200}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="찾기"
            />
            <button type="submit" className={w.outlineButton}>
              검색
            </button>
          </div>
          <select
            aria-label="학년"
            value={grade}
            onChange={(event) => {
              setGrade(event.target.value);
              applyFilter({ grade: event.target.value });
            }}
          >
            <option value="">학년</option>
            {ENGLISH_GRADES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input
            aria-label="출처"
            maxLength={255}
            value={source}
            onChange={(event) => setSource(event.target.value)}
            placeholder="출처"
          />
          <select
            aria-label="보관 상태"
            className={l.wide}
            value={archived}
            onChange={(event) => {
              setArchived(event.target.value);
              applyFilter({ archived: event.target.value });
            }}
          >
            <option value="false">보관 중</option>
            <option value="true">보관 해제</option>
          </select>
        </form>
      }
      list={
        list.status === "loading" ? (
          <BankLoading />
        ) : list.status === "error" ? (
          <BankError
            message={list.message}
            onRetry={() => setGeneration((v) => v + 1)}
          />
        ) : (
          <>
            <div className={l.count}>
              <p role="status">이 페이지 {list.data.data.length}개</p>
              <button
                type="button"
                className={m.textButton}
                aria-label="목록 새로고침"
                onClick={() => setGeneration((v) => v + 1)}
              >
                새로고침
              </button>
            </div>
            {list.data.data.length ? (
              <ul className={l.list} aria-label="지문 검색 결과">
                {list.data.data.map((item) => (
                  <LibraryRow
                    key={item.id}
                    title={item.title}
                    side={item.grade ?? "미지정"}
                    selected={selected === item.id}
                    disabled={busy}
                    onSelect={() => select(item.id)}
                  />
                ))}
              </ul>
            ) : filtered || cursors.length > 1 ? (
              <p className={`${b.note} ${l.pad}`}>
                조건에 맞는 지문이 없습니다.
              </p>
            ) : null}
            {cursors.length > 1 || list.data.meta.nextCursor ? (
              <div className={l.pad}>
                <BankPagination
                  page={cursors.length}
                  hasNext={Boolean(list.data.meta.nextCursor)}
                  onPrevious={() => setCursors((v) => v.slice(0, -1))}
                  onNext={() => {
                    if (list.data.meta.nextCursor)
                      setCursors((v) => [...v, list.data.meta.nextCursor!]);
                  }}
                />
              </div>
            ) : null}
          </>
        )
      }
    >
      {editor ? (
        <div className={l.form}>
          {editor.kind === "create" || editor.kind === "edit" ? (
            <PassageEditor
              key={editor.key}
              initial={editor.kind === "edit" ? editor.passage : undefined}
              onSaved={finish}
              onState={onState}
              onCancel={() => guard(closeEditor)}
              onReload={reloadDetail}
            />
          ) : editor.kind === "import" ? (
            <PassageImport
              active={active}
              canMaterials={canMaterials}
              canSets={canSets}
              onSaved={finish}
              onState={onState}
              onCancel={() => guard(closeEditor)}
            />
          ) : (
            <PassageRights
              key={`rights-${editor.passage.id}`}
              passage={editor.passage}
              onSaved={finish}
              onState={onState}
              onCancel={() => guard(closeEditor)}
            />
          )}
        </div>
      ) : empty ? (
        <LibraryEmpty>{register}</LibraryEmpty>
      ) : !selected ? (
        <div className={l.empty}>
          <p>지문을 선택하세요</p>
        </div>
      ) : !open ? (
        <div className={l.form}>
          {detail.status === "error" ? (
            <BankError
              message={detail.message}
              onRetry={() => setGeneration((v) => v + 1)}
            />
          ) : (
            <BankLoading />
          )}
        </div>
      ) : (
        <>
          <header className={l.head}>
            <h2>{open.title}</h2>
            <p>
              {open.grade ?? "학년 미지정"} ·{" "}
              {open.source.label || "출처 미입력"} ·{" "}
              {open.text.trim().split(/\s+/u).length}단어 · 원문 버전{" "}
              {open.textRevision}
            </p>
            {open.source.url && (
              <a
                className={m.textButton}
                href={open.source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                출처 페이지 열기 ↗
              </a>
            )}
          </header>
          <div className={l.body}>
            <div className={l.read}>
              {detail.status === "error" && (
                <BankError message={detail.message} onRetry={reloadDetail} />
              )}
              {open.archivedAt && (
                <p className={b.notice}>
                  보관 해제한 지문입니다. 과거 원문과 사용 이력을 열람할 수
                  있습니다.
                </p>
              )}
              {open.text.length > 24_000 ? (
                <p className={b.notice}>
                  24,000자 초과 지문은 보관·열람 전용입니다. 제작하려면 발췌문을
                  별도 지문으로 등록해 주세요.
                </p>
              ) : open.text.length > 18_000 ? (
                <p className={b.notice}>
                  18,000자 초과 지문은 원문 복원으로만 제작할 수 있습니다.
                </p>
              ) : null}
              <div className={l.text} aria-label="원문">
                {open.text}
              </div>
            </div>
            <div className={l.info}>
              <section aria-label="이용 범위">
                <div className={l.infoHead}>
                  <h3>이용 범위</h3>
                  {!open.archivedAt && (
                    <button
                      type="button"
                      className={`${w.outlineButton} ${l.small}`}
                      disabled={busy}
                      onClick={() =>
                        setEditor({
                          kind: "rights",
                          passage: open,
                          key: crypto.randomUUID(),
                        })
                      }
                    >
                      {confirmedRights ? "근거 고치기" : "이용 근거 확인"}
                    </button>
                  )}
                </div>
                {confirmedRights && <p>{open.rights.basis}</p>}
                <dl className={l.facts}>
                  <dt>문제 제작</dt>
                  <dd>{allowed("generation_input")}</dd>
                  <dt>외부 모델 전송</dt>
                  <dd>{allowed("external_model")}</dd>
                  {confirmedRights && open.rights.confirmedAt && (
                    <>
                      <dt>확인일</dt>
                      <dd>{open.rights.confirmedAt.slice(0, 10)}</dd>
                    </>
                  )}
                </dl>
                {canMake &&
                !open.archivedAt &&
                open.text.length <= 24_000 &&
                path !== "api" ? (
                  <p className={b.note}>
                    {!path
                      ? "이용 근거를 확인하면 문제를 만들 수 있습니다."
                      : open.text.length <= 18_000
                        ? "외부 모델 전송이 미확인이라 원문 복원으로 엽니다."
                        : "원문 복원으로 엽니다."}
                  </p>
                ) : null}
              </section>
              {open.importedFrom && (
                <section aria-label="가져온 경로">
                  <h3>가져온 경로</h3>
                  <p>
                    {open.importedFrom.kind === "material"
                      ? "시험 자료"
                      : open.importedFrom.textKind === "sourcePassage"
                        ? "세트에 기록된 입력 원문"
                        : "세트의 제작 지문"}
                  </p>
                </section>
              )}
              <section aria-label="지문 사용 이력">
                <h3>만든 문제</h3>
                {open.usages.length ? (
                  <ul className={l.usages}>
                    {open.usages.map((usage) => (
                      <li key={usage.setId}>
                        <div className={l.infoHead}>
                          <strong>{usage.title}</strong>
                          {canSets && (
                            <button
                              type="button"
                              className={`${w.outlineButton} ${l.small}`}
                              aria-label={`${usage.title} 열기`}
                              onClick={() =>
                                guard(() => onOpenSet(usage.setId))
                              }
                            >
                              열기
                            </button>
                          )}
                        </div>
                        <p className={b.meta}>
                          원문 버전 {usage.textRevision} ·{" "}
                          {usage.sourceSnapshot.label || "출처 미입력"} ·{" "}
                          {usage.createdAt.slice(0, 10)}
                        </p>
                        <details>
                          <summary>제작에 사용한 원문</summary>
                          <div className={l.text}>{usage.textSnapshot}</div>
                        </details>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={b.note}>만든 문제가 없습니다.</p>
                )}
              </section>
              {duplicates.some((id) => id !== selected) && (
                <section aria-label="같은 본문">
                  <h3>같은 본문</h3>
                  <p className={b.note}>
                    자동으로 합치지 않았습니다. 출처와 원문을 확인해 주세요.
                  </p>
                  <div className={b.actions}>
                    {duplicates
                      .filter((id) => id !== selected)
                      .map((id, index) => (
                        <button
                          key={id}
                          type="button"
                          className={`${w.outlineButton} ${l.small}`}
                          onClick={() => select(id)}
                        >
                          중복 후보 {index + 1} 열기
                        </button>
                      ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </LibraryFrame>
  );
}

import { useCallback, useRef, useState, type ReactNode } from "react";
import { ENGLISH_GRADES } from "@/contracts/english.contract";
import { englishListeningBankResponseSchema } from "@/contracts/englishBank.contract";
import w from "@/components/unified/Workroom.module.css";
import m from "../maker/maker.module.css";
import { bankUrl, useBankQuery } from "./bankClient";
import { BankError, BankLoading, BankPagination } from "./BankFeedback";
import { ListeningAssessmentImport } from "./ListeningAssessmentImport";
import ListeningBankMaterial from "./ListeningBankMaterial";
import LibraryFrame, { LibraryEmpty, LibraryRow } from "./LibraryFrame";
import b from "./EnglishResourceBank.module.css";
import l from "./library.module.css";

export default function ListeningBank({
  active,
  onOpenListening,
  onState,
  nav,
  kinds,
  startRegister = false,
  onRegisterPassage,
}: {
  active: boolean;
  onOpenListening: (id: string) => void;
  onState?: (dirty: boolean, busy: boolean) => void;
  nav?: ReactNode;
  kinds?: ReactNode;
  /** 등록 칸을 연 채로 시작한다 — 빈 지문 자료함에서 «듣기 등록»을 눌러 왔을 때 */
  startRegister?: boolean;
  onRegisterPassage?: () => void;
}) {
  const [registering, setRegistering] = useState(startRegister);
  const [uploadBusy, setUploadBusy] = useState(false);
  const work = useRef({
    upload: { dirty: false, busy: false },
    basket: { dirty: false, busy: false },
  });
  const reportUpload = useCallback(
    (dirty: boolean, busy: boolean) => {
      work.current.upload = { dirty, busy };
      setUploadBusy(busy);
      onState?.(
        dirty || work.current.basket.dirty,
        busy || work.current.basket.busy,
      );
    },
    [onState],
  );
  const reportBasket = useCallback(
    (dirty: boolean, busy: boolean) => {
      work.current.basket = { dirty, busy };
      onState?.(
        dirty || work.current.upload.dirty,
        busy || work.current.upload.busy,
      );
    },
    [onState],
  );
  const [kind, setKind] = useState<"own" | "authored" | "reconstructed">("own");
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [year, setYear] = useState("");
  const [round, setRound] = useState("");
  const [filter, setFilter] = useState({
    q: "",
    level: "",
    year: "",
    round: "",
  });
  const [cursors, setCursors] = useState<string[]>([""]);
  const [generation, setGeneration] = useState(0);
  const [selected, setSelected] = useState("");
  const params = {
    q: filter.q,
    level: filter.level,
    year: filter.year,
    round: filter.round,
    origin:
      kind === "authored"
        ? "teacher_authored"
        : kind === "reconstructed"
          ? "audio_reconstructed"
          : "",
    cursor: cursors[cursors.length - 1],
    limit: 20,
  };
  const own = useBankQuery(
    active ? bankUrl("/api/english/listening/bank", params) : null,
    englishListeningBankResponseSchema,
    generation,
  );
  const result = own;
  // 서버 스위치(전국 원본 들이기)는 한 번 켜짐을 보면 이 화면 동안 유지한다 — 다시 읽는 동안 등록 중인 선택지가 사라지지 않게.
  const [nationalImport, setNationalImport] = useState(false);
  if (
    !nationalImport &&
    own.status === "ready" &&
    own.data.meta.nationalImport === true
  )
    setNationalImport(true);
  const applyFilter = (patch: Partial<typeof filter> = {}) => {
    setFilter({ q: query.trim(), level, year, round, ...patch });
    setCursors([""]);
    setSelected("");
  };
  const filtered = Boolean(
    filter.q || filter.level || filter.year || filter.round || kind !== "own",
  );
  const empty =
    result.status === "ready" &&
    !result.data.data.length &&
    !filtered &&
    cursors.length === 1 &&
    !registering &&
    !selected;
  const register = (
    <>
      <button
        type="button"
        className={w.primaryButton}
        aria-expanded={registering}
        disabled={uploadBusy}
        onClick={() => setRegistering((value) => !value)}
      >
        {registering ? "등록 닫기" : "듣기 등록"}
      </button>
      {empty && onRegisterPassage ? (
        <button
          type="button"
          className={w.outlineButton}
          onClick={onRegisterPassage}
        >
          지문 등록
        </button>
      ) : null}
    </>
  );
  return (
    <LibraryFrame
      name="듣기"
      nav={nav}
      kinds={kinds}
      loading={result.status === "loading"}
      foot={empty ? null : register}
      actions={
        selected && !registering ? (
          <button
            type="button"
            className={w.outlineButton}
            onClick={() => onOpenListening(selected)}
          >
            자료 수정
          </button>
        ) : null
      }
      filters={
        <form
          className={`${l.filters} ${l.three}`}
          aria-label="듣기 검색"
          onSubmit={(event) => {
            event.preventDefault();
            applyFilter();
          }}
        >
          <div className={l.search}>
            <input
              type="search"
              aria-label="듣기 자료·문항 검색"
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
            aria-label="듣기 출처"
            className={l.wide}
            value={kind}
            onChange={(event) => {
              setKind(event.target.value as typeof kind);
              setCursors([""]);
              setSelected("");
            }}
          >
            <option value="own">내 범위의 듣기 자료</option>
            <option value="authored">직접 작성한 문항</option>
            <option value="reconstructed">음원 기반 재구성 자료</option>
          </select>
          <select
            aria-label="듣기 학년"
            value={level}
            onChange={(event) => {
              setLevel(event.target.value);
              applyFilter({ level: event.target.value });
            }}
          >
            <option value="">학년</option>
            {ENGLISH_GRADES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input
            type="number"
            aria-label="연도"
            min={1900}
            max={2200}
            step={1}
            placeholder="연도"
            value={year}
            onChange={(event) => setYear(event.target.value)}
          />
          <input
            type="number"
            aria-label="회차"
            min={1}
            max={10}
            step={1}
            placeholder="회차"
            value={round}
            onChange={(event) => setRound(event.target.value)}
          />
        </form>
      }
      list={
        result.status === "loading" ? (
          <BankLoading />
        ) : result.status === "error" ? (
          <BankError
            message={result.message}
            onRetry={() => setGeneration((v) => v + 1)}
          />
        ) : (
          <>
            <div className={l.count}>
              <p role="status">이 페이지 {result.data.data.length}개</p>
              <button
                type="button"
                className={m.textButton}
                aria-label="목록 새로고침"
                onClick={() => setGeneration((v) => v + 1)}
              >
                새로고침
              </button>
            </div>
            {result.data.data.length ? (
              <ul className={l.list} aria-label="듣기 검색 결과">
                {result.data.data.map((item) => (
                  <LibraryRow
                    key={item.id}
                    title={item.title}
                    side={item.level || "미지정"}
                    selected={selected === item.id}
                    disabled={uploadBusy}
                    onSelect={() => {
                      setSelected(item.id);
                      setRegistering(false);
                    }}
                  />
                ))}
              </ul>
            ) : filtered || cursors.length > 1 ? (
              <p className={`${b.note} ${l.pad}`}>
                조건에 맞는 듣기 자료가 없습니다.
              </p>
            ) : null}
            {cursors.length > 1 || result.data.meta.nextCursor ? (
              <div className={l.pad}>
                <BankPagination
                  page={cursors.length}
                  hasNext={Boolean(result.data.meta.nextCursor)}
                  onPrevious={() => setCursors((v) => v.slice(0, -1))}
                  onNext={() => {
                    if (result.data.meta.nextCursor)
                      setCursors((v) => [...v, result.data.meta.nextCursor!]);
                  }}
                />
              </div>
            ) : null}
          </>
        )
      }
    >
      <div className={l.form} hidden={!registering}>
        <ListeningAssessmentImport
          active={active && registering}
          nationalImport={nationalImport}
          open={registering}
          onState={reportUpload}
          onImported={(id) => {
            setRegistering(false);
            setKind("own");
            setQuery("");
            setLevel("");
            setYear("");
            setRound("");
            setFilter({ q: "", level: "", year: "", round: "" });
            setCursors([""]);
            setSelected(id);
            setGeneration((value) => value + 1);
          }}
        />
      </div>
      {empty ? <LibraryEmpty>{register}</LibraryEmpty> : null}
      {/* 담은 문항이 남게 늘 붙여 둔다 — 등록 칸을 열거나 자료를 바꿔도 비지 않는다 */}
      <div className={l.material} hidden={registering || empty}>
        <ListeningBankMaterial
          active={active && !registering}
          setId={selected}
          onOpenListening={onOpenListening}
          onState={reportBasket}
        />
      </div>
    </LibraryFrame>
  );
}

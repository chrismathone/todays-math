import { useEffect, useRef, useState } from "react";
import {
  ENGLISH_BANK_PATH_LIMITS,
  englishPassagePrepareResponseSchema,
  englishPassageResponseSchema,
  type EnglishBankMakerSeed,
  type EnglishPassageDetail,
  type EnglishPassageRights,
} from "@/contracts/englishBank.contract";
import ConfirmDialog from "@/components/unified/ConfirmDialog";
import w from "@/components/unified/Workroom.module.css";
import s from "../EnglishStudio.module.css";
import { jsonInit, messageOf, requestEnglish } from "../englishClient";
import { BankError } from "./BankFeedback";
import b from "./EnglishResourceBank.module.css";

export function PassageRights({
  passage,
  onSaved,
  onState,
  onCancel,
}: {
  passage: EnglishPassageDetail;
  onSaved: (detail: EnglishPassageDetail) => void;
  onState: (dirty: boolean, busy: boolean) => void;
  onCancel: () => void;
}) {
  const [basis, setBasis] = useState(passage.rights.basis);
  const [generation, setGeneration] = useState(false);
  const [external, setExternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = basis !== passage.rights.basis || generation || external;
  useEffect(() => {
    onState(dirty, busy);
  }, [dirty, busy, onState]);
  async function confirm() {
    if (busy || !basis.trim() || !generation) return;
    setBusy(true);
    onState(dirty, true);
    setError("");
    const allowedUses: EnglishPassageRights["allowedUses"] = [
      "generation_input",
    ];
    if (external) allowedUses.push("external_model");
    try {
      const result = englishPassageResponseSchema.parse(
        await requestEnglish(
          `/api/english/passages/${passage.id}/rights`,
          jsonInit("POST", { revision: passage.revision, basis, allowedUses }),
        ),
      );
      onSaved(result.data);
    } catch (cause) {
      setError(messageOf(cause));
      onState(dirty, false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      aria-label="이용 근거 확인"
      onSubmit={(event) => {
        event.preventDefault();
        void confirm();
      }}
    >
      <h2>이용 근거 확인</h2>
      <p className={b.note}>
        무료 공개만으로 복제·변형이나 외부 모델 전송이 허용되는 것은 아닙니다.
        확인한 근거와 허용 범위를 기록해 주세요.
      </p>
      <fieldset className={b.fieldset} disabled={busy}>
        <label className={s.field}>
          이용 근거
          <textarea
            aria-label="이용 근거"
            required
            maxLength={2000}
            value={basis}
            onChange={(event) => setBasis(event.target.value)}
            placeholder="직접 작성, 이용 허락을 받은 범위 등"
          />
        </label>
        <div className={s.checks}>
          <label>
            <input
              type="checkbox"
              checked={generation}
              onChange={(event) => setGeneration(event.target.checked)}
            />
            문제 제작 입력에 사용할 수 있음
          </label>
          <label>
            <input
              type="checkbox"
              checked={external}
              onChange={(event) => setExternal(event.target.checked)}
            />
            외부 모델에 전송할 수 있음
          </label>
        </div>
      </fieldset>
      {error && <BankError message={error} />}
      <div className={b.actions}>
        <button
          type="submit"
          className={w.primaryButton}
          disabled={busy || !basis.trim() || !generation}
        >
          {busy ? "확인 중…" : "이용 근거 저장"}
        </button>
        <button
          type="button"
          className={w.outlineButton}
          disabled={busy}
          onClick={onCancel}
        >
          취소
        </button>
      </div>
    </form>
  );
}

/**
 * 이 지문을 어느 방식으로 여는가 — 이용 근거와 길이가 정한다(시험은 저장할 때 고른다).
 * 외부 모델 전송을 확인했고 AI 가 받는 길이면 AI로 만들기, 아니면 원문 복원, 근거가 없으면 열지 않는다.
 */
export function passageMakerPath(
  passage: EnglishPassageDetail,
): EnglishBankMakerSeed["path"] | null {
  const { status, allowedUses } = passage.rights;
  if (status !== "confirmed" || !allowedUses.includes("generation_input"))
    return null;
  if (
    allowedUses.includes("external_model") &&
    passage.text.length <= ENGLISH_BANK_PATH_LIMITS.api
  )
    return "api";
  return passage.text.length <= ENGLISH_BANK_PATH_LIMITS.cloze ? "cloze" : null;
}

export function PassageUse({
  active,
  passage,
  onUse,
  onState,
  onError,
  locked,
}: {
  active: boolean;
  passage: EnglishPassageDetail;
  onUse: (seed: EnglishBankMakerSeed) => void;
  onState: (dirty: boolean, busy: boolean) => void;
  onError: (message: string) => void;
  locked: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
    return () => {
      activeRef.current = false;
    };
  }, [active]);
  const path = passageMakerPath(passage);
  async function prepare() {
    if (busy || !active || !path) return;
    setBusy(true);
    onState(false, true);
    onError("");
    try {
      const result = englishPassagePrepareResponseSchema.parse(
        await requestEnglish(
          `/api/english/passages/${passage.id}/prepare`,
          jsonInit("POST", { path, textRevision: passage.textRevision }),
        ),
      );
      if (activeRef.current) {
        onState(false, false);
        onUse(result.data);
      }
    } catch (cause) {
      if (activeRef.current) onError(messageOf(cause));
    } finally {
      setBusy(false);
      onState(false, false);
    }
  }
  return (
    <button
      type="button"
      className={w.primaryButton}
      disabled={busy || locked || !active || !path}
      onClick={() => void prepare()}
    >
      {busy ? "여는 중…" : "이 지문으로 만들기"}
    </button>
  );
}

export function PassageArchive({
  passage,
  onSaved,
  onState,
  locked,
}: {
  passage: EnglishPassageDetail;
  onSaved: (detail: EnglishPassageDetail) => void;
  onState: (dirty: boolean, busy: boolean) => void;
  locked: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    onState(false, busy);
  }, [busy, onState]);
  async function archive() {
    if (busy) return;
    setBusy(true);
    onState(false, true);
    setError("");
    try {
      const result = englishPassageResponseSchema.parse(
        await requestEnglish(
          `/api/english/passages/${passage.id}`,
          jsonInit("DELETE", { revision: passage.revision }),
        ),
      );
      setOpen(false);
      onSaved(result.data);
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
      onState(false, false);
    }
  }
  return (
    <>
      <button
        ref={opener}
        type="button"
        className={w.outlineButton}
        disabled={locked}
        onClick={() => setOpen(true)}
      >
        보관 해제
      </button>
      {open && (
        <ConfirmDialog
          title="이 지문을 보관 해제할까요?"
          description="기본 목록에서 제외합니다. 과거 원문과 이미 만든 문제 세트, 사용 이력은 보존됩니다."
          confirmLabel="보관 해제"
          busy={busy}
          error={error}
          returnFocus={opener}
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            void archive();
          }}
        />
      )}
    </>
  );
}

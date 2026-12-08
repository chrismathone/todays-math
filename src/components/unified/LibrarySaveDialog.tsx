"use client";

import { useRef, useState } from "react";
import type {
  DocumentSharing,
  DocumentVisibility,
  StoredLibraryKind,
} from "@/contracts/privateWorkspace.contract";
import { storedDocumentKindLabel } from "@/contracts/privateWorkspace.contract";
import { workspaceLibraryLabel } from "@/contracts/accountAccess.contract";
import ConfirmDialog from "./ConfirmDialog";
import { cloudError } from "./privateCloudClient";
import s from "./LibrarySaveDialog.module.css";

/**
 * Only explicit saves open this dialog; automatic recovery never widens access.
 * `kind` is what gets stored — the title names the location, so the kind is shown on its own line.
 */
export function useLibrarySaveConfirmation(
  branchId: string | null | undefined,
  kind: StoredLibraryKind,
  save: (sharing?: DocumentSharing) => Promise<boolean | void>,
  initialVisibility: DocumentVisibility = "private",
  /** 문서가 바뀌면 이전 확인 창과 그 완료 콜백을 새 확인 창에서 분리한다. */
  identity: unknown = null,
) {
  const [opened, setOpened] = useState<{
    branchId: string;
    identity: unknown;
  } | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  return {
    requestSave: () => {
      if (!branchId) {
        void save().catch(() => {});
        return;
      }
      opener.current = document.activeElement as HTMLElement | null;
      setOpened({ branchId, identity });
    },
    dialog:
      opened && opened.branchId === branchId && opened.identity === identity ? (
        <LibrarySaveDialog
          branchId={opened.branchId}
          kind={kind}
          initialVisibility={initialVisibility}
          save={save}
          opener={opener}
          onClose={() =>
            setOpened((current) => (current === opened ? null : current))
          }
        />
      ) : null,
  };
}

function LibrarySaveDialog({
  branchId,
  kind,
  initialVisibility,
  save,
  opener,
  onClose,
}: {
  branchId: string;
  kind: StoredLibraryKind;
  initialVisibility: DocumentVisibility;
  save: (sharing?: DocumentSharing) => Promise<boolean | void>;
  opener: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const [visibility, setVisibility] = useState(initialVisibility);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const location = workspaceLibraryLabel(branchId);
  return (
    <ConfirmDialog
      title={`${location}에 저장`}
      description="공개 범위를 확인한 뒤 저장해 주세요. 공개한 자료는 같은 학원 선생님들이 사본으로 사용할 수 있습니다."
      confirmLabel="저장 확인"
      returnFocus={opener}
      busy={busy}
      error={error}
      onCancel={onClose}
      onConfirm={() => {
        void (async () => {
          setBusy(true);
          setError("");
          try {
            const saved = await save({
              visibility,
              sharedBranchId: visibility === "branch" ? branchId : null,
            });
            if (saved === false)
              setError(
                "저장하지 못했습니다. 자료의 저장 오류를 확인한 뒤 다시 시도해 주세요.",
              );
            else onClose();
          } catch (cause) {
            setError(cloudError(cause));
          } finally {
            setBusy(false);
          }
        })();
      }}
    >
      <dl className={s.facts}>
        <div>
          <dt>종류</dt>
          <dd>{storedDocumentKindLabel(kind)}</dd>
        </div>
        <div>
          <dt>저장 위치</dt>
          <dd>{location}</dd>
        </div>
      </dl>
      <fieldset className={s.visibility} disabled={busy}>
        <legend>학원 공개 범위</legend>
        <label>
          <input
            type="radio"
            name="document-visibility"
            checked={visibility === "private"}
            onChange={() => setVisibility("private")}
          />
          학원에 비공개
        </label>
        <label>
          <input
            type="radio"
            name="document-visibility"
            checked={visibility === "branch"}
            onChange={() => setVisibility("branch")}
          />
          학원에 공개
        </label>
      </fieldset>
    </ConfirmDialog>
  );
}

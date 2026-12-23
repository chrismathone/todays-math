"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import type { EnglishBankMakerSeed } from "@/contracts/englishBank.contract";
import s from "../EnglishStudio.module.css";
import MakerHead from "../maker/MakerHead";
import MakerTabs from "../maker/MakerTabs";
import m from "../maker/maker.module.css";
import { useBankDraftGuard } from "./BankDraftGuard";
import PassageBank from "./PassageBank";
import ListeningBank from "./ListeningBank";
import { LibraryKinds, type LibraryKind } from "./LibraryFrame";
import b from "./EnglishResourceBank.module.css";
import l from "./library.module.css";

export type EnglishResourceBankProps = {
  active?: boolean;
  allowedMenus: WorkspaceMenu[];
  onUsePassage: (seed: EnglishBankMakerSeed) => void;
  onOpenListening: (id: string) => void;
  onOpenSet: (id: string) => void;
  /** 문제 제작의 «만들기» 탭으로 */
  onOpenMaker?: () => void;
  onNotice?: (message: string) => void;
};

/** 문제 제작의 «자료함» 탭 — 지문과 듣기 자료를 찾고 등록하고, 지문은 만들기로 넘긴다(전 «자료은행» 메뉴). */
export default function EnglishResourceBank({
  active = true,
  allowedMenus,
  onUsePassage,
  onOpenListening,
  onOpenSet,
  onOpenMaker,
  onNotice,
}: EnglishResourceBankProps) {
  const [tab, setTab] = useState<LibraryKind>("passage");
  // 다른 쪽 «등록»을 눌러 넘어왔으면 그 쪽은 등록 칸을 연 채로 선다
  const [startRegister, setStartRegister] = useState(false);
  const [state, setState] = useState({ dirty: false, busy: false });
  const stateRef = useRef(state);
  const onState = useCallback((dirty: boolean, busy: boolean) => {
    stateRef.current = { dirty, busy };
    setState((old) =>
      old.dirty === dirty && old.busy === busy ? old : { dirty, busy },
    );
  }, []);
  const { guard, confirmation } = useBankDraftGuard(state.dirty, state.busy);
  const allowed = allowedMenus.includes("english-bank");
  // allowedMenus has already passed the account/pilot listening filter in the shell.
  const listeningAllowed =
    allowed && allowedMenus.includes("english-listening");
  const shownTab = listeningAllowed ? tab : "passage";
  useEffect(() => {
    if (!active || !allowed) return;
    const beforeLeave = (event: Event) => {
      if (stateRef.current.busy) {
        event.preventDefault();
        onNotice?.("자료를 저장하는 중입니다. 완료 후 이동해 주세요.");
      } else if (
        stateRef.current.dirty &&
        !window.confirm(
          "저장하지 않은 자료가 있습니다. 작성 내용은 유지됩니다. 다른 화면으로 이동할까요?",
        )
      )
        event.preventDefault();
    };
    window.addEventListener("english-bank-before-leave", beforeLeave);
    return () =>
      window.removeEventListener("english-bank-before-leave", beforeLeave);
  }, [active, allowed, onNotice]);
  const open = (kind: LibraryKind, register = false) =>
    guard(() => {
      onState(false, false);
      setStartRegister(register);
      setTab(kind);
    });
  const nav = (
    <MakerTabs
      screen="english-bank"
      menus={onOpenMaker ? allowedMenus : ["english-bank"]}
      onOpen={() => onOpenMaker?.()}
    />
  );
  const kinds = listeningAllowed ? (
    <LibraryKinds kind={shownTab} onChange={(kind) => open(kind)} />
  ) : null;
  return (
    <div
      className={`${s.studio} ${m.maker} ${b.root} ${l.library}`}
      hidden={!active}
    >
      {!allowed ? (
        <>
          <MakerHead />
          <p role="status" className={b.note}>
            자료함을 이용할 권한이 없습니다.
          </p>
        </>
      ) : (
        <>
          {shownTab === "passage" ? (
            <PassageBank
              active={active}
              allowedMenus={allowedMenus}
              busy={state.busy}
              guard={guard}
              onState={onState}
              onUsePassage={onUsePassage}
              onOpenSet={onOpenSet}
              onNotice={onNotice}
              nav={nav}
              kinds={kinds}
              startRegister={startRegister}
              onRegisterListening={
                listeningAllowed ? () => open("listening", true) : undefined
              }
            />
          ) : (
            <ListeningBank
              active={active && listeningAllowed}
              onOpenListening={onOpenListening}
              onState={onState}
              nav={nav}
              kinds={kinds}
              startRegister={startRegister}
              onRegisterPassage={() => open("passage", true)}
            />
          )}
          {confirmation}
        </>
      )}
    </div>
  );
}

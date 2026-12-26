"use client";

import { createContext } from "react";

/** 작업실 본문을 가려도 루트에 붙는 창과 showModal 창은 별도로 내려야 한다. */
export const WorkspaceMasked = createContext(false);

/** 계정이 있는 셸은 복귀시 읽은 로그인 결과를 나눠 쓴다. */
export const ConfirmWorkspaceOwner = createContext<() => Promise<boolean>>(
  async () => true,
);

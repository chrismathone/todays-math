import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";

import s from "./maker.module.css";

/** 문제 제작의 화면 둘 — 권한이 하나뿐이면 고를 것이 없으므로 그리지 않는다. */
export type MakerScreen = "english-maker" | "english-bank";
const SCREENS: { id: MakerScreen; label: string }[] = [
  { id: "english-maker", label: "만들기" },
  { id: "english-bank", label: "자료함" },
];

export default function MakerTabs({
  screen,
  menus,
  onOpen,
}: {
  screen: MakerScreen;
  menus: readonly WorkspaceMenu[];
  onOpen: (screen: MakerScreen) => void;
}) {
  const shown = SCREENS.filter((item) => menus.includes(item.id));
  if (shown.length < 2) return null;
  return (
    <nav aria-label="문제 제작 화면" className={s.tabs}>
      {shown.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-current={item.id === screen ? "page" : undefined}
          onClick={() => {
            if (item.id !== screen) onOpen(item.id);
          }}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}

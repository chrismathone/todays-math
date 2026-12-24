/** 과제가 어느 과목인가 — 윗줄 메뉴와 같은 그림. 듣기는 채운 표지, 지문은 테두리 표지 */
import { TabIcon } from "../StudentMobileNav";
import s from "./KindBadge.module.css";

export function KindBadge({ kind }: { kind: "listening" | "reading" }) {
  return (
    <span className={s.kind} data-kind={kind}>
      <TabIcon name={kind === "listening" ? "headphones" : "passage"} />
      {kind === "listening" ? "듣기" : "지문"}
    </span>
  );
}

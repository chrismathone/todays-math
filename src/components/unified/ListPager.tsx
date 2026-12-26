import Icon from "./WorkspaceIcon";
import w from "./Workroom.module.css";
import s from "./ListPager.module.css";

/** 목록 한 쪽의 줄 수 — 내 시험지 · 기출분석이 같이 쓴다(원장님 2026-12-26 «20개 정도»). */
export const LIST_PAGE_SIZE = 20;

/** 쪽 수 — 줄이 없어도 1쪽. */
export function pageCount(total: number, size = LIST_PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / size));
}

/**
 * 목록 아래 쪽 넘김 줄 — «120개 중 21–40 · 2 / 6쪽» + 앞 · 다음 단추.
 * 기출분석 목록의 것을 공용으로 옮겼다(2026-12-26). 쪽이 하나뿐이면 단추는 그대로 두되 눌리지 않는다.
 */
export default function ListPager({
  total,
  page,
  shown,
  size = LIST_PAGE_SIZE,
  busy = false,
  onPage,
}: {
  total: number;
  page: number;
  /** 이 쪽에 실제로 보이는 줄 수 */
  shown: number;
  size?: number;
  busy?: boolean;
  onPage: (page: number) => void;
}) {
  const pages = pageCount(total, size);
  const first = (page - 1) * size + 1;
  return (
    <div className={s.pager}>
      <span>
        {total}개 중 {first}–{first - 1 + shown} · {page} / {pages}쪽
      </span>
      <span>
        <button
          type="button"
          className={`${w.outlineButton} ${s.pageButton}`}
          aria-label="앞 쪽"
          disabled={page <= 1 || busy}
          onClick={() => onPage(page - 1)}
        >
          <span className={s.backIcon}>
            <Icon name="chevron" size={18} />
          </span>
        </button>
        <button
          type="button"
          className={`${w.outlineButton} ${s.pageButton}`}
          aria-label="다음 쪽"
          disabled={page >= pages || busy}
          onClick={() => onPage(page + 1)}
        >
          <Icon name="chevron" size={18} />
        </button>
      </span>
    </div>
  );
}

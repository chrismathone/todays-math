import type { BatchView } from "@/contracts/conceptProduction.contract";
import { Flag } from "./ConceptParts";
import { VideoAddress } from "./ConceptBatchPicker";
import { mmss } from "./conceptFormat";
import Icon from "./WorkspaceIcon";
import ws from "./Workroom.module.css";
import s from "./ConceptView.module.css";

export function BatchPreview({
  data,
  busy,
  onChoose,
  onApply,
}: {
  data: BatchView;
  busy: boolean;
  onChoose: (button: HTMLButtonElement) => void;
  onApply: (publish: boolean) => void;
}) {
  const { rows } = data;
  const total = rows.length;
  const ready = rows.filter((r) => r.ready).length,
    attach = rows.filter((r) => r.action === "attach").length;
  const warnings = [...new Set(rows.flatMap((r) => r.warnings))];
  const label = ready
    ? ready === total
      ? `${ready}편 등록 · 게시`
      : `${total}편 등록 · ${ready}편 게시`
    : "게시할 강의 없음";
  return (
    <section className={s.stack}>
      <div className={s.pair}>
        <h2>미리 보기 · {total}편</h2>
        <button
          type="button"
          className={ws.outlineButton}
          disabled={busy}
          onClick={(e) => onChoose(e.currentTarget)}
        >
          선택 바꾸기
        </button>
      </div>
      <div className={s.tableCard}>
        <table
          className={`${s.table} ${s.previewTable}`}
          aria-label="고른 강의와 유튜브 주소"
        >
          <thead>
            <tr>
              {["차시 · 강의", "유튜브 주소", "등록할 내용", "게시"].map(
                (n) => (
                  <th key={n} scope="col">
                    {n}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.lectureId}>
                <td>
                  <small>
                    {r.grade} · {r.chapter}
                  </small>
                  {r.videoUrl ? (
                    <a
                      href={r.videoUrl}
                      className={s.link}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={r.title + " 유튜브에서 보기 · 새 창"}
                    >
                      {r.title}
                      <Icon name="play" size={16} />
                    </a>
                  ) : (
                    <b>{r.title}</b>
                  )}
                  <small>
                    {r.unitCode} · {mmss(r.seconds)}
                    {r.checkCount ? ` · 확인 문제 ${r.checkCount}문항` : ""}
                  </small>
                </td>
                <td>
                  <VideoAddress row={r} />
                </td>
                <td>
                  {r.action === "attach" ? "초안에 주소 연결" : "새 초안 등록"}
                </td>
                <td>
                  {r.ready ? (
                    <Flag tone="done">가능</Flag>
                  ) : (
                    <Flag tone="draft">초안만</Flag>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className={s.card}>
        <h3>{ready ? "게시" : "초안 저장"} 전 확인</h3>
        <p>
          제목·길이·AI 고지 {total}편 확인
          {ready > 0 && ` · 업로드 영상 ${ready}편 일치`}
        </p>
        {total > ready && (
          <p className={s.warning}>
            주소 없는 {total - ready}편은 초안으로 남습니다. 업로드 후 새 제작
            목록에서 주소를 연결하세요.
          </p>
        )}
        {warnings.map((w) => (
          <p key={w}>{w}</p>
        ))}
        <small>
          {ready
            ? "파란색 강의 제목을 누르면 유튜브에서 영상이 열립니다."
            : "초안은 학생에게 보이지 않습니다."}
        </small>
      </section>
      <div className={`${s.card} ${s.pair}`}>
        <div>
          <h3 className={s.bookTitle}>공용 강의 목록</h3>
          <p>
            새 초안 {total - attach}편 · 기존 초안에 주소 연결 {attach}편
          </p>
          <p>
            {ready
              ? "게시하면 강의 메뉴가 열린 학생의 진도에 맞춰 보입니다."
              : "게시하려면 먼저 유튜브 주소를 연결하세요."}
          </p>
        </div>
        <div className={s.actions}>
          <button
            type="button"
            className={ws.outlineButton}
            disabled={busy}
            onClick={() => onApply(false)}
          >
            초안으로 저장
          </button>
          <button
            type="button"
            className={ws.primaryButton}
            disabled={busy || !ready}
            onClick={() => onApply(true)}
          >
            {label}
          </button>
        </div>
      </div>
    </section>
  );
}

export function BatchReceipt({
  data,
  onReload,
}: {
  data: BatchView;
  onReload: () => void;
}) {
  const { rows, published } = data;
  const attached = rows.filter((r) => r.action === "attach").length;
  return (
    <section className={s.stack}>
      <div className={s.success} role="status">
        <Icon name="check" size={22} />
        <div>
          <h2>
            {published
              ? `강의 ${published}편을 게시했습니다.`
              : "초안으로 저장했습니다."}
          </h2>
          <p>
            새로 등록 {rows.length - attached}편 · 초안에 주소 연결 {attached}편
            · 게시 {published}편 · 초안으로 남은 강의 {rows.length - published}
            편
          </p>
        </div>
      </div>
      <div className={s.pair}>
        <h2>처리 결과</h2>
        <button type="button" className={ws.outlineButton} onClick={onReload}>
          제작 목록 보기
        </button>
      </div>
      <div className={s.tableCard}>
        <table className={s.table} aria-label="강의 등록 결과">
          <thead>
            <tr>
              <th scope="col">강의</th>
              <th scope="col">처리</th>
              <th scope="col">강의 상태</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.lectureId}>
                <td>
                  {r.title}
                  <small>
                    {r.grade} · {r.chapter}
                  </small>
                </td>
                <td>
                  {r.action === "attach" ? "초안에 주소 연결" : "새로 등록"}
                </td>
                <td>
                  {published > 0 && r.ready ? (
                    <Flag tone="pub">게시</Flag>
                  ) : (
                    <Flag tone="draft">초안</Flag>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

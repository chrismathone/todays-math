"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { countWorkspaceMenus } from "@/contracts/accountAccess.contract";
import type {
  BranchListResponse,
  BranchSummary,
} from "@/contracts/branchAdmin.contract";
import AdminHeader from "./AdminHeader";
import { accountRequest, requestMessage } from "./accountRequests";
import WorkspaceIcon from "@/components/unified/WorkspaceIcon";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import s from "./admin.module.css";
import ui from "./branches.module.css";

type Created = {
  branch: { id: string; name: string };
  owner: { id: string; name: string; email: string };
  initialPassword: string;
};

export default function AdminBranches({
  identity,
}: {
  identity: { name: string; email: string };
}) {
  const [branches, setBranches] = useState<BranchSummary[]>([]);
  const [unassigned, setUnassigned] = useState<
    BranchListResponse["meta"]["unassigned"] | null
  >(null);
  const [creating, setCreating] = useState(false);
  const createButton = useRef<HTMLButtonElement>(null);
  const renameButton = useRef<HTMLButtonElement | null>(null);
  const [branchName, setBranchName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [issued, setIssued] = useState<Created | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editingBranch, setEditingBranch] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function finishRename() {
    setEditingBranch(null);
    setError("");
    renameButton.current?.focus();
  }

  async function renameBranch(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await accountRequest<{
        data: { id: string; name: string };
      }>(`/api/admin/branches/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editingName }),
      });
      setBranches((current) =>
        current.map((branch) =>
          branch.id === id ? { ...branch, name: response.data.name } : branch,
        ),
      );
      finishRename();
      setNotice("지점명을 변경했습니다.");
    } catch (cause) {
      setError(requestMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function reload() {
    setLoading(true);
    try {
      const response = await accountRequest<BranchListResponse>(
        "/api/admin/branches",
      );
      setBranches(response.data);
      setUnassigned(response.meta.unassigned);
      setError("");
    } catch (cause) {
      setError(requestMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    accountRequest<BranchListResponse>("/api/admin/branches", {
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setBranches(response.data);
          setUnassigned(response.meta.unassigned);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(requestMessage(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function createBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await accountRequest<{ data: Created }>(
        "/api/admin/branches",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ branchName, ownerName, ownerEmail }),
        },
      );
      setIssued(response.data);
      setCreating(false);
      setBranchName("");
      setOwnerName("");
      setOwnerEmail("");
      await reload();
    } catch (cause) {
      setError(requestMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const totals = branches.reduce(
    (sum, branch) => ({
      accounts: sum.accounts + branch._count.users,
      pending: sum.pending + branch.pendingCount,
    }),
    {
      accounts: unassigned?.count ?? 0,
      pending: unassigned?.pendingCount ?? 0,
    },
  );

  return (
    <div className={`${s.shell} ${s.branchDirectory}`}>
      <AdminHeader identity={identity} active="branches" />
      <main className={s.main}>
        <div className={ui.page}>
          <WorkspacePageHeader
            title="지점 관리"
            description={
              unassigned
                ? `지점 ${branches.length}곳 · 전체 계정 ${totals.accounts}명 · 승인 대기 ${totals.pending}명`
                : "지점별 계정과 사용 메뉴를 관리합니다."
            }
          >
            <button
              type="button"
              className={ui.refresh}
              title="새로고침"
              aria-label="새로고침"
              disabled={loading || busy || creating || !!editingBranch}
              onClick={() => {
                setNotice("");
                void reload();
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 5v6h-6M20 11a8 8 0 1 0-1.2 5.3" />
              </svg>
            </button>
            <button
              type="button"
              ref={createButton}
              className={creating ? ui.secondary : ui.primary}
              aria-expanded={creating}
              aria-controls={creating ? "branch-create" : undefined}
              disabled={loading || busy || !!editingBranch || !!issued}
              onClick={() => {
                setCreating(!creating);
                setNotice("");
                setError("");
              }}
            >
              <WorkspaceIcon name={creating ? "close" : "plus"} size={18} />새
              지점
            </button>
          </WorkspacePageHeader>
          {error && !editingBranch && (
            <p role="alert" className={ui.error}>
              {error}
            </p>
          )}
          {notice && (
            <p className={ui.notice} role="status">
              {notice}
            </p>
          )}
          {creating && (
            <section
              id="branch-create"
              aria-labelledby="branch-create-heading"
              className={ui.create}
            >
              <h2 id="branch-create-heading">새 지점과 원장 계정</h2>
              <form onSubmit={createBranch} className={ui.form}>
                <label>
                  지점명
                  <input
                    autoFocus
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    required
                    maxLength={100}
                    disabled={busy}
                  />
                </label>
                <label>
                  원장 이름
                  <input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    required
                    maxLength={50}
                    disabled={busy}
                  />
                </label>
                <label>
                  원장 이메일
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    required
                    maxLength={255}
                    disabled={busy}
                  />
                </label>
                <div className={ui.actions}>
                  <button
                    type="button"
                    className={ui.secondary}
                    disabled={busy}
                    onClick={() => {
                      setCreating(false);
                      setError("");
                      setBranchName("");
                      setOwnerName("");
                      setOwnerEmail("");
                      createButton.current?.focus();
                    }}
                  >
                    취소
                  </button>
                  <button type="submit" disabled={busy} className={ui.primary}>
                    {busy ? "만드는 중…" : "지점 만들기"}
                  </button>
                </div>
              </form>
            </section>
          )}
          {issued && (
            <div role="status" className={ui.issued}>
              <div>
                <strong>{issued.branch.name} 개설 완료</strong>
                <p>
                  원장 아이디{" "}
                  <strong className="select-all">{issued.owner.email}</strong>
                </p>
                <p>
                  임시 비밀번호{" "}
                  <strong className="select-all font-mono">
                    {issued.initialPassword}
                  </strong>
                </p>
                <p>임시 비밀번호는 이 화면에서만 확인할 수 있습니다.</p>
              </div>
              <button
                type="button"
                disabled={busy}
                className={ui.secondary}
                onClick={() => setIssued(null)}
              >
                확인 완료
              </button>
            </div>
          )}
          {loading && (
            <p role="status" className={ui.message}>
              지점을 불러오는 중입니다.
            </p>
          )}
          {unassigned && (
            <section
              className={ui.directory}
              aria-label="지점 목록"
              aria-busy={loading}
            >
              <div aria-hidden="true" className={ui.head}>
                <span>지점명</span>
                <span>원장</span>
                <span>계정</span>
                <span>승인 대기</span>
                <span>사용 메뉴</span>
                <span>관리</span>
              </div>
              {!branches.length && (
                <p className={ui.message}>등록된 지점이 없습니다.</p>
              )}
              <ul className={ui.list}>
                {branches.map((branch) => {
                  const href = `/admin/branches/${encodeURIComponent(branch.id)}`;
                  const editing = editingBranch === branch.id;
                  return (
                    <li key={branch.id} className={ui.row}>
                      <div className={ui.identity}>
                        <span className={ui.symbol}>
                          <WorkspaceIcon name="school" />
                        </span>
                        <div>
                          <div className={ui.name}>
                            <strong id={`branch-name-${branch.id}`}>
                              {branch.name}
                            </strong>
                            <button
                              type="button"
                              className={ui.rename}
                              aria-label="지점명 변경"
                              aria-describedby={`branch-name-${branch.id}`}
                              title="지점명 변경"
                              aria-expanded={editing}
                              disabled={
                                creating ||
                                loading ||
                                (!!editingBranch && !editing)
                              }
                              onClick={(event) => {
                                if (busy) return;
                                if (editing) return finishRename();
                                renameButton.current = event.currentTarget;
                                setNotice("");
                                setError("");
                                setEditingBranch(branch.id);
                                setEditingName(branch.name);
                              }}
                            >
                              <WorkspaceIcon name="pen" size={16} />
                            </button>
                          </div>
                          <time dateTime={branch.createdAt}>
                            {new Date(branch.createdAt).toLocaleDateString(
                              "ko-KR",
                              { timeZone: "Asia/Seoul" },
                            )}{" "}
                            개설
                          </time>
                        </div>
                      </div>
                      <div className={ui.owners}>
                        {branch.users.length
                          ? branch.users.map((owner) => (
                              <Link
                                key={owner.id}
                                href={`${href}/users/${encodeURIComponent(owner.id)}`}
                              >
                                <strong>
                                  {owner.name}
                                  {owner.suspendedAt && (
                                    <span className={ui.suspended}>정지</span>
                                  )}
                                </strong>
                                <span>{owner.email}</span>
                              </Link>
                            ))
                          : "원장 없음"}
                      </div>
                      <Counts
                        accounts={branch._count.users}
                        pending={branch.pendingCount}
                        menus={countWorkspaceMenus(branch.menus)}
                      />
                      <Link
                        className={ui.manage}
                        href={href}
                        aria-describedby={`branch-name-${branch.id}`}
                      >
                        지점 관리 <WorkspaceIcon name="chevron" size={16} />
                      </Link>
                      {editing && (
                        <form
                          className={ui.renameForm}
                          onSubmit={(event) =>
                            void renameBranch(event, branch.id)
                          }
                        >
                          <label>
                            지점명
                            <input
                              autoFocus
                              required
                              maxLength={100}
                              disabled={busy}
                              value={editingName}
                              onChange={(event) =>
                                setEditingName(event.target.value)
                              }
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Escape" &&
                                  !event.nativeEvent.isComposing
                                )
                                  finishRename();
                              }}
                            />
                          </label>
                          <div className={ui.actions}>
                            <button
                              className={ui.secondary}
                              type="button"
                              disabled={busy}
                              onClick={finishRename}
                            >
                              취소
                            </button>
                            <button
                              className={ui.primary}
                              type="submit"
                              disabled={busy}
                            >
                              {busy ? "저장 중…" : "저장"}
                            </button>
                          </div>
                          {error && (
                            <p role="alert" className={ui.error}>
                              {error}
                            </p>
                          )}
                        </form>
                      )}
                    </li>
                  );
                })}
                <li className={ui.row}>
                  <div className={ui.identity}>
                    <span className={ui.unassigned}>
                      <WorkspaceIcon name="class" />
                    </span>
                    <strong>미소속 계정</strong>
                  </div>
                  <span className={ui.placeholder}>—</span>
                  <Counts
                    accounts={unassigned.count}
                    pending={unassigned.pendingCount}
                  />
                  <Link
                    className={ui.manage}
                    aria-label="미소속 계정 관리"
                    href="/admin/branches/unassigned"
                  >
                    계정 관리 <WorkspaceIcon name="chevron" size={16} />
                  </Link>
                </li>
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function Counts({
  accounts,
  pending,
  menus,
}: {
  accounts: number;
  pending: number;
  menus?: number;
}) {
  return (
    <dl className={ui.counts}>
      <div>
        <dt>계정</dt>
        <dd>{accounts}명</dd>
      </div>
      <div>
        <dt>승인 대기</dt>
        <dd className={pending ? ui.pending : ui.zero}>{pending}명</dd>
      </div>
      <div>
        <dt>사용 메뉴</dt>
        <dd>{menus == null ? "—" : `${menus}개`}</dd>
      </div>
    </dl>
  );
}

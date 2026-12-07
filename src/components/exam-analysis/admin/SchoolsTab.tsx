"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import lib from "@/components/unified/PrivateLibrary.module.css";
import w from "@/components/unified/Workroom.module.css";
import {
  SCHOOL_REGIONS,
  SCHOOL_TYPE_LABEL,
  nearbyStageLabel,
  zoneMatchPercent,
} from "@/lib/exam-analysis/admin/schoolLabels";

import pager from "../ExamAnalysisView.module.css";
import {
  addSchoolToGroup,
  listSchools,
  readNearbySchools,
  removeSchoolFromGroup,
  saveSchoolGroup,
  type NearbyResult,
  type NearbySchool,
  type SchoolItem,
  type SchoolStats,
} from "./adminClient";
import a from "./AnalysisAdmin.module.css";
import { Empty, Loading, failText, type Notify } from "./parts";

/**
 * 학교 — mathlab `admin/schools`(학교 데이터 관리)의 짜임 · 문구.
 * 학교 DB(NEIS 수집) 목록 · 거르기 · 주변 학교 묶음. 묶음은 학교 행의 `nearbyGroupId` 하나다(원본 그대로 —
 * 지점마다 다른 묶음은 원본에도 쓰는 화면이 없다).
 * D-30: 원본의 «행 눌러 주변 학교 펼치기»는 행 끝 «주변 학교» 단추로 바꿨다(행은 누르는 곳이 아니다).
 */

const PAGE_SIZE = 50;
const SEARCH_WAIT_MS = 300;

type Filters = { region: string; type: string; foundation: string };

export function SchoolsTab({ notify }: { notify: Notify }) {
  const [tick, setTick] = useState(0);
  /** 받은 목록 — 몇 번째 요청의 것인지와 함께(읽는 중은 그것으로 센다 · 기출분석 목록과 같은 방식) */
  const [result, setResult] = useState<{
    key: string;
    items: SchoolItem[] | null;
    total: number;
    stats: SchoolStats | null;
    failed: boolean;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<Filters>({
    region: "",
    type: "",
    foundation: "",
  });
  const [openId, setOpenId] = useState<string | null>(null);
  const [nearby, setNearby] = useState<NearbyResult | null>(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nearbySeq = useRef(0);

  const onSearchInput = (v: string) => {
    setSearchInput(v);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      setSearch(v.trim());
      setPage(1);
    }, SEARCH_WAIT_MS);
  };
  useEffect(
    () => () => {
      if (debounce.current) clearTimeout(debounce.current);
    },
    [],
  );
  const change = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const params = useMemo(
    () => ({ page, limit: PAGE_SIZE, search, ...filters }),
    [page, search, filters],
  );
  const key = `${JSON.stringify(params)}:${tick}`;
  useEffect(() => {
    let alive = true;
    listSchools(params).then(
      (r) => {
        if (alive)
          setResult({
            key,
            items: r.items,
            total: r.total,
            stats: r.stats,
            failed: false,
          });
      },
      (error: unknown) => {
        if (!alive) return;
        setResult((prev) => ({
          key,
          items: prev?.items ?? null,
          total: prev?.total ?? 0,
          stats: prev?.stats ?? null,
          failed: true,
        }));
        notify(failText(error, "학교 목록을 불러오지 못했습니다"), "err");
      },
    );
    return () => {
      alive = false;
    };
  }, [key, params, notify]);
  const items = result?.items ?? null;
  const stats = result?.stats ?? null;
  const total = result?.total ?? 0;
  const failed = result?.failed ?? false;
  const loading = result?.key !== key;

  const fetchNearby = useCallback(
    async (schoolId: string) => {
      const mine = ++nearbySeq.current;
      setNearby(null);
      setNearbyLoading(true);
      try {
        const r = await readNearbySchools(schoolId);
        if (mine === nearbySeq.current) setNearby(r);
      } catch (error) {
        if (mine === nearbySeq.current)
          notify(failText(error, "주변 학교를 불러오지 못했습니다"), "err");
      } finally {
        if (mine === nearbySeq.current) setNearbyLoading(false);
      }
    },
    [notify],
  );
  const toggleNearby = (s: SchoolItem) => {
    if (openId === s.id) {
      nearbySeq.current += 1;
      setOpenId(null);
      setNearby(null);
      setNearbyLoading(false);
      return;
    }
    setOpenId(s.id);
    void fetchNearby(s.id);
  };

  const getCount = (t: string) =>
    stats?.byType.find((s) => s.type === t)?.count ?? 0;
  const zonePct = stats ? zoneMatchPercent(stats) : 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtering =
    !!search || !!filters.region || !!filters.type || !!filters.foundation;

  return (
    <div className={a.panel} data-tab="schools">
      <p className={a.lead}>
        {stats
          ? `전국 ${stats.total.toLocaleString("ko-KR")}개 · NEIS API 수집`
          : "불러오는 중..."}
      </p>

      {stats && (
        <dl className={a.stats} data-cols="4" aria-label="학교 현황">
          <div className={a.stat}>
            <dt>총 학교</dt>
            <dd>{stats.total.toLocaleString("ko-KR")}</dd>
            <dd className={a.kpiNote}>전국</dd>
          </div>
          <div className={a.stat}>
            <dt>중학교</dt>
            <dd>{getCount("middle").toLocaleString("ko-KR")}</dd>
          </div>
          <div className={a.stat}>
            <dt>고등학교</dt>
            <dd>{getCount("high").toLocaleString("ko-KR")}</dd>
          </div>
          <div className={a.stat}>
            <dt>학구도 매칭</dt>
            <dd>{zonePct}%</dd>
            <dd className={a.kpiNote} data-tone={zonePct >= 80 ? "ok" : "warn"}>
              {stats.zoneMatched.toLocaleString("ko-KR")}개 매칭
            </dd>
          </div>
        </dl>
      )}

      {/* 거르기 */}
      <div className={lib.library} style={{ padding: 0 }}>
        <div className={lib.filterBar} role="group" aria-label="학교 거르기">
          <div className={lib.filterSelects}>
            <span className={lib.filterField}>
              <span className={lib.filterName} aria-hidden="true">
                지역
              </span>
              <select
                aria-label="지역"
                value={filters.region}
                onChange={(e) => change({ region: e.target.value })}
              >
                <option value="">전체</option>
                {SCHOOL_REGIONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.name}
                  </option>
                ))}
              </select>
            </span>
            <span className={lib.filterField}>
              <span className={lib.filterName} aria-hidden="true">
                학교
              </span>
              <select
                aria-label="학교"
                value={filters.type}
                onChange={(e) => change({ type: e.target.value })}
              >
                <option value="">전체</option>
                <option value="elementary">초등</option>
                <option value="middle">중학교</option>
                <option value="high">고등학교</option>
              </select>
            </span>
            <span className={lib.filterField}>
              <span className={lib.filterName} aria-hidden="true">
                설립
              </span>
              <select
                aria-label="설립"
                value={filters.foundation}
                onChange={(e) => change({ foundation: e.target.value })}
              >
                <option value="">전체</option>
                <option value="국립">국립</option>
                <option value="공립">공립</option>
                <option value="사립">사립</option>
              </select>
            </span>
          </div>
          <div className={lib.filterFind}>
            <input
              type="search"
              className={lib.filterSearch}
              aria-label="학교 검색"
              placeholder="학교명 검색"
              maxLength={100}
              value={searchInput}
              onChange={(e) => onSearchInput(e.target.value)}
            />
            <span className={lib.filterEnd}>
              <p className={lib.filterCount} role="status">
                <strong>{total.toLocaleString("ko-KR")}</strong>개
              </p>
            </span>
          </div>
        </div>
      </div>

      {!items ? (
        loading ? (
          <Loading label="학교 목록을 불러오는 중입니다." />
        ) : (
          <Empty alert={failed}>학교 목록을 불러오지 못했습니다</Empty>
        )
      ) : items.length === 0 ? (
        <Empty>
          {filtering ? "검색 결과가 없습니다" : "학교 데이터가 없습니다"}
        </Empty>
      ) : (
        <div className={lib.library} style={{ padding: 0 }}>
          <div className={lib.board} aria-busy={loading || undefined}>
            <div className={a.scroll}>
              <table
                className={`${lib.table} ${a.table} ${a.teacherTable}`}
                aria-label="학교 목록"
              >
                <colgroup>
                  <col />
                  <col className={a.colSchoolType} />
                  <col />
                  <col className={a.colStatus} />
                  <col className={a.colStatus} />
                  <col className={a.colStatus} />
                  <col className={a.colStatus} />
                  <col className={a.colNearby} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">학교명</th>
                    <th scope="col">유형</th>
                    <th scope="col">지역</th>
                    <th scope="col">설립</th>
                    <th scope="col">기출</th>
                    <th scope="col">학구도</th>
                    <th scope="col">인접</th>
                    <th scope="col">
                      <span className={a.sr}>주변 학교</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((s) => (
                    <Fragment key={s.id}>
                      <tr>
                        <td>
                          <span className={a.strong}>{s.name}</span>
                          <span className={a.sub}>
                            {s.schoolCode ?? "코드 없음"}
                            {s.highSchoolType && ` · ${s.highSchoolType}`}
                          </span>
                        </td>
                        <td>
                          <span className={a.chip}>
                            {SCHOOL_TYPE_LABEL[s.schoolType] ?? s.schoolType}
                          </span>
                        </td>
                        <td>
                          {s.regionName ?? "—"}
                          {s.district && ` · ${s.district}`}
                        </td>
                        <td className={a.faint}>{s.foundationType ?? "—"}</td>
                        <td>
                          {s.examCount > 0 ? (
                            <span className={a.chip} data-tone="info">
                              {s.examCount}건
                            </span>
                          ) : (
                            <span className={a.faint}>—</span>
                          )}
                        </td>
                        <td>
                          {s.zoneId ? (
                            <span className={a.chip} data-tone="ok">
                              매칭
                            </span>
                          ) : (
                            <span className={a.chip}>미매칭</span>
                          )}
                        </td>
                        <td className={a.mono}>
                          {s.nearbyGroupId
                            ? `#${s.nearbyGroupId.slice(0, 6)}`
                            : "—"}
                        </td>
                        <td className={a.right}>
                          <button
                            type="button"
                            className={`${w.outlineButton} ${a.rowButton}`}
                            aria-expanded={openId === s.id}
                            aria-label={`${s.name} 주변 학교`}
                            onClick={() => toggleNearby(s)}
                          >
                            주변 학교
                          </button>
                        </td>
                      </tr>
                      {openId === s.id && (
                        <tr>
                          <td colSpan={8} className={a.nearbyCell}>
                            <NearbyPanel
                              data={nearby}
                              loading={nearbyLoading}
                              centerExamLabels={s.examLabels}
                              notify={notify}
                              onRefresh={() => {
                                void fetchNearby(s.id);
                                setTick((t) => t + 1);
                              }}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className={pager.pager}>
          <span>
            {total.toLocaleString("ko-KR")}개 중 {(page - 1) * PAGE_SIZE + 1}–
            {(page - 1) * PAGE_SIZE + (items?.length ?? 0)} · {page} / {pages}쪽
          </span>
          <span>
            <button
              type="button"
              className={`${w.outlineButton} ${pager.pageButton}`}
              aria-label="앞 쪽"
              disabled={page <= 1 || loading}
              onClick={() => setPage((n) => n - 1)}
            >
              <span className={pager.backIcon}>
                <Icon name="chevron" size={18} />
              </span>
            </button>
            <button
              type="button"
              className={`${w.outlineButton} ${pager.pageButton}`}
              aria-label="다음 쪽"
              disabled={page >= pages || loading}
              onClick={() => setPage((n) => n + 1)}
            >
              <Icon name="chevron" size={18} />
            </button>
          </span>
        </div>
      )}
    </div>
  );
}

/** 주변 학교 — 학교 행 아래에 펼친다(원본 NearbyPanel) */
function NearbyPanel({
  data,
  loading,
  centerExamLabels,
  notify,
  onRefresh,
}: {
  data: NearbyResult | null;
  loading: boolean;
  centerExamLabels: string[];
  notify: Notify;
  onRefresh: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  const [addSearch, setAddSearch] = useState("");
  const [addResults, setAddResults] = useState<SchoolItem[]>([]);
  const [addLoading, setAddLoading] = useState(false);
  const addDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (addDebounce.current) clearTimeout(addDebounce.current);
    },
    [],
  );

  const toggleExclude = (id: string) =>
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleSaveGroup = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const ids = data.data.filter((s) => !excluded.has(s.id)).map((s) => s.id);
      const r = await saveSchoolGroup(data.center.id, ids);
      notify(`${r.count}개교 그룹 저장 완료`);
      setExcluded(new Set());
      onRefresh();
    } catch (error) {
      notify(failText(error, "그룹 저장에 실패했습니다"), "err");
    } finally {
      setSaving(false);
    }
  };
  const handleRemoveFromGroup = async (id: string) => {
    try {
      await removeSchoolFromGroup(id);
      notify("그룹에서 제외했습니다");
      onRefresh();
    } catch (error) {
      notify(failText(error, "그룹에서 제외하지 못했습니다"), "err");
    }
  };
  const onAddSearch = (v: string) => {
    setAddSearch(v);
    if (addDebounce.current) clearTimeout(addDebounce.current);
    if (!v.trim()) {
      setAddResults([]);
      return;
    }
    addDebounce.current = setTimeout(async () => {
      setAddLoading(true);
      try {
        const r = await listSchools({ page: 1, limit: 5, search: v.trim() });
        const existing = new Set([
          data?.center.id,
          ...(data?.data.map((s) => s.id) ?? []),
        ]);
        setAddResults(r.items.filter((s) => !existing.has(s.id)).slice(0, 5));
      } catch (error) {
        notify(failText(error, "학교를 찾지 못했습니다"), "err");
      } finally {
        setAddLoading(false);
      }
    }, SEARCH_WAIT_MS);
  };
  const handleAddToGroup = async (schoolId: string) => {
    if (!data?.groupId) return;
    try {
      await addSchoolToGroup(schoolId, data.groupId);
      notify("그룹에 추가했습니다");
      setAddSearch("");
      setAddResults([]);
      onRefresh();
    } catch (error) {
      notify(failText(error, "그룹에 추가하지 못했습니다"), "err");
    }
  };

  const labels =
    centerExamLabels.length > 0 ? (
      <div className={a.labels}>
        <b>보유 기출</b>
        <ul className={a.chips}>
          {centerExamLabels.map((label) => (
            <li key={label} className={a.chip} data-tone="ok">
              {label}
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  if (loading)
    return (
      <div className={a.nearby}>
        <p className={a.faint} role="status">
          주변 학교 검색 중...
        </p>
      </div>
    );
  if (!data) return null;
  if (data.message)
    return (
      <div className={a.nearby}>
        {labels}
        <p className={a.faint}>{data.message}</p>
      </div>
    );

  const visible = data.data.filter((n) => !excluded.has(n.id));
  const same = visible.filter((n) => n.sameDistrict);
  const cross = visible.filter((n) => !n.sameDistrict);
  const centerDistrict = data.center.district || "같은 구/군";
  const grouped = data.stage === 0;
  const onRemove = grouped
    ? (id: string) => void handleRemoveFromGroup(id)
    : toggleExclude;
  const row = (n: NearbySchool) => (
    <tr key={n.id}>
      <td>
        <span className={a.strong}>{n.name}</span>
        {n.address && <span className={a.sub}>{n.address}</span>}
      </td>
      <td className={`${a.center} ${a.numeric} ${a.strong}`}>{n.distance}km</td>
      <td className={a.faint}>{n.district || "-"}</td>
      <td className={`${a.center} ${a.faint}`}>{n.foundationType || "-"}</td>
      <td>
        {n.examLabels.length > 0 ? (
          <span className={a.sub}>{n.examLabels.join(", ")}</span>
        ) : (
          <span className={a.faint}>-</span>
        )}
      </td>
      <td className={a.center}>
        <button
          type="button"
          className={a.iconBtn}
          aria-label={`${n.name} 제외`}
          title="제외"
          onClick={() => onRemove(n.id)}
        >
          <Icon name="close" size={16} />
        </button>
      </td>
    </tr>
  );

  return (
    <div className={a.nearby}>
      {labels}
      <div className={a.nearbyHead}>
        <h4>
          주변 학교
          <span>
            ({nearbyStageLabel(data.stage ?? 0, data.center.district)},{" "}
            {visible.length}개교
            {excluded.size > 0 ? ` · ${excluded.size}개 제외` : ""})
          </span>
          {grouped && (
            <span className={a.chip} data-tone="info">
              그룹 설정됨
            </span>
          )}
        </h4>
        {!grouped && data.data.length > 0 && (
          <button
            type="button"
            className={`${w.outlineButton} ${a.rowButton}`}
            disabled={saving}
            onClick={() => void handleSaveGroup()}
          >
            {saving ? "저장 중..." : "그룹 저장"}
          </button>
        )}
      </div>

      {data.data.length === 0 ? (
        <p className={a.faint}>주변에 같은 학교급 학교가 없습니다</p>
      ) : (
        <table className={a.subTable} aria-label="주변 학교">
          <colgroup>
            <col />
            <col className={a.colDistance} />
            <col className={a.colDistrict} />
            <col className={a.colFoundation} />
            <col className={a.colExam} />
            <col className={a.colRemove} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">학교명</th>
              <th scope="col" className={a.center}>
                거리
              </th>
              <th scope="col">시군구</th>
              <th scope="col" className={a.center}>
                설립
              </th>
              <th scope="col">기출</th>
              <th scope="col">
                <span className={a.sr}>제외</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {same.length > 0 && cross.length > 0 && (
              <tr>
                <td colSpan={6} className={a.groupRow}>
                  {centerDistrict}
                </td>
              </tr>
            )}
            {same.map(row)}
            {cross.length > 0 && (
              <tr>
                <td colSpan={6} className={a.groupRow}>
                  인접 지역
                </td>
              </tr>
            )}
            {cross.map(row)}
          </tbody>
        </table>
      )}

      {/* 묶음이 있으면 학교를 찾아 더한다 */}
      {grouped && (
        <div className={a.addSearch}>
          <input
            type="search"
            className={a.addInput}
            aria-label="그룹에 더할 학교 검색"
            placeholder="학교 검색하여 그룹에 추가..."
            maxLength={100}
            value={addSearch}
            onChange={(e) => onAddSearch(e.target.value)}
          />
          {addLoading && (
            <p className={a.faint} role="status">
              검색 중...
            </p>
          )}
          {addResults.length > 0 && (
            <ul className={a.addResults}>
              {addResults.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`${w.outlineButton} ${a.addResult}`}
                    onClick={() => void handleAddToGroup(s.id)}
                  >
                    <span>
                      {s.name}
                      {s.district && (
                        <span className={a.faint}> {s.district}</span>
                      )}
                    </span>
                    <span className={a.faint}>+ 추가</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

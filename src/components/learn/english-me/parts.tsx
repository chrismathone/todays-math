"use client";

/** 학생 «내 학습»의 부품 — 영어 듣기와 지문 풀이가 같이 쓴다(숫자 한 줄 · 잘하는 것과 더 연습할 것 · 갈래별 막대 · 최근 목록) */
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";

import m from "./EnglishMe.module.css";

export interface AreaRow {
  label: string;
  done: number;
  firstTry: number;
  rate: number | null;
}

/** 숫자 넷 한 줄 — 값이 null 이면 «—» */
export function Stats({
  items,
}: {
  items: readonly {
    label: string;
    value: string | number | null;
    unit?: string;
  }[];
}) {
  return (
    <dl className={m.stats} aria-label="모아 보기">
      {items.map(({ label, value, unit }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value === null ? (
              "—"
            ) : (
              <>
                <strong>{value}</strong>
                {unit}
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type Pick = AreaRow & { axisTitle?: string };

/** 잘하는 · 더 연습할 — `noun` 은 듣기면 «영역», 지문이면 «유형» */
export function Picks({
  noun,
  strengths,
  weaknesses,
  minCount,
}: {
  noun: string;
  strengths: readonly Pick[];
  weaknesses: readonly Pick[];
  minCount: number;
}) {
  const few = `${noun}마다 ${minCount}문항 이상 풀면 여기에 보입니다.`;
  return (
    <div className={m.picks}>
      <PickCard
        tone={m.pickGood}
        title={`잘하는 ${noun}`}
        picks={strengths}
        empty={few}
      />
      <PickCard
        tone={m.pickWork}
        title={`더 연습할 ${noun}`}
        picks={weaknesses}
        empty={strengths.length ? "고르게 잘하고 있습니다." : few}
      />
    </div>
  );
}

function PickCard({
  tone,
  title,
  picks,
  empty,
}: {
  tone?: string;
  title: string;
  picks: readonly Pick[];
  empty: string;
}) {
  return (
    <section className={`${m.pick} ${tone}`} aria-label={title}>
      <h2>{title}</h2>
      {picks.length ? (
        <ol>
          {picks.map((p) => (
            <li key={`${p.axisTitle}-${p.label}`}>
              <span className={m.pickText}>
                <b>{p.label}</b>
                {p.axisTitle ? (
                  <span className={m.meta}>{p.axisTitle}</span>
                ) : null}
              </span>
              <span className={m.pickRate}>
                <strong>{p.rate}%</strong>
                <span className={m.meta}>
                  {p.done}문항 중 {p.firstTry}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={m.meta}>{empty}</p>
      )}
    </section>
  );
}

/** 갈래마다 카드 하나 — 막대는 한 번에 맞힌 비율, 세로 금은 내 평균 */
export function Areas({
  title,
  groups,
  average,
  minCount,
  children,
}: {
  title: string;
  groups: readonly {
    axis: string;
    title: string;
    rows: readonly AreaRow[];
  }[];
  average: number;
  minCount: number;
  /** 카드 아래의 알림 줄 */
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <section className={m.section} aria-labelledby={id}>
      <div className={m.sectionHead}>
        <h2 id={id}>{title}</h2>
        <p className={m.legend}>
          막대 = 한 번에 맞힌 비율 ·{" "}
          <span className={m.avgKey} aria-hidden="true" /> 내 평균 {average}% ·
          흐린 줄은 {minCount}문항 아래
        </p>
      </div>
      <div className={m.axes}>
        {groups.map((group) => (
          <section key={group.axis} className={m.axis} aria-label={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.rows.map((row) => (
                <li
                  key={row.label}
                  className={
                    row.done < minCount
                      ? m.few
                      : (row.rate ?? 0) >= average
                        ? m.good
                        : m.work
                  }
                >
                  <span className={m.rowLabel} title={row.label}>
                    {row.label}
                  </span>
                  <span className={m.bar} aria-hidden="true">
                    <span style={{ width: `${row.rate ?? 0}%` }} />
                    <i style={{ left: `${average}%` }} />
                  </span>
                  <span className={m.rowRate}>
                    {row.rate === null ? "—" : `${row.rate}%`}
                  </span>
                  <span className={m.rowCount}>
                    {row.firstTry}/{row.done}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {children}
    </section>
  );
}

export interface RecentRow {
  key: string;
  title: string;
  /** 제목 옆의 흐린 말 */
  sub?: string;
  /** 오른쪽 끝의 수 — «5/20» · «88점» */
  count: string;
  /** 막대(0 ~ 100)와 그 뜻 */
  bar: number;
  barLabel: string;
  meta: string;
  link?: { href: string; label: string };
}

/** 처음에 펼치는 줄 수 — 기록이 쌓여도 길어지지 않게 나머지는 눌러서 편다 */
const RECENT_SHOWN = 5;

export function Recent({
  title,
  unit,
  rows,
  empty,
}: {
  title: string;
  /** «모두 보기 (12회차)»의 세는 말 */
  unit: string;
  rows: readonly RecentRow[];
  empty: string;
}) {
  const id = useId();
  const [all, setAll] = useState(false);
  return (
    <section className={m.section} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {rows.length ? (
        <div className={m.card}>
          <ul className={m.rounds}>
            {(all ? rows : rows.slice(0, RECENT_SHOWN)).map((row) => (
              <li key={row.key} className={m.round}>
                <div className={m.roundHead}>
                  <span className={m.roundTitle}>
                    {row.title}
                    {row.sub ? (
                      <span className={m.meta}> · {row.sub}</span>
                    ) : null}
                  </span>
                  <span className={m.roundCount}>{row.count}</span>
                </div>
                <span
                  className={m.progress}
                  role="img"
                  aria-label={row.barLabel}
                >
                  <span style={{ width: `${row.bar}%` }} />
                </span>
                <div className={m.roundFoot}>
                  <p className={m.meta}>{row.meta}</p>
                  {row.link ? (
                    <Link
                      href={row.link.href}
                      prefetch={false}
                      className={m.rowLink}
                      aria-label={`${row.title} ${row.link.label}`}
                    >
                      {row.link.label}
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          {rows.length > RECENT_SHOWN ? (
            <button
              type="button"
              className={m.more}
              aria-expanded={all}
              onClick={() => setAll((v) => !v)}
            >
              {all ? "접기" : `모두 보기 (${rows.length}${unit})`}
            </button>
          ) : null}
        </div>
      ) : (
        <p className={m.notice}>{empty}</p>
      )}
    </section>
  );
}

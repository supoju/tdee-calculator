"use client";

import React from "react";
import type { PageContent, PageSection, PageTable } from "../../lib/content";

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let rest = text;
  let i = 0;
  while (rest.length > 0) {
    const link = rest.match(/\[([^\]]+)\]\(([^)]+)\)/);
    const bold = rest.match(/\*\*([^*]+)\*\*/);
    const li = link ? rest.indexOf(link[0]) : Infinity;
    const bi = bold ? rest.indexOf(bold[0]) : Infinity;
    if (li === Infinity && bi === Infinity) {
      out.push(rest);
      break;
    }
    if (li < bi) {
      out.push(rest.slice(0, li));
      out.push(
        <a key={`${keyPrefix}-l${i++}`} href={link![2]}>
          {link![1]}
        </a>,
      );
      rest = rest.slice(li + link![0].length);
    } else {
      out.push(rest.slice(0, bi));
      out.push(
        <strong key={`${keyPrefix}-b${i++}`}>{bold![1]}</strong>,
      );
      rest = rest.slice(bi + bold![0].length);
    }
  }
  return out;
}

export function renderMarkdown(text: string, keyPrefix = "md"): React.ReactNode {
  return <>{renderInline(text, keyPrefix)}</>;
}

function renderTable(table: PageTable, secId: string) {
  return (
    <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
    <table>
      {table.caption ? <caption>{table.caption}</caption> : null}
      <thead>
        <tr>
          {table.columns.map((c, i) => (
            <th key={i} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, i) => (
          <tr key={i}>
            {row.cells.map((cell, j) =>
              j === 0 ? (
                <th key={j} scope="row">
                  {row.sourceUrl ? (
                    <a href={row.sourceUrl}>{renderMarkdown(cell, `${secId}-t${i}-${j}`)}</a>
                  ) : (
                    renderMarkdown(cell, `${secId}-t${i}-${j}`)
                  )}
                </th>
              ) : (
                <td key={j}>{renderMarkdown(cell, `${secId}-t${i}-${j}`)}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** The page's own freshness claim (table lastCheckedAt / row observedAt),
 *  rendered as a visible last-updated marker — the copy prints these dates
 *  ("as of 2 Dec 2026") and the page must show when its figures were read. */
function latestDate(content: PageContent): string | null {
  let best: string | null = null;
  const take = (value: unknown) => {
    if (typeof value !== "string") return;
    const match = value.match(/\d{4}-\d{2}-\d{2}/);
    if (match && (!best || match[0] > best)) best = match[0];
  };
  for (const sec of content.sections ?? []) {
    take(sec.table?.lastCheckedAt);
    for (const row of sec.table?.rows ?? []) take(row.observedAt);
  }
  return best;
}

export function ContentSections({
  content,
  closingCta,
}: {
  content: PageContent;
  closingCta?: { label: string; href: string };
}) {
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const ctas = content.ctas ?? [];
  const updated = latestDate(content);
  return (
    <>
      {sections.map((sec) => (
        <section key={sec.id} id={sec.id}>
          {sec.title ? <h2 className="t-h2">{sec.title}</h2> : null}
          {sec.body ? <p className="t-body">{renderMarkdown(sec.body, sec.id)}</p> : null}
          {sec.items?.length ? (
            <dl className="pair">
              {sec.items.map((item, i) => (
                <div key={`${sec.id}-i${i}`}>
                  <dt>{item.title}</dt>
                  <dd>{renderMarkdown(item.body, `${sec.id}-i${i}`)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {sec.table ? renderTable(sec.table, sec.id) : null}
        </section>
      ))}
      {updated ? (
        <p className="t-small" style={{ color: "var(--text-muted)", margin: "20px 0 0" }}>
          Last updated <time dateTime={updated}>{formatDay(updated)}</time>
        </p>
      ) : null}
      {faq.length ? (
        <section id="faq">
          <h2 className="t-h2">Frequently asked questions</h2>
          <dl className="faq">
            {faq.map((f, i) => (
              <div key={i}>
                <dt>{f.question}</dt>
                <dd>{renderMarkdown(f.answer, `faq-${i}`)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      {ctas.length || closingCta ? (
        <section className="closing">
          {ctas.map((cta, i) => (
            <a key={i} className={i === 0 && !closingCta ? "btn-primary" : "btn-secondary"} href={cta.href}>
              {cta.label}
            </a>
          ))}
          {closingCta ? (
            <a className="btn-primary" href={closingCta.href}>
              {closingCta.label}
            </a>
          ) : null}
        </section>
      ) : null}
    </>
  );
}

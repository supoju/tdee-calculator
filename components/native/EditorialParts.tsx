import { Fragment } from "react";
import { Section } from "@/components/Layout";
import type { PageSection } from "@/lib/content";

export function Inline({text}: {text: string}) {
  return text.split(/(\[[^\]]+\]\((?:(?:https?:\/\/|\/|#)[^\s)]+|\/)\)|\*\*[^*]+\*\*|`[^`]+`)/).map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return <Fragment key={index}>{link ? <a href={link[2]}>{link[1]}</a> : part.startsWith('**') && part.endsWith('**') ? <strong>{part.slice(2,-2)}</strong> : part.startsWith('`') && part.endsWith('`') ? <span className="equation">{part.slice(1,-1)}</span> : part}</Fragment>;
  });
}

export function Prose({text}: {text: string}) {
  return text.trim().split(/\n\s*\n/).filter(Boolean).map((paragraph, i) => <p key={i}><Inline text={paragraph} /></p>);
}

export function CopySection({section, children, band=false}: {section: PageSection; children?: React.ReactNode; band?: boolean}) {
  return <Section id={section.id} title={section.title} className="editorial" band={band}>
    <div className="reading-copy">
      <Prose text={section.body} />
      {section.image && <figure><img src={section.image.src} alt={section.image.alt} loading="lazy" />{section.image.caption && <figcaption>{section.image.caption}</figcaption>}</figure>}
      {section.items?.map(item => <div key={item.title}><h3>{item.title}</h3><Prose text={item.body} /></div>)}
      {section.steps && <ol className="reading-steps">{section.steps.map(step => <li key={step.title}><h3>{step.title}</h3><Prose text={step.body} /></li>)}</ol>}
      {section.table && <div className="reading-table"><table>
        {section.table.caption && <caption>{section.table.caption}</caption>}
        <thead><tr>{section.table.columns.map(col => <th key={col} scope="col">{col}</th>)}</tr></thead>
        <tbody>{section.table.rows.map((row,i) => <tr key={i}>{row.cells.map((cell,j) => j === 0 ? <th scope="row" key={j}><Inline text={cell} /></th> : <td key={j}><Inline text={cell} /></td>)}</tr>)}</tbody>
      </table>{section.table.lastCheckedAt && <p><time dateTime={section.table.lastCheckedAt}>{section.table.lastCheckedAt}</time></p>}</div>}
      {children}
    </div>
  </Section>;
}

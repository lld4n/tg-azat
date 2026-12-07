import { archive, selectedQuotes, sourceNames, formatDate, formatNumber as fmt } from "@/lib/archive";

export function YearTable() {
  return <tbody id="year-table">{archive.meta.years.map(year => {
    const vk = archive.views.vk[year].count;
    const tg = archive.views.tg[year].count;
    const count = vk + tg;
    return <tr key={year}><td>{year}</td><td>{fmt(vk)}</td><td>{fmt(tg)}</td><td>{fmt(count)}</td><td><div className="year-ratio" role="img" aria-label={`VK ${fmt(vk / count * 100)}%, Telegram ${fmt(tg / count * 100)}%`}><span className="month-vk" style={{ width: `${vk / count * 100}%` }} /><span className="month-tg" style={{ width: `${tg / count * 100}%` }} /></div></td></tr>;
  })}</tbody>;
}

export function Quotes() {
  return <div className="quote-grid" id="quote-grid">{selectedQuotes.map(q => <article className="quote-card" key={`${q.source}:${q.id}`}><span className={`source-tag ${q.source}`}>{sourceNames[q.source]}</span><blockquote>«{q.text}»</blockquote><cite>{q.name} · {formatDate(q.date)} · {sourceNames[q.source]} #{q.id}</cite></article>)}</div>;
}

"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { archive, sourceNames, formatNumber as fmt, formatDate, formatMonth, monthKeys } from "@/lib/archive";
import type { Source } from "@/lib/types";

interface ArchiveContextValue {
  source: Source;
  year: string;
  setSource: (source: Source) => void;
  setYear: (year: string) => void;
}
const ArchiveContext = createContext<ArchiveContextValue | null>(null);

export function ArchiveProvider({ children }: { children: ReactNode }) {
  const [source, updateSource] = useState<Source>("all");
  const [year, updateYear] = useState("all");
  function setSource(next: Source) {
    updateSource(next);
    if (!archive.views[next][year]?.count) updateYear("all");
  }
  return <ArchiveContext.Provider value={{ source, year, setSource, setYear: updateYear }}>{children}</ArchiveContext.Provider>;
}
function useArchive() {
  const context = useContext(ArchiveContext);
  if (!context) throw new Error("ArchiveProvider is required");
  return context;
}

export function Timeline() {
  const { source, year } = useArchive();
  const [selected, setSelected] = useState("2022-09");
  const max = Math.max(...Object.values(archive.views.all.all.months));
  function counts(key: string) {
    return {
      vk: source === "tg" ? 0 : (archive.views.vk.all.months[key] ?? 0),
      tg: source === "vk" ? 0 : (archive.views.tg.all.months[key] ?? 0),
    };
  }
  const detail = counts(selected);
  return <div className="overview">
    <div className="chart-heading"><h2>Одна история, два мессенджера</h2><span>Сообщения по месяцам · наведите или нажмите</span></div>
    <div className="platform-legend"><span className="vk-key">VK</span><span className="tg-key">Telegram</span></div>
    <div id="timeline" className="timeline" aria-label="Сообщения по месяцам в VK и Telegram">
      {monthKeys.map(key => {
        const { vk, tg } = counts(key);
        const count = vk + tg;
        const label = `${formatMonth(key)}: VK ${fmt(vk)}, Telegram ${fmt(tg)}`;
        return <button key={key} type="button" className={count ? undefined : "empty-month"}
          style={{ height: `${Math.max(2, count / max * 100)}%`, opacity: year === "all" || key.startsWith(year) ? 1 : .2 }}
          title={label} aria-label={label} aria-pressed={selected === key}
          onMouseEnter={() => setSelected(key)} onFocus={() => setSelected(key)} onClick={() => setSelected(key)}>
          {count > 0 && <><span className="month-vk" style={{ height: `${vk / count * 100}%` }} /><span className="month-tg" style={{ height: `${tg / count * 100}%` }} /></>}
        </button>;
      })}
    </div>
    <div className="axis"><span>май 2018</span><span>2020</span><span>2022</span><span>2024</span><span>дек 2026</span></div>
    <p id="month-detail" className="chart-note" aria-live="polite">{formatMonth(selected)} — {fmt(detail.vk + detail.tg)} сообщений: VK {fmt(detail.vk)}, Telegram {fmt(detail.tg)}.</p>
  </div>;
}

function RhythmBars({ id, values, labels }: { id: string; values: number[][]; labels: string[] }) {
  const max = Math.max(1, ...values.flat());
  return <div id={id} className="bars" aria-label={id === "hours" ? "Активность по часам" : "Активность по дням недели"}>
    {labels.map((label, index) => {
      const description = `${label}: Ильдан ${values[0][index]}, Шарфик ${values[1][index]}`;
      return <div className="bar-pair" key={label} role="img" aria-label={description} title={description}>
        <i style={{ height: `${values[0][index] / max * 100}%` }} /><i style={{ height: `${values[1][index] / max * 100}%` }} />
      </div>;
    })}
  </div>;
}
const weekLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const weekNames = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"];
const hoursLabels = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`);
function Legend() { return <div className="legend"><span>Ильдан</span><span>Шарфик</span></div>; }

export function Statistics() {
  const { source, year, setSource, setYear } = useArchive();
  const d = archive.views[source][year];
  const hours = Array.from({ length: 24 }, (_, i) => d.people.reduce((sum, p) => sum + p.hours[i], 0));
  const week = Array.from({ length: 7 }, (_, i) => d.people.reduce((sum, p) => sum + p.week[i], 0));
  const peak = hours.indexOf(Math.max(...hours));
  const weekday = weekNames[week.indexOf(Math.max(...week))];
  const night = hours.slice(0, 6).reduce((a, b) => a + b, 0) / d.count * 100;
  const voice = d.people.reduce((sum, p) => sum + p.voice, 0);
  const stickers = d.people.reduce((sum, p) => sum + p.stickers, 0);
  const gap = d.gaps[0];
  const day = d.days[0];
  return <section id="numbers">
    <div className="section-title"><p className="eyebrow">ПЕРЕПИСКА В ДАННЫХ</p><h2>Больше контекста.<br /><i>Полнее картина.</i></h2><p>VK возвращает школьную предысторию и меняет взгляд на ранний Telegram: в 2021-м общение было плотным, просто большая его часть шла в другом месте.</p></div>
    <div className="filter-label">Мессенджер</div>
    <div className="filters" role="group" aria-label="Мессенджер">{(["all", "vk", "tg"] as Source[]).map(s => <button key={s} type="button" className={source === s ? "active" : undefined} aria-pressed={source === s} onClick={() => setSource(s)}>{sourceNames[s]}</button>)}</div>
    <div className="filter-label">Период</div>
    <div className="filters" id="year-filters" role="group" aria-label="Год статистики">{["all", ...archive.meta.years].map(y => <button key={y} type="button" disabled={!archive.views[source][y].count} className={year === y ? "active" : undefined} aria-pressed={year === y} onClick={() => setYear(y)}>{y === "all" ? "Все годы" : y}</button>)}</div>
    <p id="period" className="muted" aria-live="polite">{sourceNames[source]} · {year === "all" ? "весь период" : `${year} год`} · {fmt(d.count)} сообщений · дней с сообщениями: {fmt(d.activeDays)}</p>
    <div className="table-wrap"><table><caption>Кто сколько писал</caption><thead><tr>{["Автор", "Сообщения", "Доля", "С текстом", "Голосовые", "Кружки TG", "Стикеры", "Ночью, 00–06"].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody id="stats">{d.people.map(p => <tr key={p.name}><td>{p.name}</td><td>{fmt(p.count)}</td><td>{fmt(p.count / d.count * 100)}%</td><td>{fmt(p.text)}</td><td>{p.voice} <span className="muted">({fmt(p.voiceSeconds / 60)} мин)</span></td><td>{p.video}</td><td>{p.stickers}</td><td>{fmt(p.night)}%</td></tr>)}</tbody></table></div>
    <p className="annotation">В выбранной выборке {fmt(voice)} голосовых и {fmt(stickers)} стикеров. Медиа считаются по вложениям, сообщения — по верхнеуровневым записям. «С текстом» включает подписи к медиа; категории могут пересекаться.</p>
    <div className="two-col rhythm"><div><h3>Ритм дня · UTC+3</h3><Legend /><RhythmBars id="hours" values={d.people.map(p => p.hours)} labels={hoursLabels} /><div className="axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div></div><div><h3>Ритм недели</h3><Legend /><RhythmBars id="week" values={d.people.map(p => p.week)} labels={weekLabels} /><div className="axis weekdays">{weekLabels.map(label => <span key={label}>{label}</span>)}</div></div></div>
    <p className="annotation">Выбранная выборка: общий пик — {String(peak).padStart(2, "0")}:00; самый активный день недели — {weekday}. С 00:00 до 06:00 написано {fmt(night)}% сообщений. Всё время — UTC+3. Высота столбиков нормирована на общий максимум внутри каждого графика.</p>
    <div className="table-wrap"><table><caption>Ответы и возвращения</caption><thead><tr>{["Автор", "Медиана", "Среднее", "После паузы 3ч+", "После паузы 6ч+", "Ответов в выборке"].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody id="responses">{d.people.map(p => <tr key={p.name}><td>{p.name}</td><td>{p.sample ? `${fmt(p.median ?? 0)} сек` : "—"}</td><td>{p.sample ? `${fmt((p.mean ?? 0) / 60)} мин` : "—"}</td><td>{p.starts3}</td><td>{p.starts6}</td><td>{fmt(p.sample)}</td></tr>)}</tbody></table></div>
    <p className="annotation">Ответ — следующая реплика другого автора в том же мессенджере с интервалом до 3 часов. Возвращения после пауз тоже считаются отдельно внутри VK и Telegram, затем суммируются. Это не число уникальных разговоров: ответ мог прийти в другом приложении или офлайн. Первый контакт выбранного года не считается возвращением за границами этого года.</p>
    <div className="two-col vocabulary" id="words">{d.people.map(p => <div key={p.name}><h3>Словарь · {p.name}</h3><div className="word-list">{p.words.map(([word, n]) => <span key={word}>{word}<small>{n}</small></span>)}</div></div>)}</div>
    <p className="annotation">Частые русские слова от трёх букв после удаления базовых служебных слов. Исключены сообщения с пересылками и тексты от 1 000 символов. Короткие цитаты и задания могут оставаться. Это описание словоупотребления в выборке, а не точный личный словарь.</p>
    <div className="records" id="records"><div className="record"><small>Самый активный день</small><strong>{day ? fmt(day[1]) : "—"}</strong><p>{day ? `сообщений · ${formatDate(day[0])}` : "Нет данных"}</p></div><div className="record"><small>Самая долгая пауза</small><strong>{gap ? `${fmt(gap[0] / 86400)} дня` : "—"}</strong><p>{gap ? `${formatDate(gap[1])} — ${formatDate(gap[2])} Возобновил: ${gap[3]}.` : "Недостаточно сообщений для интервала."}</p></div><div className="record"><small>Доля общего архива</small><strong>{fmt(d.count / archive.views.all.all.count * 100)}%</strong><p>всех сообщений приходится на выбранные сервис и период.</p></div></div>
    <p className="annotation">Для рекорда дня и самой длинной паузы оба архива объединяются по времени. При выборе одного сервиса учитывается только он. Пауза означает отсутствие записей в предоставленных данных, а не отсутствие общения вообще.</p>
  </section>;
}

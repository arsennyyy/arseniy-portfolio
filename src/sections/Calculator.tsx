import { useState } from 'react';
import { ArrowUpRight, Calculator, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { maxHours, optionsFor, prices, serviceIds, urgencyRate, type ServiceId } from '../config/prices';
import { estimate, money, selection, type EstimateInput, type Selection } from '../utils/estimate';

export type ContactPrefill = { service: ServiceId; calculation?: EstimateInput };

export function CalculatorSection({onDiscuss}: {onDiscuss: (prefill: ContactPrefill) => void}) {
  const [lines, setLines] = useState<Selection[]>([selection('landing')]);
  const [urgent, setUrgent] = useState(false);
  const result = estimate(lines, urgent);
  function update(index: number, entry: Selection) { setLines(current => current.map((line, i) => i === index ? entry : line)); }
  function add() {
    const next = serviceIds.find(id => !lines.some(line => line.id === id));
    if (next) setLines([...lines, selection(next)]);
  }
  return <section className="section estimate-section" id="estimate"><div className="container">
    <div className="section-heading"><span className="eyebrow">Стоимость</span><h2>Сколько стоит проект<span>?</span></h2><p>Выберите услуги и нужные функции, чтобы оценить бюджет.</p></div>
    <div className="estimate-grid"><div className="estimate-config">
      {lines.map((line, i) => <fieldset className="estimate-line" key={i}><legend>{i === 0 ? 'Основная услуга' : `Дополнительная услуга ${i}`}</legend>
        <div className="estimate-select"><label className="select-wrap"><span className="sr-only">Услуга {i+1}</span><select value={line.id} onChange={event => update(i, selection(event.target.value as ServiceId))}>
          {serviceIds.map(id => <option key={id} value={id} disabled={id !== line.id && lines.some(entry => entry.id === id)}>{prices[id].label} · от {prices[id].amount} BYN{prices[id].group === 'hourly' ? '/ч' : ''}</option>)}
        </select><ChevronDown size={18}/></label>{lines.length > 1 && <button className="icon-btn" type="button" aria-label={`Удалить услугу ${i+1}`} onClick={() => setLines(lines.filter((_, n) => n !== i))}><Trash2 size={17}/></button>}</div>
        {prices[line.id].group === 'hourly' && <label className="hours">Количество часов<input min={1} max={maxHours} type="number" value={line.hours || ''} onChange={event => update(i, {...line, hours: Number(event.target.value)})}/></label>}
        {!!optionsFor(line.id).length && <div className="option-grid">{optionsFor(line.id).map(([id, label, amount]) => <label key={id} className="option"><input type="checkbox" checked={line.options.includes(id)} onChange={event => update(i, {...line, options: event.target.checked ? [...line.options, id] : line.options.filter(value => value !== id)})}/><span>{label}</span><small>+{amount} BYN</small></label>)}</div>}
      </fieldset>)}
      <div className="estimate-controls"><button className="btn btn-secondary" type="button" onClick={add} disabled={lines.length === serviceIds.length}><Plus size={16}/>Добавить услугу</button><label className="option urgent"><input type="checkbox" checked={urgent} onChange={event => setUrgent(event.target.checked)}/>Срочное выполнение <small>+{urgencyRate * 100}%</small></label></div>
    </div><aside className="estimate-total" aria-label="Результат расчёта"><span className="service-icon"><Calculator size={23}/></span><h3>Ваш расчёт</h3>
      <div aria-live="polite"><div className="total-number"><small>от</small> {money(result.total)} <small>BYN</small></div>
      <ul className="total-lines">{result.lines.map(line => <li key={line.label}><span>{line.label}{line.hours ? ` · ${line.hours} ч` : ''}{line.options.length ? <small>{line.options.map(option => option[1]).join(', ')}</small> : null}</span><strong>{money(line.amount)} BYN</strong></li>)}{urgent && <li><span>Срочность</span><strong>+{money(result.surcharge)} BYN</strong></li>}</ul>
      <div className="estimate-term"><span>Ориентировочный срок</span><strong>{result.term}</strong></div></div>
      <button className="btn btn-primary" type="button" onClick={() => onDiscuss({
        service: lines[0].id,
        calculation: { selections: lines.map(line => ({ ...line, hours: Number.isFinite(line.hours) ? line.hours : 1 })), urgent },
      })}>Обсудить этот расчёт <ArrowUpRight size={17}/></button>
      <p>Расчёт является предварительным. Точная стоимость и сроки определяются после обсуждения технического задания.</p>
    </aside></div>
  </div></section>;
}

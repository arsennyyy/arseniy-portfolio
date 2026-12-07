import { maxHours, optionsFor, prices, serviceIds, urgencyRate, type ServiceId } from '../config/prices.ts';

export type Selection = { id: ServiceId; options: string[]; hours: number };
export type EstimateInput = { selections: Selection[]; urgent: boolean };
export const selection = (id: ServiceId): Selection => ({ id, options: [], hours: 1 });
export const money = (amount: number) => new Intl.NumberFormat('ru-BY', { maximumFractionDigits: 2 }).format(amount);

export function estimate(selections: Selection[], urgent: boolean) {
  const lines = selections.map(({ id, options, hours }) => {
    const item = prices[id];
    const selected = optionsFor(id).filter(([option]) => options.includes(option));
    const count = item.group === 'hourly' ? Math.min(maxHours, Math.max(1, Math.trunc(hours) || 1)) : 1;
    return { label: item.label, options: selected, hours: item.group === 'hourly' ? count : 0,
      days: item.days, amount: item.amount * count + selected.reduce((sum, option) => sum + option[2], 0) };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const surcharge = urgent ? Math.round(subtotal * urgencyRate * 100) / 100 : 0;
  const total = Math.round((subtotal + surcharge) * 100) / 100;
  const min = lines.reduce((sum, line) => sum + line.days[0], 0);
  const max = lines.reduce((sum, line) => sum + line.days[1], 0);
  const term = !lines.length ? '—' : !max || urgent ? 'По согласованию' : `${min}–${max} дн.`;
  const summary = [...lines.map(line => `${line.label}${line.hours ? ` (${line.hours} ч)` : ''}${line.options.length ? ` · ${line.options.map(([, label, price]) => `${label} (+${money(price)} BYN)`).join(', ')}` : ''} — ${money(line.amount)} BYN`),
    ...(urgent ? [`Срочность +${urgencyRate * 100}% · ${money(surcharge)} BYN`] : []), `Предварительно: от ${money(total)} BYN`, `Ориентировочный срок: ${term}`].join('\n');
  return { lines, subtotal, surcharge, total, term, maxDays: max, summary };
}

export function readEstimate(input: unknown) {
  if (!input || typeof input !== 'object') return null;
  const { selections, urgent } = input as Partial<EstimateInput>;
  if (!Array.isArray(selections) || !selections.length || selections.length > serviceIds.length || typeof urgent !== 'boolean') return null;
  const seen = new Set<ServiceId>();
  for (const line of selections) {
    if (!line || !serviceIds.includes(line.id) || !Array.isArray(line.options) || seen.has(line.id)) return null;
    const allowed = optionsFor(line.id).map(([id]) => id);
    if (line.options.length > allowed.length || line.options.some((option: string) => !allowed.includes(option))) return null;
    if (typeof line.hours !== 'number' || !Number.isFinite(line.hours)) return null;
    seen.add(line.id);
  }
  return estimate(selections, urgent);
}

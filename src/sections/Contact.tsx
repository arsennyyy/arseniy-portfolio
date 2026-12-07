import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, ChevronDown, Clock3, Copy, GitFork, MapPin, Send, X } from 'lucide-react';
import { identity } from '../config/site';
import { prices, serviceIds } from '../config/prices';
import { budgetForEstimate, budgets, deadlineForEstimate, deadlines, emailInput, emptyLead, formatLead, formatPhoneInput, leadLimits, normalizeLead, telegramInput, validateLead, type Errors, type Field } from '../utils/lead';
import { estimate } from '../utils/estimate';
import type { ContactPrefill } from './Calculator';
import { clipboard } from './Projects';

const inputFields = [
  { id: 'name', label: 'Имя', type: 'text', auto: 'name', placeholder: 'Как к вам обращаться' },
  { id: 'telegram', label: 'Ник в Telegram', type: 'text', auto: 'off', placeholder: 'username' },
  { id: 'email', label: 'Ваш email', type: 'email', auto: 'email', placeholder: 'name@example.com' },
  { id: 'phone', label: 'Телефон', type: 'tel', auto: 'tel', placeholder: '+375 29 000 00 00' },
] as const;

type Choice = 'service' | 'budget' | 'deadline';
const sentNotice = 'Спасибо! Заявка отправлена. Я свяжусь с вами по указанным контактам.';
const statusApi = `${identity.api.replace(/\/$/, '')}/status`;

function formatPhone(field: HTMLInputElement) {
  const raw = field.value;
  const caret = field.selectionStart ?? raw.length;
  const formatted = formatPhoneInput(raw);
  if (raw === formatted) return;
  field.value = formatted;
  if (caret === raw.length) return;
  const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, '').length;
  const digitPositions = [...formatted.matchAll(/\d/g)];
  const position = digitsBeforeCaret ? (digitPositions[digitsBeforeCaret - 1]?.index ?? formatted.length - 1) + 1 : Number(formatted.startsWith('+'));
  field.setSelectionRange(position, position);
}

export function Contact({prefill}: {prefill: ContactPrefill | null}) {
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'idle'|'pending'|'sent'|'queued'|'error'>('idle');
  const [notice, setNotice] = useState('');
  const [receipt, setReceipt] = useState<string | null>(null);
  const [githubNotice, setGithubNotice] = useState('');
  const submission = useRef<{ payload: string; id: string } | null>(null);
  const [hideEstimate, setHideEstimate] = useState<ContactPrefill | null>();
  const [choices, setChoices] = useState<{prefill: ContactPrefill | null; values: Partial<Record<Choice, string>>}>();
  const formRef = useRef<HTMLFormElement>(null);
  const calculation = prefill !== hideEstimate ? prefill?.calculation : undefined;
  const attachment = calculation ? estimate(calculation.selections, calculation.urgent) : null;
  const localChoices = choices?.prefill === prefill ? choices.values : {};
  const service = attachment ? attachment.lines.map(line => line.label).join(', ') : localChoices.service ?? (prefill ? prices[prefill.service].label : '');
  const budget = localChoices.budget ?? (attachment ? budgetForEstimate(attachment.total) : '');
  const deadline = localChoices.deadline ?? (attachment ? deadlineForEstimate(attachment.maxDays, calculation?.urgent ?? false) : '');

  useEffect(() => {
    if (!receipt || state !== 'queued') return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function checkDelivery() {
      try {
        const response = await fetch(statusApi, {
          method:'POST',
          headers:{ 'Content-Type':'application/json' },
          body:JSON.stringify({ requestId:receipt }),
          signal:AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
        });
        const status = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok && status.ok === true && status.delivery === 'sent') {
          setState('sent');
          setNotice(sentNotice);
          setReceipt(null);
          return;
        }
      } catch {
        // The submitted request can still be delivered when a status check fails.
      }
      if (!controller.signal.aborted) timer = setTimeout(checkDelivery, 4500);
    }
    timer = setTimeout(checkDelivery, 1600);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [receipt, state]);

  function choose(field: Choice, value: string) {
    setChoices({ prefill, values: { ...localChoices, [field]: value } });
  }

  function readLead(form: HTMLFormElement) {
    const data = new FormData(form);
    const lead = normalizeLead({...emptyLead, ...Object.fromEntries(data), estimate: attachment?.summary});
    const incomplete = validateLead(lead, data.get('consent') === 'on');
    setErrors(incomplete);
    const first = Object.keys(incomplete)[0];
    if (first) {
      setState('idle');
      setNotice('Проверьте выделенные поля.');
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return null;
    }
    return { lead, website: String(data.get('website') ?? ''), calculation };
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'pending') return;
    const form = event.currentTarget;
    const result = readLead(form);
    if (!result) return;
    setReceipt(null);
    setState('pending'); setNotice('Отправляем заявку…');
    try {
      const payload = JSON.stringify({...result.lead, calculation: result.calculation});
      if (submission.current?.payload !== payload) submission.current = { payload, id: crypto.randomUUID() };
      const requestId = submission.current.id;
      const response = await fetch(identity.googleForm || identity.api, { method:'POST',
        headers:{ 'Content-Type':identity.googleForm ? 'text/plain;charset=UTF-8' : 'application/json' },
        body: JSON.stringify({...result.lead, calculation: result.calculation, website: result.website, consent: true, requestId,
          ...(identity.googleForm && {kind:'public-contact'})}),
        signal: AbortSignal.timeout(25000) });
      const body = await response.json();
      if (!response.ok || body?.ok !== true) throw new Error(body?.message || 'Не удалось отправить заявку. Попробуйте ещё раз.');
      if (response.status === 202 || body.delivery === 'queued') {
        setState('queued');
        setNotice('Заявка принята. Письмо отправляется…');
        setReceipt(requestId);
      } else {
        setState('sent');
        setNotice(sentNotice);
      }
      submission.current = null;
      form.reset(); setHideEstimate(prefill); setChoices({prefill,values:{service:'',budget:'',deadline:''}});
    } catch (error) {
      setState('error');
      setNotice(error instanceof Error && (error.message.startsWith('Не удалось') || error.message.startsWith('Слишком'))
        ? error.message : 'Не удалось отправить заявку. Попробуйте ещё раз или скопируйте её текст.');
    }
  }
  async function copy(telegram: boolean) {
    if (!formRef.current) return;
    const result = readLead(formRef.current);
    if (!result) return;
    try {
      const message = formatLead(result.lead);
      if (telegram && identity.telegram) {
        location.href = `https://t.me/${identity.telegram}?text=${encodeURIComponent(message)}`;
        return;
      }
      await clipboard(message); setState('idle'); setNotice('Текст заявки скопирован.');
    } catch { setNotice('Не удалось скопировать заявку.'); }
  }
  async function copyGithub() {
    try { await clipboard(identity.github); setGithubNotice('Ссылка на GitHub скопирована.'); }
    catch { setGithubNotice('Не удалось скопировать ссылку.'); }
  }
  const attrs = (id: Field) => ({ id: `lead-${id}`, name: id, required: true, 'aria-invalid': !!errors[id], 'aria-describedby': errors[id] ? `error-${id}` : undefined });
  const error = (id: Field | 'consent') => errors[id] && <small className="field-error" id={`error-${id}`}>{errors[id]}</small>;
  return <section className="section contact-section" id="contact"><div className="container contact-grid">
    <div className="contact-copy"><span className="eyebrow">Контакты</span><h2>Давайте обсудим<br/>ваш проект<span>.</span></h2><p>Расскажите о своей задаче. Обсудим возможное решение, стоимость и сроки.</p>
      <div className="contact-links"><div><MapPin size={20}/><span>Минск, Беларусь · Работаю удалённо</span></div><div className="github-contact"><a href={identity.github} target="_blank" rel="noreferrer"><GitFork size={20}/><span>Профиль на GitHub</span><ArrowUpRight size={17}/></a><button type="button" className="icon-btn" aria-label="Скопировать ссылку на GitHub" onClick={() => void copyGithub()}><Copy size={17}/></button></div>{identity.telegram && <a href={`https://t.me/${identity.telegram}`} target="_blank" rel="noreferrer"><Send size={20}/><span>Telegram</span><ArrowUpRight size={17}/></a>}</div>
      <p className="copy-notice" role="status">{githubNotice}</p>
    </div>
    <form className="contact-form" ref={formRef} noValidate onSubmit={submit} onInput={() => { if (state === 'sent') {setState('idle'); setNotice('');} }}>
      <div className="form-grid">{inputFields.map(field => {
        const input = <input {...attrs(field.id)} aria-label={field.label} type={field.type}
          autoComplete={field.auto} autoCapitalize="off" placeholder={field.placeholder}
          spellCheck={field.id === 'name'} maxLength={field.id === 'telegram' ? 32 : field.id === 'phone' ? undefined : leadLimits[field.id]}
          onChange={event => {
            const element = event.currentTarget;
            if (field.id === 'telegram') element.value = telegramInput(element.value);
            if (field.id === 'email') element.value = emailInput(element.value);
            if (field.id === 'phone') formatPhone(element);
          }}/>;
        return <label className="form-field" key={field.id}>{field.label}
          {field.id === 'telegram' ? <span className="telegram-input"><span aria-hidden="true">@</span>{input}</span> : input}
          {error(field.id)}
        </label>;
      })}
      <label className="form-field full">Услуга{attachment
        ? <textarea {...attrs('service')} className="estimate-services" aria-label="Услуга" value={service} rows={Math.min(3, attachment.lines.length)} readOnly/>
        : <span className="select-wrap"><select {...attrs('service')} aria-label="Услуга" value={service} onChange={event => choose('service',event.target.value)}><option value="">Выберите услугу</option>{serviceIds.map(id => <option key={id}>{prices[id].label}</option>)}<option>Другая задача</option></select><ChevronDown size={17}/></span>}{error('service')}</label>
      {([{id:'budget', title:'Бюджет', list:budgets, value:budget}, {id:'deadline', title:'Желаемый срок', list:deadlines, value:deadline}] as const).map(item => <label className="form-field" key={item.id}>{item.title}<span className="select-wrap"><select {...attrs(item.id)} aria-label={item.title} value={item.value} onChange={event => choose(item.id,event.target.value)}><option value="">Выберите вариант</option>{item.list.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={17}/></span>{error(item.id)}</label>)}
      <label className="form-field full">Описание задачи<textarea {...attrs('description')} aria-label="Описание задачи" rows={4} maxLength={leadLimits.description} placeholder="Что нужно сделать и какой результат вы хотите получить?"/>{error('description')}</label></div>
      {attachment && <div className="attachment"><div><strong>Добавлен предварительный расчёт</strong><div>{attachment.summary}</div></div><button className="icon-btn" type="button" aria-label="Убрать расчёт из заявки" onClick={() => setHideEstimate(prefill)}><X size={18}/></button></div>}
      <input className="trap" tabIndex={-1} aria-hidden="true" autoComplete="off" type="text" name="website" />
      <label className="consent"><input type="checkbox" name="consent" required aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'error-consent' : undefined}/>Согласен на обработку указанных контактов для ответа на заявку.</label>{error('consent')}
      <div className="actions form-actions"><button className="btn btn-primary" type="submit" disabled={state === 'pending'}><Send size={17}/>{state === 'pending' ? 'Отправляем…' : 'Отправить заявку'}</button><button className="btn btn-secondary" type="button" onClick={() => void copy(false)}><Copy size={17}/> Скопировать заявку</button>{identity.telegram && <button className="btn btn-secondary" type="button" onClick={() => void copy(true)}>Открыть Telegram</button>}</div>
      <div className={`form-notice ${state}`} role="status">
        {state === 'sent' && <Check size={18} aria-hidden="true"/>}
        {state === 'queued' && <Clock3 size={18} aria-hidden="true"/>}
        {notice}
      </div>
    </form>
  </div></section>;
}

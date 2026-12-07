import { AsYouType, parsePhoneNumberFromString } from 'libphonenumber-js/min';

export const budgets = ['До 100 BYN', '100–300 BYN', '300–500 BYN', '500–1000 BYN', 'Более 1000 BYN', 'Пока не определился'] as const;
export const deadlines = ['Срочно', 'В течение недели', 'В течение двух недель', 'В течение месяца', 'Не имеет значения'] as const;
export const leadLimits = { name: 90, telegram: 33, email: 254, phone: 30, service: 400, budget: 40, deadline: 40, description: 2500, estimate: 5000 };
export type Field = keyof typeof leadLimits;
export type Lead = Record<Field,string>;
export const emptyLead: Lead = { name:'', telegram:'', email:'', phone:'', service:'', budget:'', deadline:'', description:'', estimate:'' };
export type Errors = Partial<Record<Field | 'consent', string>>;

export const telegramInput = (value: string) => value.replace(/[^A-Z0-9_]/gi, '').slice(0, 32);
export const emailInput = (value: string) => value.replace(/[^A-Z0-9.!#$%&'*+\-/=?^_`{|}~@]/gi, '').slice(0, leadLimits.email);

export function formatPhoneInput(value: string) {
  const digits = value.replace(/\D/g, '').replace(/^00/, '').slice(0, 15);
  if (!digits) return value.startsWith('+') ? '+' : '';
  return new AsYouType().input(`+${digits}`);
}

export function budgetForEstimate(total: number) {
  if (total < 100) return budgets[0];
  if (total <= 300) return budgets[1];
  if (total <= 500) return budgets[2];
  if (total <= 1000) return budgets[3];
  return budgets[4];
}

export function deadlineForEstimate(maxDays: number, urgent: boolean) {
  if (urgent) return deadlines[0];
  if (!maxDays || maxDays > 30) return '';
  if (maxDays <= 7) return deadlines[1];
  if (maxDays <= 14) return deadlines[2];
  return deadlines[3];
}

export function normalizeLead(input: unknown): Lead {
  const data = input && typeof input === 'object' ? input as Record<string,unknown> : {};
  const lead = {...emptyLead};
  for (const key of Object.keys(leadLimits) as Field[]) {
    const value = typeof data[key] === 'string' ? data[key].trim() : '';
    lead[key] = key === 'telegram' && value && !value.startsWith('@') ? `@${value}` : value;
  }
  return lead;
}

export function validateLead(lead: Lead, consent: boolean): Errors {
  const errors: Errors = {};
  if (lead.name.length < 2) errors.name = 'Укажите имя.';
  if (!/^@[a-z\d][a-z\d_]{3,30}[a-z\d]$/i.test(lead.telegram)) errors.telegram = 'Введите ник Telegram, например @project_team.';
  if (lead.email !== emailInput(lead.email) ||
      !/^[^@.]+(?:\.[^@.]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z\d-]+$/i.test(lead.email)) {
    errors.email = 'Введите email латиницей, например name@example.com.';
  }
  if (!/^\+[\d\s()-]+$/.test(lead.phone) || !parsePhoneNumberFromString(lead.phone)?.isPossible()) {
    errors.phone = 'Введите полный номер с кодом страны, например +375 29 123 45 67.';
  }
  if (!lead.service) errors.service = 'Выберите услугу.';
  if (!budgets.some(item => item === lead.budget)) errors.budget = 'Выберите бюджет.';
  if (!deadlines.some(item => item === lead.deadline)) errors.deadline = 'Выберите желаемый срок.';
  if (lead.description.length < 10) errors.description = 'Опишите задачу минимум в 10 символах.';
  if (!consent) errors.consent = 'Подтвердите согласие на обработку контактов для ответа.';
  for (const field of Object.keys(leadLimits) as Field[]) {
    if (lead[field].length > leadLimits[field]) errors[field] = `Максимум ${leadLimits[field]} символов.`;
  }
  return errors;
}

export function formatLead(lead: Lead) {
  return [
    'Здравствуйте! Хочу обсудить проект.', '', `Имя: ${lead.name}`, `Telegram: ${lead.telegram}`,
    `Email: ${lead.email}`, `Телефон: ${lead.phone}`, `Услуга: ${lead.service}`,
    `Бюджет: ${lead.budget}`, `Срок: ${lead.deadline}`, '', 'Описание задачи:', lead.description,
    ...(lead.estimate ? ['', 'Расчёт с сайта:', lead.estimate] : []), '', 'Сообщение сформировано на сайте AB / DEV.',
  ].join('\n');
}

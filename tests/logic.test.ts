import { describe, expect, it } from 'vitest';
import { estimate, selection } from '../src/utils/estimate';
import { formatLead, normalizeLead, validateLead } from '../src/utils/lead';

describe('калькулятор', () => {
  it('суммирует услуги и опции, затем применяет процент', () => {
    const result = estimate([{...selection('landing'), options:['telegram','api']}, selection('bot')], true);
    expect(result.subtotal).toBe(420);
    expect(result.surcharge).toBe(126);
    expect(result.total).toBe(546);
    expect(result.summary).toContain('Интеграция Telegram');
  });
  it('не учитывает чужие и повторяющиеся опции', () => {
    expect(estimate([{...selection('qa'), options:['database','mobile','mobile']}], false).total).toBe(70);
  });
  it('ограничивает количество часов', () => {
    expect(estimate([{...selection('support'), hours:-10}], false).total).toBe(30);
    expect(estimate([{...selection('consult'), hours:Infinity}], false).total).toBe(1000);
    expect(estimate([], true).total).toBe(0);
  });
});

describe('форма', () => {
  const valid = {name:'Тест клиента', telegram:'project_user', email:'user@example.com', phone:'+375 (29) 000-00-00',
    service:'Лендинг', budget:'100–300 BYN', deadline:'В течение недели', description:'Нужен сайт с каталогом.',
    estimate:'Предварительно: от 200 BYN'};
  it('требует все три контакта, описание и согласие', () => {
    const errors = validateLead(normalizeLead({}), false);
    expect(Object.keys(errors)).toEqual(expect.arrayContaining(['name','telegram','email','phone','description','consent']));
  });
  it('нормализует ник и добавляет все контакты и расчёт в письмо', () => {
    const lead = normalizeLead(valid);
    expect(validateLead(lead, true)).toEqual({});
    for (const value of ['@project_user', valid.email, valid.phone, valid.estimate]) expect(formatLead(lead)).toContain(value);
  });
  it('отклоняет неверные контакты и неизвестные варианты', () => {
    expect(Object.keys(validateLead(normalizeLead({...valid, telegram:'@1', email:'a@b', phone:'123a567', budget:'x'}), true))).toEqual(['telegram','email','phone','budget']);
  });
});

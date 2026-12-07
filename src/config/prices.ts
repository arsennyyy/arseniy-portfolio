const priceOptions = {
  web: [['telegram', 'Интеграция Telegram', 50], ['api', 'Интеграция API', 70], ['payment', 'Онлайн-оплата', 100], ['page', 'Дополнительная страница', 40], ['seo', 'Базовое SEO', 50], ['locale', 'Дополнительный язык', 100], ['database', 'Подключение базы данных', 70]],
  bot: [['database', 'База данных', 50], ['admin', 'Административные функции', 70], ['api', 'Стороннее API', 70], ['ai', 'Интеграция ИИ', 100], ['alerts', 'Автоматические уведомления', 30], ['payment', 'Онлайн-оплата', 100]],
  qa: [['mobile', 'Проверка мобильной версии', 20], ['api', 'API-тестирование', 40], ['retest', 'Повторное тестирование', 25]],
  automation: [['telegram', 'Интеграция Telegram', 40], ['api', 'Внешнее API', 70], ['database', 'Интеграция с базой данных', 70], ['table', 'Обработка Excel и CSV', 30], ['ai', 'Подключение ИИ', 100]],
  api: [['auth', 'Авторизация', 70], ['database', 'Подключение базы данных', 70], ['payment', 'Платёжная интеграция', 100]],
  parsing: [['schedule', 'Обновление по расписанию', 45], ['export', 'Дополнительный формат выгрузки', 25]],
  app: [['database', 'Подключение базы данных', 70], ['api', 'Внешнее API', 70], ['export', 'Экспорт данных', 40]],
  fix: [['mobile', 'Доработка мобильной версии', 35], ['form', 'Подключение формы', 50]],
  hourly: [],
} as const;

export const prices = {
  landing: { label: 'Лендинг', amount: 200, group: 'web', days: [3, 7] },
  business: { label: 'Сайт-визитка', amount: 250, group: 'web', days: [4, 9] },
  corporate: { label: 'Корпоративный сайт', amount: 400, group: 'web', days: [7, 14] },
  shop: { label: 'Интернет-магазин', amount: 600, group: 'web', days: [10, 21] },
  bot: { label: 'Telegram-бот', amount: 100, group: 'bot', days: [2, 6] },
  api: { label: 'Backend / API', amount: 100, group: 'api', days: [3, 8] },
  parsing: { label: 'Парсинг данных', amount: 60, group: 'parsing', days: [1, 4] },
  automation: { label: 'Автоматизация', amount: 100, group: 'automation', days: [2, 7] },
  app: { label: 'Индивидуальное приложение', amount: 150, group: 'app', days: [5, 14] },
  fix: { label: 'Доработка сайта', amount: 30, group: 'fix', days: [1, 3] },
  qa: { label: 'Тестирование', amount: 50, group: 'qa', days: [1, 4] },
  support: { label: 'Техническая поддержка', amount: 30, group: 'hourly', days: [0, 0] },
  consult: { label: 'Консультация', amount: 25, group: 'hourly', days: [0, 0] },
} as const;

export type ServiceId = keyof typeof prices;
export const serviceIds = Object.keys(prices) as ServiceId[];
export const optionsFor = (id: ServiceId): ReadonlyArray<readonly [string, string, number]> => priceOptions[prices[id].group];
export const urgencyRate = 0.3;
export const maxHours = 40;

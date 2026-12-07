export const filters = ['Все', 'Веб-сайты', 'Интернет-магазины', 'Веб-приложения', 'Desktop-приложения', 'Telegram-боты', 'Автоматизация'] as const;

type Project = {
  id: string; name: string; type: string; status: string; tags: string[];
  category: Array<(typeof filters)[number]>; description: string; role: string; details: string;
  features: string[]; images: Array<[string, string]>; mobile?: string;
  links: Array<[string, string]>;
};

export const projects: Project[] = [
  {
    id: 'well-event', name: 'Well Event', type: 'Коммерческий сайт · Интернет-магазин', status: 'Действующий проект', category: ['Веб-сайты', 'Интернет-магазины'],
    description: 'Сайт кейтеринговой компании с каталогом, фильтрами, корзиной и оформлением заказов.',
    role: 'Разработка и доработка интерфейса и каталога, интеграция с CMS',
    details: 'Адаптивный интерфейс реализован по макетам Figma. Каталог подключён к MODX и miniShop2, фильтрация работает через mFilter2. Корзина обновляется через AJAX при изменении количества товаров.',
    tags: ['MODX', 'miniShop2', 'mFilter2', 'Tailwind CSS', 'JavaScript', 'jQuery', 'PHP'],
    features: ['Вёрстка по Figma для десктопа и смартфонов', 'Каталог, категории, фильтры по цене и сортировка', 'Динамическая корзина и изменение количества товаров', 'Оформление заказа, доставка и самовывоз', 'Интеграция онлайн-оплаты через ЮKassa', 'Формы обратной связи, галерея проектов и исправление ошибок'],
    images: [['well-home.webp', 'Главная страница Well Event'], ['well-catalog.webp', 'Каталог «Мобильный фуршет»'], ['well-product.webp', 'Карточка фуршетного набора'], ['well-filter.webp', 'Каталог с фильтром по категории'], ['well-mobile.webp', 'Главная страница на телефоне']], mobile: 'well-mobile.webp',
    links: [['Открыть сайт', 'https://wellevent.ru/'], ['Смотреть каталог', 'https://wellevent.ru/mobile-buffet/'], ['Макет Figma', 'https://www.figma.com/design/S6kr0h41jQ7NWZFkucBm5b/кейтиринг-Well-Event?node-id=0-1']],
  },
  {
    id: 'atelier-pc', name: 'Atelier PC', type: 'Интернет-магазин · Конфигуратор ПК', status: 'Локальная демонстрация', category: ['Интернет-магазины', 'Веб-приложения', 'Автоматизация'],
    description: 'Магазин комплектующих с проверкой совместимости деталей и подбором сборки по бюджету.',
    role: 'Разработка магазина, серверной логики конфигуратора и интерфейса',
    details: 'Django обслуживает каталог, корзину, демо-заказы и API конструктора. Сервер проверяет характеристики компонентов и предлагает замены. В локальном демо цены и остатки учебные, платежи не проводятся.',
    tags: ['Python', 'Django', 'PostgreSQL', 'Docker Compose', 'JavaScript'],
    features: ['Каталог с фильтрами и карточки деталей', 'Конфигуратор с проверкой совместимости и заменами', 'Диалоговый подбор деталей под задачи и бюджет', 'Корзина, демо-заказы и управление каталогом в Django Admin'],
    images: [['atelier-home.webp', 'Главная Atelier PC'], ['atelier-catalog.webp', 'Каталог комплектующих'], ['atelier-product.webp', 'Карточка процессора'], ['atelier-builder.webp', 'Конфигуратор ПК'], ['atelier-cart.webp', 'Корзина и оформление демо-заказа'], ['atelier-assistant.webp', 'Интерфейс подбора сборки'], ['atelier-mobile.webp', 'Магазин на телефоне']], mobile: 'atelier-mobile.webp', links: [],
  },
  {
    id: 'speak-up', name: 'Speak Up', type: 'Desktop-приложение · Обучение', status: 'Сборка для Windows', category: ['Desktop-приложения'],
    description: 'Разговорный тренажёр английского с входным тестом, персональным маршрутом и голосовыми упражнениями.',
    role: 'Разработка Windows-приложения, заданий и голосового взаимодействия',
    details: 'Приложение на Electron. Whisper распознаёт речь локально. Результаты входного теста и устных заданий формируют маршрут, а история и настройки сохраняются в локальном профиле.',
    tags: ['Electron', 'JavaScript', 'HTML', 'CSS', 'whisper.cpp'],
    features: ['Входное тестирование из 20 вопросов и двух устных заданий', 'Персональный маршрут, мини-проверки навыков', 'Голосовые диалоги и упражнения на произношение', 'Локальное распознавание речи и интерфейс на русском и английском'],
    images: [['speak-home.webp', 'Стартовый экран Speak Up'], ['speak-result.webp', 'Результаты входного тестирования'], ['speak-route.webp', 'Персональный маршрут обучения'], ['speak-dialogue.webp', 'Интерфейс голосового диалога'], ['speak-live.webp', 'Устная практика']], links: [['GitHub', 'https://github.com/arsennyyy/speakup']],
  },
  {
    id: 'plus-vibe', name: '+Vibe', type: 'Event Management Platform · Fullstack', status: 'Мой проект', category: ['Веб-приложения'],
    description: 'Платформа для организации концертов и продажи билетов с интерактивной схемой зала.',
    role: 'Разработка платформы, API и пользовательских сценариев',
    details: 'React-клиент обращается к REST API на ASP.NET Core. Entity Framework Core связывает сервер с PostgreSQL. У посетителей, организаторов и администраторов разные права и рабочие интерфейсы.',
    tags: ['C#', 'ASP.NET Core', 'Entity Framework Core', 'React', 'PostgreSQL', 'REST API'],
    features: ['Афиша с поиском и фильтрами', 'Карточки мероприятий и интерактивная схема зала', 'Управление мероприятиями и модерация', 'Интеграция с ЮKassa и выдача PDF/QR-билетов'],
    images: [['vibe-home.webp', 'Главная страница +Vibe'], ['vibe-catalog.webp', 'Афиша концертов'], ['vibe-event.webp', 'Карточка события'], ['vibe-seats.webp', 'Схема зала'], ['vibe-organizer.webp', 'Редактор мероприятия для организатора']], links: [],
  },
  {
    id: 'clippulse', name: 'КлипПульс', type: 'Desktop-приложение · Видеомонтаж', status: 'Сборка для Windows', category: ['Desktop-приложения', 'Автоматизация'],
    description: 'Приложение для Windows, которое помогает находить моменты в длинных роликах и делать вертикальные клипы для Shorts и TikTok.',
    role: 'Разработка приложения, анализа видео и экспорта клипов',
    details: 'Программа принимает ссылку или локальный файл. Whisper распознаёт речь и помогает подобрать фрагменты. Перед экспортом можно поменять границы клипа, кадрирование и текст субтитров.',
    tags: ['Python', 'Tkinter', 'FFmpeg', 'Whisper', 'yt-dlp'],
    features: ['Поиск фрагментов длиной 15–45 секунд', 'Предпросмотр и ручная правка таймкодов', 'Кадрирование в 9:16 с выбором режима', 'Экспорт MP4 1080 × 1920 со встроенными субтитрами и отдельным SRT'],
    images: [['clippulse-studio.webp', 'Студия нарезки КлипПульс'], ['clippulse-editor.webp', 'Ранний интерфейс редактора КлипПульс']], links: [],
  },
  {
    id: 'blr-news', name: 'Беларусь · Дайджест', type: 'Telegram-бот · Автоматизация', status: 'Публичный канал', category: ['Telegram-боты', 'Автоматизация'],
    description: 'Подготовка и публикация новостей о Беларуси в Telegram с редакторским одобрением.',
    role: 'Адаптация новостного пайплайна под Беларусь и интеграция с Telegram',
    details: 'CLI на Bun собирает новости через Google News RSS, ранжирует и убирает дубли. Материалы проходят редакторскую очередь. Одобренные записи можно публиковать через Telegram Bot API.',
    tags: ['TypeScript', 'Bun', 'RSS', 'Telegram API', 'Sharp'],
    features: ['Сбор и ранжирование новостей через RSS', 'Фильтрация тем и удаление дублей', 'Форматирование текста и подготовка изображений', 'Публикация одобренных материалов через Telegram Bot API'],
    images: [['telegram.webp', 'Публикации канала «Беларусь · Дайджест»']], links: [['Канал', 'https://t.me/blrnewsdigest'], ['GitHub', 'https://github.com/arsennyyy/blr-news-digest']],
  },
];

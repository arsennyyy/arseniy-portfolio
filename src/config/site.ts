export const identity = {
  name: 'Арсений Быков',
  location: 'Минск, Беларусь',
  github: 'https://github.com/arsennyyy',
  telegram: '',
  api: import.meta.env.VITE_CONTACT_API || '/api/contact',
  googleForm: import.meta.env.VITE_GOOGLE_PUBLIC_FORM || '',
};

export const navigation = [
  ['home', 'Главная'], ['works', 'Работы'], ['services', 'Услуги'],
  ['estimate', 'Стоимость'], ['about', 'О себе'], ['faq', 'FAQ'],
] as const;

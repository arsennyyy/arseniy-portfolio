import { expect, test } from '@playwright/test';

test('фильтры и полноэкранная галерея открываются с клавиатуры', async ({page}) => {
  await page.goto('/#works');
  const portfolios = page.locator('#works');
  await expect(portfolios.locator('article')).toHaveCount(6);
  await portfolios.getByRole('button',{name:'Desktop-приложения'}).click();
  await expect(portfolios.locator('article')).toHaveCount(2);
  await portfolios.getByRole('article').filter({hasText:'Speak Up'}).getByRole('link',{name:'Подробнее',exact:true}).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog',{name:'Speak Up'});
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Полноэкранный просмотр',exact:true}).click();
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText('Результаты входного тестирования')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.goto('/#project/well-event');
  await expect(page.getByRole('dialog',{name:'Well Event'})).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('link',{name:'Смотреть каталог'})).toHaveAttribute('href','https://wellevent.ru/mobile-buffet/');
  await expect(page.getByRole('dialog').getByText('Интеграция онлайн-оплаты через ЮKassa')).toBeVisible();
  await page.goto('/#project/clippulse');
  await expect(page.getByRole('dialog',{name:'КлипПульс'}).getByAltText('Студия нарезки КлипПульс')).toBeVisible();
  await expect(page.getByRole('dialog',{name:'КлипПульс'}).getByText('Сборка для Windows')).toBeVisible();
});

test('калькулятор пересчитывает несколько услуг и переносит расчёт', async ({page}) => {
  await page.goto('/#estimate');
  const calc = page.locator('#estimate');
  await calc.getByText('Интеграция Telegram',{exact:true}).check();
  await calc.getByRole('button',{name:'Добавить услугу'}).click();
  await calc.getByLabel('Услуга 2').selectOption('bot');
  await calc.getByText('Срочное выполнение').check();
  await expect(calc.locator('.total-number')).toHaveText('от 455 BYN');
  await calc.getByLabel('Услуга 2').selectOption('qa');
  await expect(calc.getByText('Административные функции')).toHaveCount(0);
  await expect(calc.getByText('API-тестирование',{exact:true})).toBeVisible();
  await calc.getByRole('button',{name:'Обсудить этот расчёт'}).click();
  await expect(page.getByLabel('Услуга',{exact:true})).toHaveValue('Лендинг, Тестирование');
  await expect(page.getByLabel('Бюджет',{exact:true})).toHaveValue('300–500 BYN');
  await expect(page.getByLabel('Желаемый срок',{exact:true})).toHaveValue('Срочно');
  await expect(page.locator('.attachment')).toContainText('390 BYN');
  await expect(page.locator('.attachment')).toContainText('Интеграция Telegram (+50 BYN)');
});

test('форма различает ошибку, ожидание и отправку письма', async ({page}) => {
  let delivery: 'error' | 'queued' | 'sent' = 'error';
  let receipt: string | undefined;
  await page.route('**/api/contact', async route => {
    const body = route.request().postDataJSON();
    expect(route.request().postDataJSON()).toMatchObject({name:'Тест Клиент', telegram:'@test_user', email:'guest@example.com',
      phone:'+375 29 000 00 00', service:'Telegram-бот', consent:true});
    if (delivery === 'error') {
      await route.fulfill({status:503, json:{ok:false, message:'Не удалось сохранить заявку.'}});
    } else {
      if (delivery === 'queued') receipt = body.requestId;
      await route.fulfill({status:delivery === 'queued' ? 202 : 200, json:{ok:true, delivery}});
    }
  });
  await page.route('**/api/contact/status', async route => {
    expect(receipt).toBeTruthy();
    expect(route.request().postDataJSON()).toEqual({requestId:receipt});
    await route.fulfill({status:200,json:{ok:true,delivery:'sent'}});
  });
  await page.goto('/#services');
  await page.getByRole('button',{name:'Заказать: Telegram-боты'}).click();
  const form = page.locator('#contact');
  await form.getByRole('button',{name:'Отправить заявку'}).click();
  await expect(form.getByText('Укажите имя.')).toBeVisible();
  await expect(form.getByLabel('Имя',{exact:true})).toBeFocused();
  async function fill() {
    await form.getByLabel('Имя',{exact:true}).fill('Тест Клиент');
    await form.getByLabel('Ник в Telegram').fill('test_user');
    await form.getByLabel('Ваш email').fill('guest@example.com');
    await form.getByLabel('Телефон',{exact:true}).fill('+375290000000');
    await form.getByLabel('Услуга',{exact:true}).selectOption('Telegram-бот');
    await form.getByLabel('Бюджет',{exact:true}).selectOption('100–300 BYN');
    await form.getByLabel('Желаемый срок').selectOption('В течение недели');
    await form.getByLabel('Описание задачи').fill('Нужен бот для приёма заявок.');
    await form.getByLabel('Согласен на обработку', {exact:false}).check();
  }
  await fill();
  await form.getByRole('button',{name:'Отправить заявку'}).click();
  await expect(form.locator('form').getByRole('status')).toContainText('Не удалось сохранить');
  await expect(form.getByLabel('Ваш email')).toHaveValue('guest@example.com');
  delivery = 'queued';
  await form.getByRole('button',{name:'Отправить заявку'}).click();
  await expect(form.locator('form').getByRole('status')).toContainText('Заявка принята. Письмо отправляется');
  await expect(form.locator('form').getByRole('status')).toContainText('Заявка отправлена');
  await fill();
  delivery = 'sent';
  await form.getByRole('button',{name:'Отправить заявку'}).click();
  await expect(form.locator('form').getByRole('status')).toContainText('Заявка отправлена');
  await expect(form.getByLabel('Ваш email')).toHaveValue('');
});

test('код печатается, карточка поднимается и открывает проект', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const editor = page.getByRole('img',{name:'Пример кода Frontend'});
  await expect(editor.locator('.typing-cursor')).toHaveCount(1);
  await expect(editor.locator('.typing-cursor')).toHaveCount(0, {timeout:8000});
  const card = page.locator('#works article').first();
  await card.hover();
  await expect(card).toHaveCSS('translate','0px -10px');
  await expect(card.locator('.project-preview-action')).toHaveCSS('opacity','1');
  await card.getByRole('heading',{name:'Well Event'}).click();
  await expect(page.getByRole('dialog',{name:'Well Event'})).toBeVisible();
});

test('Telegram, email и телефон форматируются по мере ввода', async ({page}) => {
  await page.goto('/#contact');
  const form = page.locator('#contact');
  await form.getByLabel('Ник в Telegram').fill('@тестtest_user!');
  await expect(form.locator('.telegram-input > span')).toHaveText('@');
  await expect(form.getByLabel('Ник в Telegram')).toHaveValue('test_user');
  await form.getByLabel('Ваш email').fill('клиентtest+tag@example.com');
  await expect(form.getByLabel('Ваш email')).toHaveValue('test+tag@example.com');
  const phone = form.getByLabel('Телефон',{exact:true});
  await phone.fill('+375291234567');
  await expect(phone).toHaveValue('+375 29 123 45 67');
  await phone.fill('+79161234567');
  await expect(phone).toHaveValue('+7 916 123 45 67');
  await phone.fill('+442079460018');
  await expect(phone).toHaveValue('+44 20 7946 0018');
});

test('анимации появляются при прокрутке и учитывают системную настройку', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCSS('animation-name','enter-section');
  const heading = page.locator('#about .about-grid');
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toHaveClass(/is-revealed/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(heading).toHaveCSS('animation-name','none');
  await expect(heading).toHaveCSS('opacity','1');
});

test('мобильное меню, FAQ и страница 404', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'Открыть меню'}).press('Enter');
  await page.getByRole('navigation',{name:'Основная навигация'}).getByRole('link',{name:'FAQ'}).press('Enter');
  await expect(page.getByRole('button',{name:'Открыть меню'})).toHaveAttribute('aria-expanded','false');
  await page.getByRole('button',{name:'Сколько стоит разработка сайта?'}).press('Enter');
  await expect(page.getByText(/Стоимость простого лендинга/)).toBeVisible();
  await page.goto('/#project/unknown');
  await expect(page.getByRole('heading',{name:'Страница не найдена.'})).toBeVisible();
  await page.getByRole('link',{name:'На главную'}).click();
  await expect(page.getByRole('heading',{level:1})).toContainText('Разрабатываю сайты.');
});

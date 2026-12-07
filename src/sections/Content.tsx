import { useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, MessagesSquare, Plus } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { faq, processSteps, services, stack } from '../data/content';
import { prices, type ServiceId } from '../config/prices';

export function Services({onOrder}: {onOrder: (id: ServiceId) => void}) {
  const reduced = useReducedMotion();
  return <section className="section surface" id="services"><div className="container">
    <div className="section-heading"><span className="eyebrow">Услуги</span><h2>Чем я могу помочь<br/>вашему бизнесу<span>.</span></h2><p>От исправления одной ошибки до разработки полноценного цифрового продукта.</p></div>
    <div className="services-grid">{services.map(({id, icon: Icon, title, description, items}) => <m.article className="service-card" key={id} initial={reduced ? false : {y:7}} whileInView={{ y:0 }} viewport={{ once:true, amount:0.15 }} transition={{duration:0.25}}>
      <span className="service-icon"><Icon size={22}/></span><h3>{title}</h3><p>{description}</p>
      <details className="service-details"><summary>Что входит <ChevronDown size={16}/></summary><ul>{items.map(item => <li key={item}>{item}</li>)}</ul></details>
      <div className="service-end"><strong>от {prices[id].amount} <small>BYN{prices[id].group === 'hourly' ? '/ч' : ''}</small></strong><button className="btn btn-secondary" onClick={() => onOrder(id)} type="button" aria-label={`Заказать: ${title}`}>Заказать <ArrowUpRight size={15}/></button></div>
    </m.article>)}</div>
  </div></section>;
}

export function Process() {
  return <section className="section" id="process"><div className="container"><div className="section-heading"><span className="eyebrow">От задачи до запуска</span><h2>Как мы будем работать<span>.</span></h2></div>
    <ol className="process-grid">{processSteps.map(([title,text],i) => <li key={title}><span className="step-number">{String(i+1).padStart(2,'0')}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
    <ul className="process-checks">{['Без посредников', 'Прозрачные условия', 'Внимание к деталям', 'Проверка качества', 'Дальнейшее сопровождение'].map(text => <li key={text}><Check size={17}/>{text}</li>)}</ul>
  </div></section>;
}

export function About() {
  return <section className="section surface" id="about"><div className="container"><div className="about-grid">
    <div className="about-mark" aria-hidden><span>AB<span>.</span></span><small>ARSENIY BYKOV / DEV</small></div>
    <div className="about-copy"><span className="eyebrow">Обо мне</span><h2>Привет, я Арсений<span>.</span></h2><p className="lead">Более 3 лет опыта в разработке и тестировании.</p><p>Я разработчик из Минска. Создаю сайты, веб-приложения и Telegram-ботов, автоматизирую рабочие процессы. Работал с коммерческими сайтами, интернет-магазинами, REST API и базами данных.</p><p>Занимаюсь тестированием ПО и проверяю, чтобы ключевые сценарии стабильно работали на разных устройствах. Получил среднее специальное образование по программному обеспечению и продолжаю учиться на направлении Software Engineering в Полоцком государственном университете.</p></div>
  </div><div className="stack-grid" aria-label="Технологический стек">{stack.map(([name, tags]) => <div key={name}><h3>{name}</h3><div className="tags">{tags.map(tag => <span key={tag}>{tag}</span>)}</div></div>)}</div></div></section>;
}

export function Faq() {
  const [active, setActive] = useState<number | null>(null);
  return <section className="section faq-section" id="faq"><div className="container faq-grid">
    <div className="section-heading faq-intro">
      <span className="eyebrow">FAQ</span><h2>Частые<br/>вопросы<span>.</span></h2><p>Об условиях, сроках и порядке работы.</p>
      <div className="faq-contact">
        <span className="faq-contact-icon" aria-hidden="true"><MessagesSquare size={22}/></span>
        <div><h3>Остались вопросы?</h3><a href="#contact" className="text-link">Написать мне <ArrowUpRight size={16}/></a></div>
      </div>
    </div>
    <div className="accordion">{faq.map(([question, answer], index) => {
      const opened = active === index;
      return <div className={opened ? 'faq-item is-open' : 'faq-item'} key={question}>
        <h3><button type="button" id={`faq-question-${index}`} aria-expanded={opened}
          aria-controls={`faq-${index}`} onClick={() => setActive(opened ? null : index)}>
          <span>{question}</span><span className="faq-toggle" aria-hidden="true"><Plus size={18}/></span>
        </button></h3>
        <div className="faq-answer" id={`faq-${index}`} aria-hidden={!opened}>
          <div><p>{answer}</p></div>
        </div>
      </div>;
    })}</div>
  </div></section>;
}

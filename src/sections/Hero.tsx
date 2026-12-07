import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUpRight, Braces, Code2, Database, GitBranch, Layers, MapPin, Menu, RotateCcw, Server, Terminal, X } from 'lucide-react';
import { useInView } from 'motion/react';
import { navigation } from '../config/site';
import { TypingCode } from '../components/TypingCode';

export function Brand() {
  return <a className="brand" href="#home" aria-label="AB / DEV, главная"><span className="brand-mark"><Code2 size={20} /></span><span>AB <i>/</i> DEV</span></a>;
}

export function Header() {
  const [active, setActive] = useState('home');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function update() {
      const section = [...navigation].reverse().find(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 140);
      setActive(section?.[0] ?? 'home');
    }
    function close(event: KeyboardEvent) { if (event.key === 'Escape') setOpen(false); }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('keydown', close);
    update();
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('keydown', close); };
  }, []);
  return <header className="header"><div className="container header-inner"><Brand />
    <button className="icon-btn menu-toggle" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    <nav id="main-nav" className={open ? 'nav nav-open' : 'nav'} aria-label="Основная навигация">{navigation.map(([id, label]) =>
      <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined} onClick={() => setOpen(false)}>{label}</a>)}
      <a className="btn btn-primary mobile-cta" href="#contact" onClick={() => setOpen(false)}>Обсудить проект</a>
    </nav>
    <a className="btn btn-primary header-cta" href="#contact">Обсудить проект <ArrowUpRight size={17} /></a>
  </div></header>;
}

const views = [
  { id: 'frontend', title: 'Frontend', Icon: Layers, file: 'interface.tsx', color: 'var(--lime)',
    code: ['import { Interface } from "./components";', '', 'export const site = {', '  layout: "responsive",', '  forms: "validated",', '  accessibility: "keyboard-ready",', '};'], note: 'Адаптивные страницы, удобные интерфейсы и формы.' },
  { id: 'backend', title: 'Backend', Icon: Server, file: 'application.cs', color: '#91baff',
    code: ['var app = builder.Build();', '', 'app.MapPost("/api/contact",', '  (ContactRequest request) =>', '    inbox.Receive(request));', '', 'app.Run();'], note: 'Серверная логика, API и интеграции.' },
  { id: 'data', title: 'Database', Icon: Database, file: 'storage.sql', color: '#c4afff',
    code: ['CREATE TABLE projects (', '  id BIGINT PRIMARY KEY,', '  title TEXT NOT NULL,', '  status TEXT NOT NULL', ');', '', 'SELECT * FROM projects;'], note: 'Модели данных, хранение и запросы.' },
] as const;

export function Hero() {
  const [tab, setTab] = useState(0);
  const [replay, setReplay] = useState(0);
  const editor = useRef<HTMLDivElement>(null);
  const editorVisible = useInView(editor, { once:true, amount:0.23 });
  const view = views[tab];
  return <section className="hero" id="home"><div className="container hero-grid">
    <div className="hero-copy">
      <div className="availability"><span /> Открыт к новым проектам</div>
      <h1>Разрабатываю сайты.<br/><em>Автоматизирую бизнес.</em></h1>
      <p className="hero-intro">Меня зовут Арсений Быков. Я разработчик из Минска. Создаю сайты, интернет-магазины, Telegram-ботов и индивидуальные IT-решения. Помогаю автоматизировать процессы и дорабатывать существующие проекты.</p>
      <div className="actions"><a className="btn btn-primary" href="#contact">Обсудить проект <ArrowUpRight size={18}/></a><a className="btn btn-secondary" href="#works">Смотреть работы <ArrowDown size={17}/></a></div>
    </div>
    <div className="editor-wrap"><div className="editor" ref={editor}>
      <div className="editor-top"><div className="window-dots" aria-hidden><i/><i/><i/></div><span>ab-dev / workspace</span><Terminal size={15}/></div>
      <div className="editor-tabs" aria-label="Технологические слои" style={{ '--selected-column': tab } as CSSProperties}>{views.map(({id, title, Icon}, i) => <button key={id} type="button" className={i === tab ? 'selected' : ''} aria-pressed={i === tab} onClick={() => setTab(i)}><Icon size={15}/>{title}</button>)}</div>
      <div className="editor-file" key={view.file}><Braces size={16} color={view.color}/>{view.file}
        <button type="button" className="editor-replay" title="Повторить печать кода" aria-label="Повторить печать кода" onClick={() => setReplay(replay+1)}><RotateCcw size={15}/></button>
      </div>
      <TypingCode key={`${view.id}:${replay}`} lines={view.code} label={view.title} play={editorVisible}/>
      <div className="editor-status"><span><GitBranch size={13}/> main</span><span><i/> {view.title}</span></div>
    </div><p className="editor-note" aria-live="polite">{view.note}</p></div>
    <ul className="benefits"><li><span /> Индивидуальный подход</li><li><span /> Прозрачная стоимость</li><li><span /> Напрямую с разработчиком</li><li><MapPin size={16}/> Минск · Удалённо</li></ul>
  </div></section>;
}

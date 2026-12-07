import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowUp, ArrowUpRight, GitFork, Send } from 'lucide-react';
import { Brand, Header, Hero } from '../sections/Hero';
import { fromHash, Projects } from '../sections/Projects';
import { About, Faq, Process, Services } from '../sections/Content';
import { CalculatorSection, type ContactPrefill } from '../sections/Calculator';
import { identity, navigation } from '../config/site';
import { projects } from '../data/projects';
import { NotFound } from './NotFound';
import { useScrollReveal } from '../hooks/useScrollReveal';

const Contact = lazy(() => import('../sections/Contact').then(module => ({ default: module.Contact })));

function Footer() {
  return <footer className="footer"><div className="container footer-grid"><div><Brand/><p>Арсений Быков — независимый разработчик. Веб-разработка, автоматизация и индивидуальные IT-решения.</p></div>
    <div><h2>Навигация</h2>{navigation.map(([id,label]) => <a key={id} href={`#${id}`}>{label}</a>)}</div>
    <div><h2>Проекты</h2>{projects.map(project => <a key={project.id} href={`#project/${project.id}`}>{project.name}</a>)}</div>
    <div><h2>Связаться</h2><a href="#contact">Форма заявки</a><a href="#services">Все услуги</a><a href={identity.github} target="_blank" rel="noreferrer"><GitFork size={16}/>GitHub</a>{identity.telegram && <a href={`https://t.me/${identity.telegram}`} target="_blank" rel="noreferrer"><Send size={16}/>Telegram</a>}</div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} AB / DEV</span><span>{identity.location}</span></div>
  </div></footer>;
}

function isInvalidRoute() {
  const index = import.meta.env.BASE_URL;
  return ![index, index + 'index.html'].includes(location.pathname) || (location.hash.startsWith('#project/') && !fromHash());
}

export function Home() {
  const [prefill, setPrefill] = useState<ContactPrefill | null>(null);
  const [top, setTop] = useState(false);
  const [invalid, setInvalid] = useState(isInvalidRoute);
  useScrollReveal(!invalid);
  useEffect(() => {
    const updateScroll = () => setTop(window.scrollY > 560);
    function updateHash() { setInvalid(isInvalidRoute()); }
    window.addEventListener('scroll', updateScroll, {passive:true});
    window.addEventListener('hashchange', updateHash);
    updateScroll();
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor) anchor.scrollIntoView({behavior:'instant'});
    return () => {window.removeEventListener('scroll', updateScroll); window.removeEventListener('hashchange', updateHash);};
  }, []);
  function discuss(value: ContactPrefill) {
    setPrefill(value);
    location.hash = 'contact';
    document.getElementById('contact')?.scrollIntoView();
  }
  if (invalid) return <NotFound/>;
  return <><a href="#main" className="skip-link">К содержимому</a><Header/><main id="main"><Hero/><Projects/><Services onOrder={service => discuss({service})}/><CalculatorSection onDiscuss={discuss}/><Process/><About/><Faq/><Suspense fallback={<section id="contact" className="section contact-section"/>}><Contact prefill={prefill}/></Suspense>
    <section className="section final-section"><div className="container final-cta"><h2>Есть задача?<br/>Давайте найдём решение<span>.</span></h2><a className="btn btn-primary" href="#contact">Обсудить проект <ArrowUpRight size={18}/></a></div></section>
  </main><Footer/><div className="floating">{identity.telegram && <a className="icon-btn" href={`https://t.me/${identity.telegram}`} target="_blank" rel="noreferrer" aria-label="Связаться в Telegram"><Send size={21}/></a>}{top && <a className="icon-btn" href="#home" aria-label="Наверх"><ArrowUp size={21}/></a>}</div></>;
}

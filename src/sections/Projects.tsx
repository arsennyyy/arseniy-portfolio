import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Copy, ExternalLink, GitFork, Maximize, Share2, X } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { filters, projects } from '../data/projects';

const media = (file: string) => `${import.meta.env.BASE_URL}media/${file}`;
const projectHash = (id: string) => `#project/${id}`;
export const fromHash = () => projects.find(project => location.hash === projectHash(project.id));

export async function clipboard(value: string) { await navigator.clipboard.writeText(value); }

export function Projects() {
  const reducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<(typeof filters)[number]>('Все');
  const [project, setProject] = useState(fromHash);
  const [slide, setSlide] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function update() { setProject(fromHash()); setSlide(0); setFullscreen(false); setNotice(''); }
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    const node = dialog.current;
    if (!node || !project) return;
    if (!node.open) node.showModal();
    document.body.classList.add('modal-open');
    return () => { node.close(); document.body.classList.remove('modal-open'); };
  }, [project]);

  const filtered = projects.filter(item => filter === 'Все' || item.category.includes(filter));
  const dismiss = () => { location.hash = 'works'; };
  const move = (offset: number) => {
    if (project) setSlide(index => (index + offset + project.images.length) % project.images.length);
  };
  async function share(native: boolean) {
    try {
      if (native && navigator.share) await navigator.share({ title: project?.name, url: location.href });
      else { await clipboard(location.href); setNotice('Ссылка скопирована'); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNotice('Не удалось скопировать ссылку');
    }
  }
  return <section className="section" id="works"><div className="container">
    <div className="section-heading"><span className="eyebrow">Портфолио</span><h2>Избранные проекты<span>.</span></h2><p>Реальные проекты, над которыми я работал: от коммерческих сайтов до индивидуальных приложений и автоматизации.</p></div>
    <div className="filters" aria-label="Фильтры портфолио">{filters.map(item => <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>
    <div key={filter} className={filter === 'Все' ? 'project-grid project-grid-complete' : 'project-grid'}>{filtered.map((item, index) => <m.article key={item.id} className={`project-card theme-${item.id}`}
      initial={reducedMotion ? false : { opacity: 0.35, y: 29, scale: 0.985 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.09 }} transition={reducedMotion ? { duration: 0 } : { duration: 0.73, delay: index % 2 * 0.11, ease: [0.18, 0.68, 0.22, 1] }}
      onClick={event => {
        if (!(event.target instanceof Element) || event.target.closest('a,button') || window.getSelection()?.toString()) return;
        location.hash = projectHash(item.id);
      }}>
      <a className="project-visual" href={projectHash(item.id)} aria-label={`${item.name}: подробнее`}>
        <div className="image-frame"><img src={media(item.images[0][0])} alt={item.images[0][1]} loading={index > 1 ? 'lazy' : 'eager'} decoding="async"/></div>
        {item.mobile && <div className="phone-frame"><img src={media(item.mobile)} alt="" loading="lazy" decoding="async" /></div>}
        <span className="project-preview-action" aria-hidden="true">Смотреть проект <ArrowUpRight size={17}/></span>
      </a>
      <div className="project-content"><div className="project-meta"><span>{item.type}</span><span className="project-status"><i/>{item.status}</span></div>
        <h3>{item.name}</h3><p>{item.description}</p><div className="tags">{item.tags.slice(0,5).map(tag => <span key={tag}>{tag}</span>)}</div>
        <div className="project-actions"><a className="btn btn-secondary" href={projectHash(item.id)}>Подробнее</a>{item.links.filter(([label]) => label !== 'Макет Figma').map(([label,url]) => <a className="text-link" key={label} href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={15}/></a>)}</div>
      </div>
    </m.article>)}</div>
    {project && <dialog ref={dialog} className={`project-dialog ${fullscreen ? 'fullscreen' : ''}`} aria-labelledby="project-title" onCancel={event => {event.preventDefault(); if (fullscreen) setFullscreen(false); else dismiss();}} onClick={event => { if (event.target === event.currentTarget && !fullscreen) dismiss(); }} onKeyDown={event => { if (event.key === 'ArrowLeft') move(-1); if (event.key === 'ArrowRight') move(1); }}>
      <div className="dialog-inner"><header className="dialog-header"><div><span className="eyebrow">{project.type}</span><h2 id="project-title">{project.name}</h2></div><button className="icon-btn" type="button" onClick={fullscreen ? () => setFullscreen(false) : dismiss} aria-label={fullscreen ? 'Закрыть полноэкранный просмотр' : 'Закрыть проект'}><X/></button></header>
      <div className="gallery"><img key={project.images[slide][0]} src={media(project.images[slide][0])} alt={project.images[slide][1]} />
        <div className="gallery-bar">{project.images.length > 1 && <button className="icon-btn" aria-label="Предыдущий скриншот" onClick={() => move(-1)}><ChevronLeft/></button>}
          <span aria-live="polite">{project.images[slide][1]} <small>{slide+1} / {project.images.length}</small></span>
          {project.images.length > 1 && <button className="icon-btn" aria-label="Следующий скриншот" onClick={() => move(1)}><ChevronRight/></button>}
          <button type="button" className="icon-btn" aria-label={fullscreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный просмотр'} onClick={() => setFullscreen(!fullscreen)}><Maximize size={19}/></button>
        </div></div>
      {!fullscreen && <div className="dialog-copy"><p className="project-status"><i/>{project.status}</p><p><strong>Моя роль</strong> · {project.role}</p><p>{project.details}</p><h3>Что реализовано</h3><ul>{project.features.map(feature => <li key={feature}>{feature}</li>)}</ul>{project.id === 'blr-news' && <ol className="news-flow" aria-label="Схема обработки новостей"><li>Google News RSS</li><li>Отбор и удаление дублей</li><li>Одобрение в очереди</li><li>Публикация в Telegram</li></ol>}<div className="tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
      <div className="actions">{project.links.map(([label, url]) => <a className="btn btn-secondary" href={url} key={label} target="_blank" rel="noreferrer">{label} {label === 'GitHub' ? <GitFork size={16}/> : <ExternalLink size={16}/>}</a>)}<button className="btn btn-secondary" type="button" onClick={() => void share(false)}><Copy size={16}/>Скопировать ссылку</button><button className="btn btn-secondary" type="button" onClick={() => void share(true)}><Share2 size={16}/>Поделиться</button></div><p role="status">{notice}</p></div>}
      </div>
    </dialog>}
  </div></section>;
}

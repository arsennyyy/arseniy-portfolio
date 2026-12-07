import { ArrowUpRight } from 'lucide-react';

export function NotFound() {
  return <main className="not-found container"><span className="eyebrow">Ошибка 404</span><h1>Страница не найдена<span>.</span></h1><p>Проверьте ссылку или вернитесь на главную.</p><a className="btn btn-primary" href={`${import.meta.env.BASE_URL}#home`}>На главную <ArrowUpRight size={18}/></a></main>;
}

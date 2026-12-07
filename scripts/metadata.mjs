import { readFile, writeFile } from 'node:fs/promises';

const siteUrl = process.env.PORTFOLIO_PUBLIC_URL ? new URL(process.env.PORTFOLIO_PUBLIC_URL) : null;
const address = (relative) => siteUrl ? new URL(relative, siteUrl).href : '';
const personId = siteUrl ? `${siteUrl.href}#person` : '#person';
const structured = { '@context':'https://schema.org', '@graph': [
  { '@type':'Person', '@id':personId, name:'Арсений Быков', jobTitle:'Независимый разработчик',
    homeLocation: { '@type':'City', name:'Минск', containedInPlace:{ '@type':'Country', name:'Беларусь' } },
    ...(siteUrl ? {url:siteUrl.href} : {}), sameAs:['https://github.com/arsennyyy'] },
  ...['Разработка сайтов и интернет-магазинов', 'Разработка Telegram-ботов', 'Автоматизация бизнес-процессов', 'Backend и API', 'Тестирование программного обеспечения'].map(name => ({
    '@type':'Service', name, provider:{'@id':personId},
  })),
] };
const html = await readFile('dist/index.html','utf8');
const canonical = siteUrl ? `<link rel="canonical" href="${siteUrl.href}" /><meta property="og:url" content="${siteUrl.href}" />` : '';
const metadata = `${canonical}<script type="application/ld+json">${JSON.stringify(structured).replace(/</g,'\\u003c')}</script>`;
const page = (siteUrl ? html.replace(/(<meta property="og:image" content=")[^"]+/, `$1${address('media/og.png')}`) : html).replace('</head>', `  ${metadata}\n</head>`);
await writeFile('dist/index.html', page);
await writeFile('dist/404.html', html.replace(/<title>[^<]+/, '<title>Страница не найдена | AB / DEV').replace('</head>', '<meta name="robots" content="noindex" />\n</head>'));
await writeFile('dist/robots.txt', `User-agent: *\n${siteUrl ? `Allow: /\nSitemap: ${address('sitemap.xml')}` : 'Disallow: /'}\n`);
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${siteUrl ? `<url><loc>${siteUrl.href.replace(/&/g,'&amp;')}</loc></url>` : ''}</urlset>\n`);

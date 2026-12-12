import vm from 'node:vm';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { loadPrints } from './prints-data.mjs';

const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function prerender({root, publicDir}) {
  const template = readFileSync(resolve(publicDir,'index.html'), 'utf8');
  const telegramFeed = JSON.parse(readFileSync(resolve(publicDir, 'site/telegram.json'), 'utf8'));
  const shorts = JSON.parse(readFileSync(resolve(publicDir, 'site/shorts.json'), 'utf8')).items.slice(0, 5);
  const telegramPosts = telegramFeed.items.slice(0, 2);
  const telegramScript = '  window.__LR_TELEGRAM_POSTS__ = ' + JSON.stringify(telegramPosts).replaceAll('<', '\\u003c') + ';\n';
  const modules = Array.from({length:11}, (_, n) => JSON.parse(readFileSync(resolve(root, 'dist/course', `${n}.json`), 'utf8')));
  const prints = loadPrints(root);
  // Optional 4th item: social card {image, imageAlt, ogTitle, ogDescription}.
  const printSocial = (print) => ({image: print.seo.image, imageAlt: print.seo.og_image_alt, ogTitle: print.seo.og_title, ogDescription: print.seo.og_description});
  const routes = [
    ['/', 'ЛЕВО РУЛЯ · Магия хаоса и ПЛР', 'Антидогматический оккультизм: магия хаоса и путь левой руки. Открытый курс «Сервиторы»: 11 модулей без регистрации и оплаты.'],
    ['/servitors/', 'Сервиторы — бесплатный курс · Лево Руля', 'Авторский курс о сервиторах: история, проектирование, критическая проверка и завершение. 11 модулей, бесплатные PDF и шаблоны.'],
    ['/guides/', 'Гайды · Лево Руля', 'Открытые статьи, протоколы и разборы магической практики. Базовые техники защиты и рабочая тетрадь «Паспорт сервитора».'],
    ['/guides/defense-basics/', 'Базовые техники защиты · Лево Руля', 'Бесплатный гайд: две парадигмы защиты, работа с вниманием, сигилы, заземление и проверка ощущения угрозы.'],
    ['/guides/magic-probability/', 'Формула магии · Лево Руля', 'Пять показателей, две формулы и калькулятор вероятности результата по модели Питера Кэрролла.'],
    ['/guides/soul-surgery/', 'Хирурги души · Лево Руля', 'Интерактивный гайд по Soul Surgery. 24 листа от приёмного покоя до выписки, карты Хирургов, схемы банишинга, шкатулка и две версии Мессы. 18+.', {
      image: {src: '/media/soul-surgery/social-cd0cdbf1.webp', width: 1200, height: 675},
      imageAlt: 'Хирурги души. Разорванный портрет с пятью цветными слоями.',
    }],
    ['/who/', 'Об авторе · Лево Руля', 'Антон, автор «Лево Руля»: подход к источникам, авторским моделям, практике и исправлению материалов.'],
    [prints.section.href, prints.section.seo.title, prints.section.seo.description, prints.prints[0] && {...printSocial(prints.prints[0]), ogTitle: prints.section.seo.title, ogDescription: prints.section.seo.description}],
    ...prints.prints.map((print) => [print.href, print.seo.title, print.seo.description, printSocial(print)]),
    ...modules.map((mod,n) => [`/servitors/${n}/`, `Сервиторы: ${mod.title} · Модуль ${mod.n} · Лево Руля`, (mod.sub || mod.sections.map(s => s.title).join('. ')).replace(/[*`]/g,'').slice(0,230)]),
  ];
  for (const [path,title,description,social] of routes) {
    const location = {pathname:path,hash:'',origin:'https://levorules.com',href:'https://levorules.com'+path};
    const context = {React:{...React,useLayoutEffect:React.useEffect},location,console,URL,URLSearchParams,TextEncoder,TextDecoder,__LR_PRERENDER__:true};
    context.window=context;
    if (path === '/') context.__LR_HOME_SHORTS__ = shorts;
    context.__LR_TELEGRAM_POSTS__ = telegramPosts;
    context.localStorage={getItem:()=>null};
    vm.createContext(context);
    vm.runInContext(readFileSync(resolve(root,'dist/servitors.js'),'utf8'),context);
    context.SERVITORS_MODULES=modules;
    if (path === '/guides/soul-surgery/') vm.runInContext(readFileSync(resolve(root,'dist/soul-surgery.js'),'utf8'),context);
    vm.runInContext(readFileSync(resolve(root,'dist/app.js'),'utf8'),context);
    let body=renderToString(React.createElement(context.App));
    // Fallback markup supports navigation without JavaScript too.
    body=body.replace(/href="#home"/g,'href="/"').replace(/href="#servitors"/g,'href="/servitors/"');
    let html=template.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
    if (path === '/guides/soul-surgery/') {
      html=html.replace(/<script src="\/dist\/app\.js([^"]*)" defer><\/script>/, '<script src="/dist/soul-surgery.js$1" defer></script>\n$&');
    }
    const metadata=Object.fromEntries(routes.map(([url,title,description])=>[url,{title,description}]));
    if (path === '/') {
      const feed = JSON.stringify(shorts).replaceAll('<', '\\u003c');
      html = html.replace('  window.__TWEAKS__ =', () => '  window.__LR_HOME_SHORTS__ = ' + feed + ';\n  window.__TWEAKS__ =');
    }
    html=html.replace('  window.__TWEAKS__ =', () => telegramScript + `  window.__LR_PAGE_META__ = ${JSON.stringify(metadata).replaceAll('<','\\u003c')};\n  window.__TWEAKS__ =`);
    html=html.replace(/<title>[^<]*<\/title>/,`<title>${escape(title)}</title>`);
    const ogTitle=social?.ogTitle||title, ogDescription=social?.ogDescription||description;
    const tags=[['name','description',description],['property','og:title',ogTitle],['property','og:description',ogDescription],['property','og:url',location.href],['name','twitter:title',ogTitle],['name','twitter:description',ogDescription]];
    if(social?.image) {
      const image='https://levorules.com'+social.image.src;
      tags.push(['property','og:image',image],['property','og:image:width',social.image.width],['property','og:image:height',social.image.height],['property','og:image:alt',social.imageAlt],['name','twitter:image',image],['name','twitter:image:alt',social.imageAlt]);
    }
    for(const [attribute,name,value] of tags) {
      html=html.replace(new RegExp(`<meta ${attribute}="${name}" content="[^"]*">`),`<meta ${attribute}="${name}" content="${escape(value)}">`);
    }
    html=html.replace(/<link rel="canonical" href="[^"]*">/,`<link rel="canonical" href="${location.href}">`);
    const directory=resolve(publicDir,'.'+path);
    mkdirSync(directory,{recursive:true});
    writeFileSync(resolve(directory,'index.html'),html);
  }
  const urls=[...routes.map(r=>r[0]),'/passport-servitora/','/uploads/servitors.pdf'];
  writeFileSync(resolve(publicDir,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(path=>`  <url><loc>https://levorules.com${path}</loc></url>`).join('\n')+'\n</urlset>\n');
  console.log(`Prerendered ${routes.length} routes with readable HTML and canonical metadata`);
}

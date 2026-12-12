// Home page. Internal anchors go through App's existing route and focus handling.
function HomeIcon({ name, size = 17, jump = false }) {
  const paths = { out: 'M4 20 20 4M5 4h15v15', down: 'M12 2V21M4 13l8 8 8-8', arr: 'M2 12H21M13 4l8 8-8 8' };
  return <svg className={jump ? 'lrh-jump' : 'lrh-icon'} width={size} height={size}
              viewBox={name === 'star' ? '0 0 32 32' : '0 0 24 24'} aria-hidden="true">
    {name === 'star' ? Array.from({length: 8}, (_, i) =>
      <path key={i} transform={`rotate(${i * 45} 16 16)`} fill="currentColor" d="M15 16V6h-3l4-6 4 6h-3v10z" />
    ) : <path d={paths[name]} stroke="currentColor" fill="none" strokeWidth={name === 'down' ? 1.5 : 2} />}
  </svg>;
}

function HomeHeader() {
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef(null);
  const nav = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const close = e => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus({preventScroll:true});
      } else if (e.type !== 'keydown' && !nav.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('click', close);
    document.addEventListener('focusin', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('click', close);
      document.removeEventListener('focusin', close);
    };
  }, [open]);

  return <header className="lr-home">
    <div className="lrh-wrap lrh-header">
      <a className="lrh-brand" href="/"><img src="/brand/assets/logo-mono-blood.svg" alt="" />ЛЕВО РУЛЯ</a>
      <nav className="lrh-nav" aria-label="Разделы сайта" ref={nav}>
        <a className="lrh-tg" href="https://telegram.me/levorules" target="_blank" rel="noopener">Telegram <HomeIcon name="out" /></a>
        <button id="lrh-menu" ref={trigger} aria-expanded={open} aria-controls="lrh-sections"
                aria-label={open ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setOpen(!open)}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d={open ? 'M4 4L20 20' : 'M1 8H23'} /><path d={open ? 'M4 20L20 4' : 'M1 16H23'} />
          </svg>
        </button>
        <div className={'lrh-navlinks' + (open ? ' lrh-open' : '')} id="lrh-sections" onClick={()=>setOpen(false)}>
          <a href="/servitors/">Сервиторы</a><a href="/guides/">Гайды</a>
          <a href="/prints/">Принты</a><a href="/who/">Кто я</a>
        </div>
      </nav>
    </div>
  </header>;
}

// One pass per visit. Pointer movement accelerates the strokes without blocking the page.
function playPalmTattoo(star) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const strokes = [...star.querySelectorAll('[data-at]')].map(node => ({
    node, at:Number(node.dataset.at), span:Number(node.dataset.span), kind:node.dataset.pen, progress:-1
  }));
  const duration = Math.max(...strokes.map(s => s.at + s.span));
  let elapsed=0, frame=0, lastTime=0, x=null, y=null, travel=0;
  function paint(time) {
    for (const s of strokes) {
      const t = Math.max(0, Math.min(1, (time - s.at) / s.span));
      if (s.progress === t) continue;
      s.progress=t;
      const path=s.node;
      if (t===0) {path.style.visibility='hidden';continue;}
      path.style.visibility='visible';
      if (s.kind==='core') path.setAttribute('r', 6.6 * Math.sqrt(t));
      else if (s.kind==='tip') {
        const side=17*t;
        path.setAttribute('d', `M0 -99 L${side} ${-99+30*t} L0 ${-99+21*t} L${-side} ${-99+30*t}Z`);
      } else {
        path.style.strokeDasharray=t===1 ? 'none' : '1.01 1.01';
        path.style.strokeDashoffset=t===1 ? '0' : String(1.01-t);
      }
    }
  }
  function stop() {
    cancelAnimationFrame(frame);
    document.removeEventListener('pointermove',motion);
    document.removeEventListener('pointerdown',contact);
    document.removeEventListener('keydown',keys);
    window.removeEventListener('load',listen);
    media.removeEventListener('change',motionPreference);
  }
  function finish() {
    stop();
    paint(duration);
    star.dataset.phase='complete';
  }
  function tick(now) {
    const dt=Math.max(0, Math.min(now-lastTime,68));
    lastTime=now;
    const gain=Math.min(travel, dt*.65);
    elapsed+=dt+gain;
    travel=Math.max(0,travel-gain);
    if (elapsed>=duration) {finish();return;}
    paint(elapsed);
    frame=requestAnimationFrame(tick);
  }
  function begin() {
    if (frame || star.dataset.phase!=='waiting') return;
    if (media.matches) {finish();return;}
    star.dataset.phase='drawing';
    lastTime=performance.now();
    frame=requestAnimationFrame(tick);
  }
  function motion(e) {
    if (e.pointerType==='touch'||!e.isPrimary) return;
    const delta=x===null ? 0 : Math.hypot(e.clientX-x,e.clientY-y);
    x=e.clientX;y=e.clientY;
    travel=Math.min(105,travel+delta*.57);
    begin();
  }
  function contact(e) {if (e.pointerType==='touch'||e.pointerType==='pen') begin();}
  function keys(e) {if (e.key==='Tab') begin();}
  function motionPreference() {if (media.matches) finish();}
  function listen() {
    document.addEventListener('pointermove',motion,{passive:true});
    document.addEventListener('pointerdown',contact,{passive:true});
    document.addEventListener('keydown',keys);
  }
  if (media.matches) {finish();return;}
  paint(0);
  star.dataset.phase='waiting';
  media.addEventListener('change',motionPreference);
  if (document.readyState==='complete') listen();
  else window.addEventListener('load',listen,{once:true});
  return stop;
}

const PalmTattoo = React.memo(function PalmTattoo() {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => playPalmTattoo(ref.current), []);
  const rays = [
    [0,1,.58], [180,.98,-.8], [90,1.005,.32], [270,.982,-.37],
    [45,.92,.9], [225,.905,-.85], [135,.935,.32], [315,.912,-.54],
  ];
  return <figure className="lrh-poster">
    <div className="lrh-art">
      <img src="/media/home/palm-e7b1c51c035f.webp" alt="" width="1254" height="1254" style={{height:'100%'}} />
      <svg ref={ref} className="lrh-palm" id="chaos" viewBox="-115 -115 230 230" aria-hidden="true" focusable="false">
        <defs>
          <filter id="lrh-etched" x="-7%" y="-7%" width="114%" height="114%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="12" result="tooth"/>
            <feDisplacementMap in="SourceGraphic" in2="tooth" scale="1.85" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
        </defs>
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" filter="url(#lrh-etched)">
          <circle cx="0" cy="0" r="6.6" fill="currentColor" stroke="none" data-pen="core" data-at="0" data-span="85"/>
          {rays.map(([angle,scale,bend],i) => {
            const at=55 + i*197;
            return <g key={angle} transform={`rotate(${angle}) scale(${scale})`}>
              <path data-at={at} data-span="144" pathLength="1" d={`M0 1 Q${bend} -49 0 -95`} strokeWidth="6.1" />
              <path data-at={at+117} data-span="99" pathLength="1" d="M-17 -69 Q-7 -81 0 -96 Q7 -82 17 -69" strokeLinecap="butt" strokeLinejoin="miter" strokeWidth="5.6" />
              <path data-pen="tip" data-at={at+161} data-span="73" fill="currentColor" stroke="none" d="M0 -99 L17 -69 L0 -78 L-17 -69Z" />
            </g>;
          })}
          <path data-at="1660" data-span="545" pathLength="1" d="M-2 -34.5 C16 -36 34 -20 34.6 -1.5 S20 34.5 .5 35 Q-14 35 -24.4 24.6 C-47 1 -29 -35.1 1.5 -34.3" strokeWidth="3.15" />
        </g>
      </svg>
      <span className="lrh-corner" aria-hidden="true" />
      <span className="lrh-stamp" aria-hidden="true"><span><em>Рис. 01</em><br/>Звезда Хаоса</span></span>
    </div>
    <figcaption className="lrh-sr">Левая ладонь на фоне красного солнца. На коже проступает татуировка в форме восьмилучевой звезды Хаоса.</figcaption>
  </figure>;
});

function HomeLink({href, children, primary=false, onClick}) {
  const away = href.startsWith('https://');
  return <a className={primary ? 'lrh-btn' : 'lrh-text'} href={href} onClick={onClick}
            target={away ? '_blank' : undefined} rel={away ? 'noopener noreferrer' : undefined}>
    <span>{children}</span><HomeIcon name="out" size={primary ? 19 : 16} />
  </a>;
}

function HomeProbability() {
  const [chance, setChance] = React.useState(50);
  // Fixed M = 0.5. Reuse the full guide's calculation so both views agree.
  const {Pm,delta} = lrMagicCalculate({P:chance / 100, G:.5, L:1, A:0, R:0});
  const fmt = n => n.toLocaleString('ru-RU', {maximumFractionDigits:2});
  const estimated = fmt(100*Pm) + '%';
  return <div className="lrh-paper">
    <section id="formula" className="lrh-wrap lrh-feature">
      <div>
        <div className="lrh-meta"><span className="lrh-num">02</span> Калькулятор · Питер Кэрролл</div>
        <h2>Чудес нет.<br/><i>А шансы?</i></h2>
        <p>Допустим, сила ритуала одна и та же. Двигай ползунок и следи, как меняется прибавка при разных исходных шансах.</p>
        <div className="lrh-links">
          <HomeLink href="/guides/magic-probability/#magic-calculator">Полный расчёт</HomeLink>
          <HomeLink href="https://www.youtube.com/shorts/74G2c2_a5D4">Видео</HomeLink>
          <HomeLink href="/prints/magicheskaya-formula/">Принт</HomeLink>
        </div>
      </div>
      <div className="lrh-fmath">
        <div className="lrh-readout">
          <div><label className="lrh-meta" htmlFor="chance">Исходный шанс</label><span className="lrh-big">{chance}%</span></div>
          <HomeIcon name="arr" size={38} />
          <div><span className="lrh-meta" id="modeled">По модели</span>
            <output id="result" className="lrh-big" htmlFor="chance" aria-labelledby="modeled">{estimated}</output>
          </div>
        </div>
        <input type="range" min="5" max="95" step="5" value={chance} id="chance" aria-describedby="calcNote"
               aria-valuetext={chance+'%, по модели '+estimated} onChange={event => setChance(Number(event.target.value))} />
        <p className="lrh-note" id="calcNote">
          <strong>{delta*100 < .005 ? 'Прибавка меньше 0,005 п. п.' : 'Прибавка ' + fmt(delta*100) + ' п. п.'}</strong>{' '}
          Сила ритуала M = 0,5. Это условный пример. Формула не предсказывает исход события.
        </p>
      </div>
    </section>
  </div>;
}

function HomeCourse() {
  const sectionRef = usePassportImpression('home');
  const sample = PASSPORT_PRODUCT.landingUrl + '#probnik';
  const select = slot => window.lrAnalytics?.passportPromotion('select_promotion', slot);
  return <section className="lrh-wrap lrh-feature" id="course">
    <figure ref={sectionRef}>
      <a href={sample} onClick={() => select('home_cover')}>
        <img src="/passport-servitora/assets/cover-fedd2f05.webp" loading="lazy" alt="Бесплатный фрагмент «Паспорта сервитора»" />
      </a>
      <figcaption className="lrh-caption">Рабочая тетрадь · PDF · {PASSPORT_PRODUCT.pages} страниц · {PASSPORT_PRODUCT.price}</figcaption>
    </figure>
    <div>
      <div className="lrh-meta"><span className="lrh-num">03</span> Бесплатно · 11 модулей · 18+</div>
      <h2>Курс по<br/><span>сервиторам</span></h2>
      <p>Что может делать твой сервитор? Когда пора остановиться? Разберись с задачей, придумай правила и реши заранее, как будешь проверять результат.</p>
      <div className="lrh-links">
        <HomeLink primary href="/servitors/">Открыть курс</HomeLink>
        <HomeLink href="/servitors/#program">Программа курса</HomeLink>
      </div>
      <p className="lrh-lesson">Для тех, кто хочет пройти все шаги на бумаге, есть отдельная тетрадь «Паспорт сервитора».</p>
      <HomeLink href={sample} onClick={() => select('home')}>Первый шаг бесплатно</HomeLink>
    </div>
  </section>;
}

function HomeIntro() {
  return <div className="lr-home">
    <div className="lrh-wrap">
      <section className="lrh-hero" id="hero" aria-label="Лево руля">
        <div className="lrh-lead">
          <div id="copy">
            <div className="lrh-eyebrow"><HomeIcon name="star" size={23} /> Магия хаоса <span className="lrh-path">/</span> Путь левой руки</div>
            <h1 aria-label="Ждёшь знака?"><span>Ждёшь</span><br className="lrh-desk"/><span>знака<b>?</b></span></h1>
            <p className="lrh-intro"><strong>Антидогматический оккультизм.</strong><br/>Без пыли и ванили.</p>
            <div className="lrh-links">
              <HomeLink primary href="https://telegram.me/levorules">Читать канал</HomeLink>
              <HomeLink href="/servitors/">Бесплатный курс</HomeLink>
            </div>
          </div>
        </div>
        <PalmTattoo />
      </section>
      <nav className="lrh-index" aria-label="Выбор материала" id="territories">
        {[
          ['zine','Веб-зин · 18+','Хирурги души'],
          ['formula','Калькулятор','Формула магии'],
          ['course','Бесплатный курс','Сервиторы'],
        ].map(([id,label,title],i) =>
          <a key={id} href={'#'+id}>
            <span className="lrh-label"><span className="lrh-num">0{i+1}</span> {label}</span>
            <span className="lrh-big">{title}</span><HomeIcon name="down" jump size={29} />
          </a>)}
      </nav>
      <section id="zine" className="lrh-feature">
        <a href="/guides/soul-surgery/" className="lrh-preview">
          <img src="/media/telegram/143-19ccd2e171b881f7.webp" width="800" height="450" loading="lazy" alt="Хирурги души. Открыть веб-зин для взрослых" />
        </a>
        <div>
          <div className="lrh-meta"><span className="lrh-num">01</span> Веб-зин · 24 листа · 18+</div>
          <h2>Хирурги души</h2>
          <p>В приёмном покое спросят, куда ты дел злость, пока улыбался. В ординаторской уже ждут пять хирургов.</p>
          <div className="lrh-links">
            <HomeLink primary href="/guides/soul-surgery/">Открыть веб-зин</HomeLink>
            <HomeLink href="https://telegram.me/levorules/143">История в Telegram</HomeLink>
          </div>
        </div>
      </section>
    </div>
    <HomeProbability />
    <HomeCourse />
  </div>;
}

function HomeFooter() {
  return <footer className="lr-home">
    <div className="lrh-wrap lrh-end">
      <div className="lrh-under">
        <h2 className="lrh-big">А вот кто ты?</h2>
        <div className="lrh-links">
          <HomeLink href="/guides/">Я здесь почитать</HomeLink>
          <HomeLink href="https://t.me/+iQufDN8b0kZhY2Ni">Хочу обсудить</HomeLink>
          <HomeLink href="/prints/">Хочу футболку</HomeLink>
        </div>
      </div>
      <div className="lrh-credit">
        <span>ЛЕВО РУЛЯ © 2026</span>
        <a href="/#video">Видео</a>
        <a href="https://www.youtube.com/@levorules" target="_blank" rel="noopener">YouTube ↗</a>
        <a href="https://www.tiktok.com/@levorules" target="_blank" rel="noopener">TikTok ↗</a>
        <a href="https://www.instagram.com/levorules/" target="_blank" rel="noopener">Instagram ↗</a>
        <a href="https://fun.ru/designer/levorules" target="_blank" rel="noopener noreferrer">FUN.ru ↗</a>
        {DONATE_URL && <a href={DONATE_URL} data-donate="footer" target="_blank" rel="noopener">Поддержать проект ↗</a>}
        <a href="/">Наверх ↑</a>
      </div>
    </div>
  </footer>;
}

// Video Row — YouTube Shorts, auto-fetched from site/shorts.json
const SHORTS_FALLBACK = [
  { id: null, title: 'Почему 432 Гц — ложь', url: 'https://www.youtube.com/@levorules/shorts', thumb: null, views: '', acc: 'var(--magenta)' },
  { id: null, title: 'Сигилы за 6 шагов', url: 'https://www.youtube.com/@levorules/shorts', thumb: null, views: '', acc: 'var(--acid-green)' },
  { id: null, title: 'Откуп в магии', url: 'https://www.youtube.com/@levorules/shorts', thumb: null, views: '', acc: 'var(--purple)' },
  { id: null, title: '8 цветов магии', url: 'https://www.youtube.com/@levorules/shorts', thumb: null, views: '', acc: 'var(--amber)' },
  { id: null, title: 'Код Теслы 3·6·9', url: 'https://www.youtube.com/@levorules/shorts', thumb: null, views: '', acc: 'var(--cyber-cyan)' },
];

function VideoRow() {
  const [videos, setVideos] = React.useState(window.__LR_HOME_SHORTS__?.length ? window.__LR_HOME_SHORTS__ : SHORTS_FALLBACK);

  React.useEffect(() => {
    fetch('/site/shorts.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.items) && data.items.length) {
          setVideos(data.items);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section id="video" data-lr-reveal="section" style={{ borderBottom: '1px solid var(--border)' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '80px 32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <Eyebrow>последние видео</Eyebrow>
            <h2 style={{ marginTop: 12, fontSize: 'clamp(32px, 4vw, 56px)' }}>ШОРТСЫ</h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Btn variant="ghost" href="https://www.youtube.com/@levorules/shorts" style={{ padding: '10px 16px', fontSize: 13 }}>
              YouTube ↗
            </Btn>
          </div>
        </div>
        <div className="lr-shorts-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16 }}>
          {videos.map((v, i) => (
            <a key={v.id || i} href={v.url || '#'} target="_blank" rel="noopener"
               style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div className="lr-reactive-card" style={{
                '--lr-interaction-accent': v.acc,
                aspectRatio: '9/16', background: 'var(--ash)',
                border: '1px solid var(--border)', position: 'relative', overflow: 'hidden',
              }}>
                {v.thumb ? (
                  <img src={v.thumb} alt={v.title} loading="lazy"
                       style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <svg viewBox="0 0 100 100" style={{ position: 'absolute', top: '25%', left: '25%', width: '50%', opacity: 0.5 }} fill="none" stroke={v.acc} strokeWidth="0.8">
                    <circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="28"/>
                    <path d="M50 8 V92 M8 50 H92"/>
                  </svg>
                )}
                <div style={{
                  position: 'absolute', inset: 0,
                  background: v.thumb
                    ? 'linear-gradient(to top, rgba(10,10,10,0.92) 0%, rgba(10,10,10,0.4) 50%, rgba(10,10,10,0) 75%)'
                    : `radial-gradient(ellipse at 50% 40%, ${v.acc}22, transparent 60%)`,
                }} />
                <div style={{
                  position: 'absolute', top: 10, left: 10,
                  fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em',
                  color: 'var(--bone)', padding: '2px 6px', border: `1px solid ${v.acc}`,
                  background: 'rgba(10,10,10,0.6)', backdropFilter: 'blur(4px)',
                }}>YT</div>
                {v.views ? (
                  <div style={{
                    position: 'absolute', top: 10, right: 10,
                    fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--bone)',
                    background: 'rgba(10,10,10,0.6)', padding: '2px 6px',
                  }}>{v.views}</div>
                ) : null}
                <div style={{
                  position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14,
                  fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16,
                  textTransform: 'uppercase', letterSpacing: '-0.01em', lineHeight: 1.05,
                  textShadow: v.thumb ? '0 2px 8px rgba(0,0,0,0.9)' : 'none',
                  display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3,
                  overflow: 'hidden',
                }}>{v.title}</div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

// Telegram Posts Row — auto-fetched from site/telegram.json
function formatTelegramDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

function TelegramPostTitle({ post }) {
  if (!Array.isArray(post.titleParts) || !post.titleParts.length) {
    return post.title;
  }
  return post.titleParts.map((part, index) => (
    part.strike ? (
      <s key={index} style={{ textDecorationThickness: '0.08em' }}>{part.text}</s>
    ) : (
      <React.Fragment key={index}>{part.text}</React.Fragment>
    )
  ));
}

function TelegramPostCover({ photo }) {
  const [failedPhoto, setFailedPhoto] = React.useState(null);
  const usePhoto = photo && photo !== failedPhoto;
  return (
    <div style={{ aspectRatio: '16 / 9', background: 'var(--ash-2)', borderBottom: '1px solid var(--border)',
      display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
      <img src={usePhoto ? photo : '/brand/assets/logo-primary.svg'} alt="" loading="lazy"
           onError={usePhoto ? () => setFailedPhoto(photo) : undefined}
           style={{ width: '100%', height: '100%', minHeight: 0, objectFit: 'contain',
             boxSizing: 'border-box', padding: usePhoto ? 0 : '7%' }} />
    </div>
  );
}

function TelegramPosts() {
  const [posts, setPosts] = React.useState(window.__LR_TELEGRAM_POSTS__ || []);

  React.useEffect(() => {
    fetch('/site/telegram.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.items) && data.items.length) {
          setPosts(data.items.slice(0, 2));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section id="content" data-lr-reveal="section" style={{ borderBottom: '1px solid var(--border)' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '80px 32px' }}>
        <SectionTitle eyebrow="на канале" title="ПОСЛЕДНИЕ ПОСТЫ" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          {posts.map((p, i) => (
            <a key={p.id || i} href={p.url || 'https://telegram.me/levorules'} target="_blank" rel="noopener"
               style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <article className="lr-reactive-card" style={{
                '--lr-interaction-accent': p.acc,
                border: '1px solid var(--border)', background: 'var(--ash)', position: 'relative', overflow: 'hidden', height: '100%',
              }}>
                <TelegramPostCover photo={p.photo} />
                <div style={{ padding: 28 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.1em', color: p.acc, textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span>▸ Telegram</span>
                    {p.views ? <span style={{ color: 'var(--bone-dim)' }}>{p.views}</span> : null}
                  </div>
                  <h3 style={{ marginTop: 16, fontSize: 26, lineHeight: 1.05, textTransform: 'uppercase', letterSpacing: '-0.01em' }}>
                    <TelegramPostTitle post={p} />
                  </h3>
                  {p.body ? (
                    <p style={{ marginTop: 14, color: 'var(--bone-dim)', lineHeight: 1.55 }}>{p.body}</p>
                  ) : null}
                  <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--bone-dim)' }}>{formatTelegramDate(p.date)}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--bone)',
                      textTransform: 'uppercase', letterSpacing: '0.1em' }}>читать →</span>
                  </div>
                </div>
              </article>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

// Footer
function Footer() {
  const navigate = (e, route, section) => {
    if (!lrPlainClick(e)) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('lr:route', { detail: { route, section } }));
  };
  const sectionLinks = [
    { label: 'Главная', href: '/', route: 'home' },
    { label: 'Сервиторы', href: '/servitors/', route: 'servitors' },
    { label: 'Гайды', href: '/guides/', route: 'guides' },
    { label: 'Принты', href: '/prints/', route: 'prints' },
    { label: 'Видео', href: '/#video', route: 'home', section: 'video' },
  ];
  return (
    <footer style={{ background: 'var(--ash-2)', borderTop: '1px solid var(--border)' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '56px 32px 40px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 48, marginBottom: 40 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <LRLogo size={32} color="bone" alt="" />
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>ЛЕВО РУЛЯ</div>
            </div>
            <p style={{ marginTop: 18, color: 'var(--bone-dim)', maxWidth: 320 }}>
              Здесь разбирают реальность на запчасти и собирают обратно — по своим чертежам.
            </p>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.12em', color: 'var(--bone-dim)', textTransform: 'uppercase', marginBottom: 14 }}>▸ разделы</div>
            {sectionLinks.map((item) => (
              <a key={item.label} href={item.href}
                 target={item.external ? '_blank' : undefined}
                 rel={item.external ? 'noopener' : undefined}
                 onClick={item.external ? undefined : (e) => navigate(e, item.route, item.section)}
                 style={{ display: 'flex', alignItems: 'center', minHeight: 44, color: 'var(--bone)', textDecoration: 'none', fontSize: 14 }}>
                {item.label} {item.external ? '↗' : '→'}
              </a>
            ))}
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.12em', color: 'var(--bone-dim)', textTransform: 'uppercase', marginBottom: 14 }}>▸ связь</div>
            {[
              ['Telegram', 'https://telegram.me/levorules'],
              ['YouTube', 'https://www.youtube.com/@levorules'],
              ['TikTok', 'https://www.tiktok.com/@levorules'],
              ['Instagram', 'https://www.instagram.com/levorules/'],
              // FUN.ru links never pass the referrer, same as on the print pages.
              ['FUN.ru', 'https://fun.ru/designer/levorules', 'noopener noreferrer'],
              ...(DONATE_URL ? [['Задонатить', DONATE_URL, 'noopener', 'footer']] : []),
              ].map(([l, h, rel = 'noopener', donate]) => (
              <a key={l} href={h} target="_blank" rel={rel} data-donate={donate} style={{ display: 'flex', alignItems: 'center', minHeight: 44, color: 'var(--bone)', textDecoration: 'none', fontSize: 14 }}>{l} ↗</a>
            ))}
          </div>
        </div>
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 24, display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--bone-dim)', letterSpacing: '0.1em' }}>
          <span>© ЛЕВО РУЛЯ · MMXXVI · Fac ut ardeat</span>
          <span>ᛏ</span>
        </div>
      </div>
    </footer>
  );
}

Object.assign(window, { VideoRow, TelegramPosts, Footer });

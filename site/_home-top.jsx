// Header — sticky top nav with Ritual mode toggle
function Header({ ritual, setRitual, route, setRoute, guideAccent = 'var(--acid-green)' }) {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const mobileNavToggleRef = React.useRef(null);
  React.useEffect(() => setMobileNavOpen(false), [route]);
  React.useEffect(() => {
    if (!mobileNavOpen) return;
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setMobileNavOpen(false);
      requestAnimationFrame(() => mobileNavToggleRef.current?.focus());
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [mobileNavOpen]);

  const items = [
    { id: 'home', label: 'Главная' },
    { id: 'servitors', label: 'Сервиторы', accent: 'var(--purple)' },
    { id: 'guides', label: 'Гайды', accent: guideAccent },
    { id: 'prints', label: 'Принты', accent: 'var(--amber)' },
    { id: 'who', label: 'Кто я', accent: 'var(--blood-text)' },
    { id: 'tg', label: 'Telegram', href: 'https://telegram.me/levorules', external: true },
    DONATE_URL && { id: 'donate', label: 'Задонатить', href: DONATE_URL, external: true },
  ].filter(Boolean);
  return (
    <header className={`lr-site-header${route === 'servitors-reader' ? ' lr-site-header--reader' : ''}`} style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(10,10,10,0.82)', backdropFilter: 'blur(10px)',
      borderBottom: '1px solid var(--border)',
    }}>
      <div className="lr-header-inner" style={{
        maxWidth: 1280, margin: '0 auto', padding: '14px 32px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24,
      }}>
        <a className="lr-brand-link" href="/" onClick={(e) => { if (!lrPlainClick(e)) return; e.preventDefault(); setRoute('home'); }}
          style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'var(--bone)' }}>
          <LRLogo size={30} color="blood" alt="" />
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18, letterSpacing: '-0.005em', lineHeight: 1 }}>
            ЛЕВО&nbsp;РУЛЯ
          </div>
        </a>
        <button
          ref={mobileNavToggleRef}
          type="button"
          className="lr-nav-toggle"
          aria-expanded={mobileNavOpen}
          aria-controls="lr-primary-navigation"
          aria-label={mobileNavOpen ? 'Закрыть меню' : 'Открыть меню'}
          onClick={() => setMobileNavOpen((open) => !open)}
        >
          <span aria-hidden="true">{mobileNavOpen ? '×' : '☰'}</span>
          <span>Меню</span>
        </button>
        <nav
          id="lr-primary-navigation"
          aria-label="Основная навигация"
          className={`lr-main-nav${mobileNavOpen ? ' is-open' : ''}`}
          style={{ display: 'flex', gap: 4 }}
        >
          {items.map(i => {
            const isActive = route === i.id
              || (i.id === 'servitors' && route === 'servitors-reader')
              || (i.id === 'guides' && route === 'guide')
              || (i.id === 'prints' && route === 'print');
            const accent = i.accent || 'var(--bone)';
            // The donate link is styled by .lr-nav-donate in index.html (gold with a periodic shine).
            if (i.id === 'donate') return (
              <a key={i.id} href={i.href} target="_blank" rel="noopener"
                className="lr-nav-donate"
                data-donate="header"
                onClick={() => setMobileNavOpen(false)}>
                <span>{i.label} ↗</span>
              </a>
            );
            return i.external ? (
              <a key={i.id} href={i.href} target="_blank" rel="noopener"
                className="lr-nav-link"
                onClick={() => setMobileNavOpen(false)}
                style={navLinkStyle(false, accent)}>
                <span style={{ color: 'var(--blood-text)' }}>▸</span> {i.label} ↗
              </a>
            ) : (
              <a key={i.id} href={i.id === 'servitors' ? '/servitors/' : i.id === 'guides' ? '/guides/' : i.id === 'prints' ? '/prints/' : i.id === 'who' ? '/who/' : '/#' + i.id}
                className="lr-nav-link"
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  if (i.hash || !lrPlainClick(e)) return;
                  e.preventDefault();
                  setMobileNavOpen(false);
                  setRoute(i.id);
                }}
                style={navLinkStyle(isActive, accent)}>
                <span style={{ color: accent }}>▸</span> {i.label}
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

function navLinkStyle(active, accent) {
  return {
    display: 'inline-flex', gap: 6, alignItems: 'center',
    fontFamily: 'var(--font-mono)', fontSize: 12,
    letterSpacing: '0.08em', textTransform: 'uppercase',
    color: active ? 'var(--bone)' : 'var(--bone-dim)',
    padding: '8px 12px',
    textDecoration: 'none',
    borderBottom: active ? `1px solid ${accent}` : '1px solid transparent',
    transition: 'color .15s ease',
  };
}

window.Header = Header;

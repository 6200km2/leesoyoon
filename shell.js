/* 공통: 언어 선택과 WORKS 하위메뉴 */
(function () {
  /* ── 언어: 한 번 고르면 사이트 전체에 적용되고, 화면에는 고른 언어만 나옵니다 */
  const KEY = 'ls-lang';
  const q = new URLSearchParams(location.search).get('lang');
  const lang = (q === 'ko' || q === 'en') ? q : (localStorage.getItem(KEY) || 'ko');
  window.LANG = lang;
  document.documentElement.lang = lang;
  try { localStorage.setItem(KEY, lang); } catch (e) {}

  const bar = document.querySelector('.lang');
  if (bar) {
    bar.querySelectorAll('button[data-lang]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
      b.addEventListener('click', () => {
        if (b.dataset.lang === lang) return;
        try { localStorage.setItem(KEY, b.dataset.lang); } catch (e) {}
        const u = new URL(location.href);
        u.searchParams.set('lang', b.dataset.lang);
        location.href = u.toString();
      });
    });
  }

  /* ── WORKS 하위메뉴 */
  const mworks = document.getElementById('mworks'), orbs = document.getElementById('orbs');
  if (!mworks || !orbs) return;
  let ot = null;
  const wrap = orbs.querySelector('.orbwrap');
  const openOrbs = () => { clearTimeout(ot); ot = null; orbs.hidden = false; requestAnimationFrame(() => orbs.classList.add('on')); mworks.setAttribute('aria-expanded', 'true'); };
  const shutOrbs = () => { clearTimeout(ot); ot = null; orbs.classList.remove('on'); mworks.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!orbs.classList.contains('on')) orbs.hidden = true; }, 620); };
  const inRect = (r, x, y, m) => x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
  const touch = matchMedia('(hover:none)').matches;
  const watch = e => {
    if (!orbs.classList.contains('on')) return;
    const keep = inRect(mworks.getBoundingClientRect(), e.clientX, e.clientY, 22)
              || inRect(wrap.getBoundingClientRect(), e.clientX, e.clientY, 70);
    if (keep) { clearTimeout(ot); ot = null; }
    else if (!ot) ot = setTimeout(() => { ot = null; shutOrbs(); }, 300);
  };
  if (!touch) {
    mworks.addEventListener('mouseenter', openOrbs);
    document.addEventListener('mousemove', watch, { passive: true });
    document.addEventListener('mouseleave', () => { clearTimeout(ot); shutOrbs(); });
  }
  mworks.addEventListener('focus', openOrbs);
  mworks.addEventListener('click', e => { if (!orbs.classList.contains('on')) { e.preventDefault(); openOrbs(); } });
  orbs.addEventListener('click', e => { if (e.target === orbs || e.target.classList.contains('orbwrap')) shutOrbs(); });
  orbs.querySelectorAll('.orb').forEach(a => a.addEventListener('click', () => setTimeout(shutOrbs, 40)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && orbs.classList.contains('on')) { shutOrbs(); mworks.focus(); } });
  addEventListener('scroll', () => { if (orbs.classList.contains('on') && scrollY > 40) shutOrbs(); }, { passive: true });
})();

/* 관리자에게만 보이는 footer 링크.
   로그인한 적이 있는 브라우저에서만 서버에 물어봅니다. 방문자는 요청조차 하지 않습니다. */
(function () {
  const a = document.querySelector('.foot .adm');
  if (!a) return;
  let flag = null;
  try { flag = localStorage.getItem('ls-admin'); } catch (e) {}
  if (!flag) return;
  fetch('api/me', { credentials: 'same-origin' })
    .then(r => (r.ok ? r.json() : null))
    .then(d => { if (d && d.user) a.hidden = false; })
    .catch(() => {});
})();

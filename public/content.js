/* 공개 페이지가 content/*.json 을 읽는 공통 코드.
   관리자 화면이 저장하는 파일을 그대로 읽습니다. 게시되지 않았거나 삭제된 항목은 걸러집니다. */
(function () {
  const esc = s => String(s == null ? '' : s)
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* 한 모음(paintings, videos, ink, exhibitions, drawings)을 읽어옵니다. */
  async function load(kind) {
    const res = await fetch('content/' + kind + '.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(kind + ': ' + res.status);
    const data = await res.json();
    const items = (data.items || [])
      .filter(it => it.published && !it.deleted)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return Object.assign({}, data, { items });
  }

  const lang = () => window.LANG || 'ko';
  const txt  = it => it[lang()] || it.ko || {};

  /* 대표 화면 */
  const cover = it => (it.media || [])[it.cover || 0] || (it.media || [])[0] || null;
  /* 대표를 뺀 나머지 */
  const rest  = it => (it.media || []).filter((_, i) => i !== (it.cover || 0));

  const dim = m => (m && m.w && m.h) ? ` width="${m.w}" height="${m.h}"` : '';

  /* ImageKit에 올린 파일은 화면 크기에 맞춰 줄여서 받습니다.
     c-maintain_ratio 라서 비율이 유지되고, 잘리지 않습니다. */
  const onIK = src => /^https?:\/\/[^/]*imagekit\.io\//.test(src);
  function ik(src, w) {
    if (!onIK(src)) return src;
    const [base, q] = src.split('?');
    return base + '?' + (q ? q + '&' : '') + 'tr=w-' + w + ',c-maintain_ratio,q-82,f-auto';
  }
  const WIDTHS = [480, 800, 1200, 1800];
  function srcset(src) {
    if (!onIK(src)) return '';
    return ' srcset="' + WIDTHS.map(w => ik(src, w) + ' ' + w + 'w').join(', ') +
           '" sizes="(max-width:700px) 92vw, (max-width:1100px) 46vw, 34vw"';
  }

  /* 화면 하나를 태그로. o.cls 클래스, o.alt 대체글, o.play 자동재생 여부, o.lazy 늦게 불러오기 */
  function tag(m, o) {
    if (!m) return '';
    o = o || {};
    const cls = o.cls ? ` class="${o.cls}"` : '';
    const alt = esc(o.alt || '');
    if (m.type === 'video') {
      const auto = o.play ? ' autoplay' : '';
      const pre = o.play ? 'metadata' : 'none';
      const poster = m.poster ? ik(m.poster, 1200) : '';
      return `<video${cls} src="${esc(m.src)}" poster="${esc(poster)}"${dim(m)}` +
             ` muted loop playsinline preload="${pre}"${auto} aria-label="${alt}"></video>`;
    }
    const lazy = o.lazy === false ? '' : ' loading="lazy"';
    return `<img${cls} src="${esc(ik(m.src, 1200))}"${srcset(m.src)} alt="${alt}"${dim(m)}${lazy} decoding="async">`;
  }

  /* 빈 목록일 때 보여줄 한 줄 */
  function empty(el, ko, en) {
    el.innerHTML = `<p class="cempty">${lang() === 'ko' ? ko : en}</p>`;
  }

  function failed(el) {
    empty(el, '작품을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.',
              'Could not load the works. Please try again in a moment.');
  }

  window.LS = { load, lang, txt, cover, rest, tag, esc, empty, failed };
})();

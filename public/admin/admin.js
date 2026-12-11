/* 이소윤 작품 관리 화면.
   공개 사이트의 content/*.json 을 읽고 고쳐 저장합니다.
   저장(임시저장)은 비공개 보관함에만 들어가고, 게시를 눌러야 홈페이지에 올라갑니다. */
(function () {
'use strict';

/* ───────────────────────── 기본 ───────────────────────── */

const KINDS = {
  paintings:   { label: '회화',      page: '../paintings.html',   detail: '../painting.html?p=' },
  drawings:    { label: '드로잉',    page: null,                  detail: null },
  videos:      { label: '영상',      page: '../videos.html',      detail: '../video.html?v=' },
  ink:         { label: '타투 도안', page: '../ink.html',         detail: '../ink-work.html?i=' },
  exhibitions: { label: '전시',      page: '../exhibitions.html', detail: '../exhibition.html?e=' }
};
const WORK_KINDS = ['paintings', 'drawings', 'videos', 'ink'];

const MAX = { image: 25 * 1024 * 1024, video: 100 * 1024 * 1024 };
const OK_TYPES = /^(image\/(jpeg|png|webp|gif|avif)|video\/(mp4|webm|quicktime))$/;

const $  = (s, r) => (r || document).querySelector(s);
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nowISO = () => new Date().toISOString();
const when = iso => {
  if (!iso) return '—';
  const d = new Date(iso), n = new Date();
  const same = d.toDateString() === n.toDateString();
  const p = x => String(x).padStart(2, '0');
  return same ? `오늘 ${p(d.getHours())}:${p(d.getMinutes())}`
              : `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
};
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* ───────────────────────── 서버와 대화 ───────────────────────── */

async function api(path, opts) {
  const r = await fetch(path, Object.assign({ credentials: 'same-origin' }, opts, {
    headers: Object.assign({ 'content-type': 'application/json' }, (opts && opts.headers) || {})
  }));
  if (r.status === 401) { location.href = 'login.html?e=expired'; throw new Error('unauthenticated'); }
  const body = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(body.message || ('요청이 실패했습니다. (' + r.status + ')')); e.code = body.error; e.status = r.status; throw e; }
  return body;
}

/* ───────────────────────── 상태 ───────────────────────── */

const S = { user: null, store: null, dirty: {}, busy: false };

const list = kind => (S.store[kind] && S.store[kind].items) || [];
const live = kind => list(kind).filter(i => !i.deleted);
const find = (kind, id) => list(kind).find(i => i.id === id);
const txt = (it, L) => (it[L] = it[L] || {});

function markDirty(kind) { S.dirty[kind] = true; paintNav(); }

/* ───────────────────────── 틀 ───────────────────────── */

function paintNav() {
  const n = $('#nav');
  const item = (href, label, count, dirty) =>
    `<a href="${href}"${location.hash === href || (href !== '#/' && location.hash.startsWith(href)) ? ' aria-current="page"' : ''}>
       <span>${label}</span>
       <span style="display:flex;align-items:center;gap:6px">${dirty ? '<i class="dot" title="저장하지 않은 변경"></i>' : ''}${count != null ? `<span class="count">${count}</span>` : ''}</span>
     </a>`;
  const trashCount = Object.keys(KINDS).reduce((a, k) => a + list(k).filter(i => i.deleted).length, 0);
  n.innerHTML =
    item('#/', '관리자 홈') +
    item('#/works', '작품', WORK_KINDS.reduce((a, k) => a + live(k).length, 0), WORK_KINDS.some(k => S.dirty[k])) +
    item('#/exhibitions', '전시', live('exhibitions').length, !!S.dirty.exhibitions) +
    item('#/preview', '미리보기') +
    item('#/trash', '휴지통', trashCount || null);
}

function render(html) {
  const v = $('#view');
  v.innerHTML = html;
  v.scrollTop = 0;
  paintNav();
  return v;
}

function notice(kind, text) {
  return `<div class="bar ${kind}"><span class="grow">${text}</span></div>`;
}

/* 저장 / 게시 줄 */
function saveBar(kind, extra) {
  const st = S.store[kind];
  const label = S.dirty[kind] ? '저장하지 않은 변경이 있습니다'
    : st.hasDraft ? `임시저장됨 · ${when(st.draftAt)}${st.draftBy ? ' · ' + st.draftBy : ''}`
    : '모두 게시된 상태입니다';
  return `<div class="savebar">
    <span class="state" id="sbstate"><b>${esc(label)}</b></span>
    ${extra || ''}
    ${st.hasDraft ? '<button class="btn sm ghost" data-act="discard">임시저장 버리기</button>' : ''}
    <button class="btn" data-act="save">임시저장</button>
    <button class="btn primary" data-act="publish">홈페이지에 게시</button>
  </div>`;
}

function bindSaveBar(root, kind, onDone) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'save')     await doSave(kind);
    if (act === 'publish')  await doPublish(kind);
    if (act === 'discard')  await doDiscard(kind);
    if (onDone) onDone();
  });
}

function state(msg) { const s = $('#sbstate'); if (s) s.innerHTML = msg; }

async function doSave(kind) {
  if (S.busy) return; S.busy = true;
  state('<span class="spin"></span> 저장 중…');
  try {
    const st = S.store[kind];
    const res = await api('../api/content/' + kind, {
      method: 'PUT',
      body: JSON.stringify({ sha: st.sha, data: { kind, rev: st.rev, updated: nowISO(), items: st.items, categories: st.categories } })
    });
    st.hasDraft = true; st.draftAt = res.at; st.draftBy = res.by;
    S.dirty[kind] = false;
    state('<b>임시저장했습니다.</b> 홈페이지에는 아직 올라가지 않았습니다.');
    paintNav();
  } catch (e) { state(`<b style="color:#e9bcbc">${esc(e.message)}</b>`); }
  S.busy = false;
}

async function doPublish(kind) {
  if (S.busy) return; S.busy = true;
  state('<span class="spin"></span> 게시하는 중…');
  try {
    const st = S.store[kind];
    const res = await api('../api/content/' + kind + '/publish', {
      method: 'POST',
      body: JSON.stringify({ sha: st.sha, data: { kind, rev: st.rev, updated: nowISO(), items: st.items, categories: st.categories } })
    });
    st.sha = res.sha; st.rev = res.rev; st.hasDraft = false; st.draftAt = null;
    S.dirty[kind] = false;
    paintNav();
    state('<b>저장 완료</b> · <span class="spin"></span> 홈페이지 반영 중…');
    const ok = await waitForDeploy(kind, res.rev);
    state(ok ? '<b style="color:#b7d6c0">홈페이지에 반영되었습니다.</b>'
             : '<b>저장 완료</b> · 홈페이지 반영이 조금 늦어지고 있습니다. 1~2분 뒤 다시 확인해 주세요.');
  } catch (e) {
    if (e.status === 409) {
      state(`<b style="color:#e8cda4">${esc(e.message)}</b> <button class="btn sm" data-act="reload">새로 읽기</button>`);
    } else {
      state(`<b style="color:#e9bcbc">${esc(e.message)}</b>`);
    }
  }
  S.busy = false;
}

async function doDiscard(kind) {
  if (!confirm('임시저장한 내용을 버리고 게시된 내용으로 되돌릴까요?')) return;
  await api('../api/content/' + kind + '/draft', { method: 'DELETE' });
  await loadStore();
  route();
}

/* 공개 주소의 JSON을 다시 읽어 rev가 올라갔는지 봅니다 */
async function waitForDeploy(kind, rev) {
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, i < 5 ? 2000 : 5000));
    try {
      const r = await fetch('../content/' + kind + '.json?t=' + Date.now(), { cache: 'reload' });
      if (r.ok) { const d = await r.json(); if ((d.rev || 0) >= rev) return true; }
    } catch (e) { /* 아직 배포 중 */ }
  }
  return false;
}

/* ───────────────────────── 화면: 관리자 홈 ───────────────────────── */

function viewHome() {
  const drafts = Object.keys(KINDS).filter(k => S.store[k].hasDraft);
  const stale  = Object.keys(KINDS).filter(k => S.store[k].stale);
  const cards = Object.keys(KINDS).map(k => {
    const st = S.store[k], n = live(k).length, off = live(k).filter(i => !i.published).length;
    const href = k === 'exhibitions' ? '#/exhibitions' : '#/works?k=' + k;
    return `<a class="card" href="${href}">
      <b>${KINDS[k].label}</b>
      <span>${n}개${off ? ` · 비공개 ${off}개` : ''}</span>
      <div class="pill ${st.hasDraft ? 'draft' : 'on'}">${st.hasDraft ? '임시저장 있음' : '게시됨'}</div>
    </a>`;
  }).join('');

  render(`
    <div class="phead">
      <div><h1>관리자 홈</h1><p>${esc(S.user.name)}님, 안녕하세요.</p></div>
      <div class="actions"><a class="btn" href="#/works/new/paintings">작품 추가</a></div>
    </div>
    ${S.uploads === false ? notice('warn', '아직 <b>사진과 영상을 올릴 수 없습니다.</b> ImageKit 설정(' + esc(S.missingUploads.join(', ')) + ')이 끝나면 바로 됩니다. 그때까지 제목과 설명은 자유롭게 쓰고 저장하실 수 있습니다.') : ''}
    ${stale.length ? notice('warn', '다른 곳에서 먼저 바뀐 내용이 있습니다. 게시하기 전에 각 화면에서 <b>새로 읽기</b>를 눌러 확인해 주세요.') : ''}
    ${drafts.length ? notice('warn', `아직 홈페이지에 올라가지 않은 임시저장이 있습니다: <b>${drafts.map(k => KINDS[k].label).join(', ')}</b>`) : ''}
    <div class="cards">${cards}</div>
    <p style="margin-top:26px;font-size:13px;color:var(--dim2);line-height:1.8">
      작품을 고치면 먼저 <b>임시저장</b>으로 보관됩니다. 이 내용은 홈페이지에도, 공개 저장소에도 올라가지 않습니다.<br>
      <b>홈페이지에 게시</b>를 눌러야 실제 사이트에 반영됩니다.
    </p>`);
}

/* ───────────────────────── 화면: 작품 목록 ───────────────────────── */

let listFilter = { q: '', kind: 'all' };

function viewWorks() {
  const p = new URLSearchParams(location.hash.split('?')[1] || '');
  if (p.get('k')) listFilter.kind = p.get('k');

  const rows = [];
  WORK_KINDS.forEach(k => live(k).forEach(it => rows.push(it)));

  const q = listFilter.q.trim().toLowerCase();
  const shown = rows
    .filter(it => listFilter.kind === 'all' || it.kind === listFilter.kind)
    .filter(it => !q || [it.ko && it.ko.title, it.en && it.en.title, it.year].join(' ').toLowerCase().includes(q))
    .sort((a, b) => a.kind.localeCompare(b.kind) || (a.order || 0) - (b.order || 0));

  const chips = ['all'].concat(WORK_KINDS).map(k =>
    `<button class="chip" data-k="${k}" aria-pressed="${listFilter.kind === k}">${k === 'all' ? '전체' : KINDS[k].label}</button>`).join('');

  const v = render(`
    <div class="phead">
      <div><h1>작품</h1><p>썸네일을 누르면 수정할 수 있습니다.</p></div>
      <div class="actions">
        <select id="newkind" style="height:42px;padding:0 10px;border:1px solid var(--line2);border-radius:7px;background:transparent">
          ${WORK_KINDS.map(k => `<option value="${k}"${listFilter.kind === k ? ' selected' : ''}>${KINDS[k].label}</option>`).join('')}
        </select>
        <button class="btn primary" id="add">작품 추가</button>
      </div>
    </div>
    <div class="toolbar">
      <div class="search"><input id="q" type="search" placeholder="제목이나 연도로 찾기" value="${esc(listFilter.q)}" aria-label="작품 검색"></div>
      <div class="chips">${chips}</div>
    </div>
    ${shown.length ? `<table>
      <thead><tr><th class="thumb"></th><th>제목</th><th class="cat">분류</th><th>게시</th><th>수정일</th><th></th></tr></thead>
      <tbody>${shown.map(rowHTML).join('')}</tbody></table>`
      : '<p class="empty">해당하는 작품이 없습니다.</p>'}`);

  $('#q').addEventListener('input', e => { listFilter.q = e.target.value; viewWorks(); $('#q').focus(); });
  v.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { listFilter.kind = c.dataset.k; viewWorks(); }));
  $('#add').addEventListener('click', () => { location.hash = '#/works/new/' + $('#newkind').value; });
  bindRowActions(v);
}

function rowHTML(it) {
  const m = (it.media || [])[it.cover || 0] || (it.media || [])[0];
  const bg = m ? (m.type === 'video' ? (m.poster || '') : m.src) : '';
  const t = (it.ko && it.ko.title) || (it.en && it.en.title) || '(제목 없음)';
  return `<tr data-kind="${it.kind}" data-id="${it.id}"${it.deleted ? ' class="isdeleted"' : ''}>
    <td class="thumb"><i style="${bg ? `background-image:url('${esc(resolve(bg))}')` : ''}"></i></td>
    <td class="title"><a href="#/works/${it.kind}/${encodeURIComponent(it.id)}">${esc(t)}</a>
      <small>${esc(it.year || '')}${it.en && it.en.title ? ' · ' + esc(it.en.title) : ''}</small></td>
    <td class="num cat">${KINDS[it.kind].label}</td>
    <td><span class="pill ${it.published ? 'on' : 'off'}">${it.published ? '게시' : '비공개'}</span></td>
    <td class="num">${when(it.updated)}</td>
    <td class="right">
      <button class="btn sm ghost" data-row="toggle">${it.published ? '게시 취소' : '게시'}</button>
      <button class="btn sm ghost" data-row="del">삭제</button>
    </td></tr>`;
}

/* 저장소 안의 상대 경로를 관리자 화면에서도 보이게 */
const resolve = src => (/^(https?:)?\/\//.test(src) ? src : '../' + src);

function bindRowActions(root) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-row]'); if (!b) return;
    const tr = b.closest('tr'), kind = tr.dataset.kind, it = find(kind, tr.dataset.id);
    if (b.dataset.row === 'toggle') { it.published = !it.published; it.updated = nowISO(); }
    if (b.dataset.row === 'del') {
      if (!confirm('휴지통으로 보낼까요? 올려둔 사진과 영상은 지워지지 않고, 휴지통에서 되돌릴 수 있습니다.')) return;
      it.deleted = true; it.published = false; it.updated = nowISO();
    }
    markDirty(kind);
    route();
  });
}

/* ───────────────────────── 화면: 작품 편집 ───────────────────────── */

function blank(kind) {
  return {
    id: newId(kind[0]), kind, published: false, deleted: false,
    order: live(kind).length, year: String(new Date().getFullYear()),
    cover: 0, media: [], cats: [],
    ko: { title: '', medium: '', size: '', text: '' },
    en: { title: '', medium: '', size: '', text: '' },
    updated: nowISO()
  };
}

function viewEdit(kind, id) {
  const isNew = id === null;
  const it = isNew ? blank(kind) : find(kind, id);
  if (!it) return render('<p class="empty">작품을 찾을 수 없습니다.</p>');

  const isEx = kind === 'exhibitions';
  const isVid = kind === 'videos';
  const isInk = kind === 'ink';
  const cats = (S.store.videos && S.store.videos.categories) || [];

  const v = render(`
    <div class="phead">
      <div>
        <h1>${isNew ? KINDS[kind].label + ' 추가' : esc((it.ko && it.ko.title) || '(제목 없음)')}</h1>
        <p>${KINDS[kind].label} · ${isNew ? '새 항목' : '수정 ' + when(it.updated)}</p>
      </div>
      <div class="actions">
        <a class="btn ghost" href="${isEx ? '#/exhibitions' : '#/works'}">목록으로</a>
      </div>
    </div>

    <div class="form">
      <fieldset><legend>화면 (사진 · 영상)</legend>
        <div class="drop" id="drop">
          <p>여기에 파일을 끌어다 놓으세요</p>
          <small>사진 JPG·PNG·WebP·AVIF·GIF (최대 25MB) · 영상 MP4·WebM·MOV (최대 100MB) · 여러 개를 한 번에 올릴 수 있습니다</small><br>
          <button class="btn sm" type="button" id="pick">파일 선택</button>
          <input type="file" id="file" multiple accept="image/*,video/*" hidden>
        </div>
        <div class="mlist" id="mlist"></div>
        <p class="hint" style="margin:10px 0 0;font-size:12px;color:var(--dim2)">
          원본은 그대로 보관되고, 홈페이지에는 화면 크기에 맞춰 줄인 그림이 나갑니다. 비율은 바뀌지 않습니다.</p>
      </fieldset>

      <fieldset><legend>한국어</legend>
        <div class="row">
          <div class="f"><label for="ko-title">제목</label><input id="ko-title" data-f="ko.title" value="${esc(it.ko.title)}"></div>
          <div class="row two">
            <div class="f"><label for="ko-medium">${isEx ? '장소' : isVid ? '형식' : isInk ? '기법' : '매체 · 재료'}</label>
              <input id="ko-medium" data-f="${isEx ? 'ko.venue' : 'ko.medium'}" value="${esc(isEx ? it.ko.venue : it.ko.medium)}"></div>
            <div class="f"><label for="ko-size">${isEx ? '도시' : '크기'}</label>
              <input id="ko-size" data-f="${isEx ? 'ko.city' : 'ko.size'}" value="${esc(isEx ? it.ko.city : it.ko.size)}"></div>
          </div>
          <div class="f"><label for="ko-text">설명</label><textarea id="ko-text" data-f="ko.text">${esc(it.ko.text)}</textarea>
            <span class="hint">줄을 하나 비우면 문단이 나뉩니다.</span></div>
        </div>
      </fieldset>

      <fieldset><legend>English</legend>
        <div class="row">
          <div class="f"><label for="en-title">Title</label><input id="en-title" data-f="en.title" value="${esc(it.en.title)}"></div>
          <div class="row two">
            <div class="f"><label for="en-medium">${isEx ? 'Venue' : isVid ? 'Format' : isInk ? 'Technique' : 'Medium'}</label>
              <input id="en-medium" data-f="${isEx ? 'en.venue' : 'en.medium'}" value="${esc(isEx ? it.en.venue : it.en.medium)}"></div>
            <div class="f"><label for="en-size">${isEx ? 'City' : 'Size'}</label>
              <input id="en-size" data-f="${isEx ? 'en.city' : 'en.size'}" value="${esc(isEx ? it.en.city : it.en.size)}"></div>
          </div>
          <div class="f"><label for="en-text">Text</label><textarea id="en-text" data-f="en.text">${esc(it.en.text)}</textarea></div>
        </div>
      </fieldset>

      <fieldset><legend>그 밖의 정보</legend>
        <div class="row two">
          <div class="f"><label for="year">제작 연도</label><input id="year" data-f="year" value="${esc(it.year)}" placeholder="2025 또는 2024 – 2025"></div>
          <div class="f"><label for="order">홈페이지 노출 순서</label><input id="order" data-f="order" type="number" value="${it.order || 0}">
            <span class="hint">숫자가 작을수록 앞에 나옵니다.</span></div>
        </div>
        ${isVid && cats.length ? `<div class="f" style="margin-top:14px"><label>분류</label>
          <div class="chips" id="cats">${cats.filter(c => c.id !== 'all').map(c =>
            `<button class="chip" type="button" data-c="${c.id}" aria-pressed="${(it.cats || []).includes(c.id)}">${esc(c.ko)}</button>`).join('')}</div></div>` : ''}
        <label class="switch" style="margin-top:14px">
          <input type="checkbox" id="pub" ${it.published ? 'checked' : ''}>
          <span>홈페이지에 공개하기</span>
        </label>
      </fieldset>

      ${!isNew && KINDS[kind].detail ? `<p style="margin:0"><a class="btn sm ghost" href="${KINDS[kind].detail}${encodeURIComponent(it.id)}" target="_blank" rel="noopener">게시된 쪽 열어보기 ↗</a></p>` : ''}
    </div>

    ${saveBar(kind, isNew ? '' : '<button class="btn sm danger" data-act="rm">휴지통으로</button>')}
  `);

  /* 글 입력 */
  v.querySelectorAll('[data-f]').forEach(inp => {
    inp.addEventListener('input', () => {
      const [a, b] = inp.dataset.f.split('.');
      if (b) { it[a] = it[a] || {}; it[a][b] = inp.value; }
      else it[a] = inp.type === 'number' ? Number(inp.value) : inp.value;
      it.updated = nowISO();
      markDirty(kind);
    });
  });
  $('#pub').addEventListener('change', e => { it.published = e.target.checked; it.updated = nowISO(); markDirty(kind); });
  const catbox = $('#cats');
  if (catbox) catbox.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    it.cats = it.cats || [];
    const i = it.cats.indexOf(b.dataset.c);
    if (i < 0) it.cats.push(b.dataset.c); else it.cats.splice(i, 1);
    b.setAttribute('aria-pressed', i < 0);
    markDirty(kind);
  });

  /* 새 항목이면 목록에 넣어 둡니다 (아직 비공개) */
  if (isNew) { S.store[kind].items.push(it); markDirty(kind); location.hash = `#/works/${kind}/${encodeURIComponent(it.id)}`; }

  mountUploader(v, kind, it);
  bindSaveBar(v, kind, () => {});
  v.addEventListener('click', e => {
    if (e.target.closest('[data-act="rm"]')) {
      if (!confirm('휴지통으로 보낼까요? 올려둔 사진과 영상은 지워지지 않습니다.')) return;
      it.deleted = true; it.published = false; it.updated = nowISO();
      markDirty(kind); location.hash = isEx ? '#/exhibitions' : '#/works';
    }
    if (e.target.closest('[data-act="reload"]')) { loadStore().then(route); }
  });
}

/* ───────────────────────── 업로드 ───────────────────────── */

function mountUploader(root, kind, it) {
  const drop = $('#drop', root), input = $('#file', root), mlist = $('#mlist', root);
  const isInk = kind === 'ink';

  /* ImageKit 설정 전에는 올리기를 막고 까닭을 적어 둡니다. 이미 올라간 화면은 그대로 보입니다. */
  if (S.uploads === false) {
    drop.innerHTML = '<p>사진과 영상은 아직 올릴 수 없습니다</p>' +
      '<small>ImageKit 설정이 끝나면 바로 됩니다. 그때까지 제목과 설명은 쓰고 저장하실 수 있습니다.</small>';
    drop.style.opacity = '.7';
  }

  function paint() {
    if (!it.media.length) { mlist.innerHTML = '<p class="empty" style="padding:22px 0">아직 올린 파일이 없습니다.</p>'; return; }
    mlist.innerHTML = it.media.map((m, i) => {
      const prev = m.type === 'video'
        ? `<video src="${esc(resolve(m.src))}" muted playsinline preload="metadata"></video><span class="vtag">영상</span>`
        : `<img src="${esc(resolve(m.src))}" alt="">`;
      return `<div class="m${i === it.cover ? ' iscover' : ''}" data-i="${i}">
        <div class="prev">${prev}</div>
        <div class="meta">
          <b>${esc(m.src.split('/').pop())}</b>
          <small>${m.w && m.h ? m.w + '×' + m.h : '크기 정보 없음'}${i === it.cover ? ' · 대표' : ''}</small>
        </div>
        <div class="mact">
          ${isInk ? `<select data-role>
            <option value="design"${m.role === 'design' ? ' selected' : ''}>도안</option>
            <option value="applied"${m.role === 'applied' ? ' selected' : ''}>활용 예시</option></select>` : ''}
          <button class="btn sm ghost" data-up title="위로" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="btn sm ghost" data-down title="아래로" ${i === it.media.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="btn sm ghost" data-cover ${i === it.cover ? 'disabled' : ''}>대표로</button>
          <button class="btn sm ghost" data-replace>교체</button>
          <button class="btn sm ghost" data-remove>제거</button>
        </div>
      </div>`;
    }).join('');
  }
  paint();

  mlist.addEventListener('click', e => {
    const box = e.target.closest('.m'); if (!box) return;
    const i = Number(box.dataset.i);
    const move = (from, to) => {
      const [m] = it.media.splice(from, 1); it.media.splice(to, 0, m);
      if (it.cover === from) it.cover = to;
      else if (from < it.cover && to >= it.cover) it.cover--;
      else if (from > it.cover && to <= it.cover) it.cover++;
    };
    if (e.target.closest('[data-up]'))   move(i, i - 1);
    else if (e.target.closest('[data-down]')) move(i, i + 1);
    else if (e.target.closest('[data-cover]')) it.cover = i;
    else if (e.target.closest('[data-remove]')) {
      if (!confirm('이 목록에서 뺄까요? ImageKit에 올린 원본은 지워지지 않습니다.')) return;
      it.media.splice(i, 1);
      if (it.cover >= it.media.length) it.cover = Math.max(0, it.media.length - 1);
    }
    else if (e.target.closest('[data-replace]')) { replaceAt = i; input.click(); return; }
    else return;
    it.updated = nowISO(); markDirty(kind); paint();
  });

  mlist.addEventListener('change', e => {
    const sel = e.target.closest('[data-role]'); if (!sel) return;
    it.media[Number(sel.closest('.m').dataset.i)].role = sel.value;
    it.updated = nowISO(); markDirty(kind);
  });

  let replaceAt = -1;
  if (S.uploads === false) return;        /* 아래 업로드 연결은 설정이 끝난 뒤에만 */
  $('#pick', root).addEventListener('click', () => { replaceAt = -1; input.click(); });
  input.addEventListener('change', () => { handle([...input.files]); input.value = ''; });

  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { replaceAt = -1; handle([...(e.dataTransfer.files || [])]); });

  async function handle(files) {
    for (const f of files) {
      const why = reject(f);
      if (why) { showRow(f, why, () => handle([f])); continue; }
      const row = showRow(f, null);
      try {
        const m = await upload(f, p => { const b = row.querySelector('.prog i'); if (b) b.style.width = Math.round(p * 100) + '%'; });
        m.role = isInk ? (it.media.length === 0 ? 'design' : 'applied') : 'work';
        if (replaceAt >= 0) { it.media[replaceAt] = m; replaceAt = -1; }
        else it.media.push(m);
        if (it.media.length === 1) it.cover = 0;
        it.updated = nowISO(); markDirty(kind);
        row.remove(); paint();
      } catch (err) {
        row.classList.add('failed');
        row.querySelector('.meta').insertAdjacentHTML('beforeend', `<div class="err">${esc(err.message)}</div>`);
        const retry = el('<button class="btn sm">다시 시도</button>');
        retry.addEventListener('click', () => { row.remove(); handle([f]); });
        row.querySelector('.mact').appendChild(retry);
      }
    }
  }

  function showRow(f, err, onRetry) {
    const row = el(`<div class="m${err ? ' failed' : ''}">
      <div class="prev"></div>
      <div class="meta"><b>${esc(f.name)}</b>
        <small>${(f.size / 1048576).toFixed(1)} MB</small>
        ${err ? `<div class="err">${esc(err)}</div>` : '<div class="prog"><i></i></div>'}</div>
      <div class="mact"></div></div>`);
    if (err && onRetry) {
      const b = el('<button class="btn sm ghost">치우기</button>');
      b.addEventListener('click', () => row.remove());
      row.querySelector('.mact').appendChild(b);
    }
    mlist.appendChild(row);
    return row;
  }

  function reject(f) {
    if (!OK_TYPES.test(f.type)) return '이 형식은 올릴 수 없습니다. 사진은 JPG·PNG·WebP·AVIF·GIF, 영상은 MP4·WebM·MOV만 됩니다.';
    const cap = f.type.startsWith('video/') ? MAX.video : MAX.image;
    if (f.size > cap) return `파일이 너무 큽니다. ${f.type.startsWith('video/') ? '영상은 100MB' : '사진은 25MB'}까지 올릴 수 있습니다. (지금 ${(f.size / 1048576).toFixed(0)}MB)`;
    return null;
  }
}

/* 파일 하나를 ImageKit으로. 비밀 키는 서버에만 있고, 브라우저는 1회용 인증값만 받습니다. */
async function upload(file, onProgress) {
  const auth = await api('../api/upload-auth');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('fileName', file.name);
  fd.append('publicKey', auth.publicKey);
  fd.append('signature', auth.signature);
  fd.append('expire', String(auth.expire));
  fd.append('token', auth.token);
  fd.append('folder', auth.folder);
  fd.append('useUniqueFileName', 'true');

  const size = await dims(file);

  const res = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://upload.imagekit.io/api/v1/files/upload');
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    xhr.onload = () => {
      let b = {}; try { b = JSON.parse(xhr.responseText); } catch (e) {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(b);
      else reject(new Error(b.message || `올리지 못했습니다. (${xhr.status}) 잠시 후 다시 시도해 주세요.`));
    };
    xhr.onerror = () => reject(new Error('인터넷 연결이 끊겼습니다. 다시 시도해 주세요.'));
    xhr.ontimeout = () => reject(new Error('시간이 너무 오래 걸립니다. 다시 시도해 주세요.'));
    xhr.send(fd);
  });

  const isVideo = file.type.startsWith('video/');
  return {
    id: newId('m'),
    type: isVideo ? 'video' : 'image',
    src: res.url,
    poster: isVideo ? res.url + '/ik-thumbnail.jpg' : undefined,
    w: res.width || size.w || null,
    h: res.height || size.h || null,
    role: 'work'
  };
}

function dims(file) {
  return new Promise(res => {
    const url = URL.createObjectURL(file);
    const done = (w, h) => { URL.revokeObjectURL(url); res({ w: w || null, h: h || null }); };
    if (file.type.startsWith('video/')) {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => done(v.videoWidth, v.videoHeight);
      v.onerror = () => done();
      v.src = url;
    } else {
      const i = new Image();
      i.onload = () => done(i.naturalWidth, i.naturalHeight);
      i.onerror = () => done();
      i.src = url;
    }
  });
}

/* ───────────────────────── 화면: 전시 ───────────────────────── */

function viewExhibitions() {
  const items = live('exhibitions').slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  const v = render(`
    <div class="phead">
      <div><h1>전시</h1><p>연도와 장소, 서문, 전시 사진을 관리합니다.</p></div>
      <div class="actions"><a class="btn primary" href="#/works/new/exhibitions">전시 추가</a></div>
    </div>
    ${items.length ? `<table>
      <thead><tr><th class="thumb"></th><th>전시</th><th class="cat">장소</th><th>게시</th><th>수정일</th><th></th></tr></thead>
      <tbody>${items.map(it => {
        const m = (it.media || [])[it.cover || 0];
        return `<tr data-kind="exhibitions" data-id="${it.id}">
          <td class="thumb"><i style="${m ? `background-image:url('${esc(resolve(m.type === 'video' ? (m.poster || '') : m.src))}')` : ''}"></i></td>
          <td class="title"><a href="#/works/exhibitions/${encodeURIComponent(it.id)}">${esc(it.ko.title || '(제목 없음)')}</a>
            <small>${esc(it.year || '')}</small></td>
          <td class="num cat">${esc([it.ko.venue, it.ko.city].filter(Boolean).join(', '))}</td>
          <td><span class="pill ${it.published ? 'on' : 'off'}">${it.published ? '게시' : '비공개'}</span></td>
          <td class="num">${when(it.updated)}</td>
          <td class="right">
            <button class="btn sm ghost" data-row="toggle">${it.published ? '게시 취소' : '게시'}</button>
            <button class="btn sm ghost" data-row="del">삭제</button></td></tr>`;
      }).join('')}</tbody></table>` : '<p class="empty">등록된 전시가 없습니다.</p>'}
    ${saveBar('exhibitions')}`);
  bindRowActions(v);
  bindSaveBar(v, 'exhibitions', () => {});
}

/* ───────────────────────── 화면: 휴지통 ───────────────────────── */

function viewTrash() {
  const rows = [];
  Object.keys(KINDS).forEach(k => list(k).filter(i => i.deleted).forEach(i => rows.push(i)));
  const v = render(`
    <div class="phead"><div><h1>휴지통</h1>
      <p>되돌릴 수 있습니다. ImageKit에 올린 원본은 지워지지 않습니다.</p></div></div>
    ${rows.length ? `<table>
      <thead><tr><th>제목</th><th class="cat">분류</th><th>수정일</th><th></th></tr></thead>
      <tbody>${rows.map(it => `<tr data-kind="${it.kind}" data-id="${it.id}">
        <td class="title">${esc((it.ko && it.ko.title) || '(제목 없음)')}</td>
        <td class="num cat">${KINDS[it.kind].label}</td>
        <td class="num">${when(it.updated)}</td>
        <td class="right"><button class="btn sm" data-restore>되돌리기</button></td></tr>`).join('')}
      </tbody></table>
      <p style="margin-top:18px;font-size:13px;color:var(--dim2)">
        되돌린 뒤에는 각 목록에서 <b>홈페이지에 게시</b>를 눌러야 사이트에 반영됩니다.</p>`
      : '<p class="empty">휴지통이 비어 있습니다.</p>'}`);
  v.addEventListener('click', e => {
    if (!e.target.closest('[data-restore]')) return;
    const tr = e.target.closest('tr'), kind = tr.dataset.kind;
    const it = find(kind, tr.dataset.id);
    it.deleted = false; it.updated = nowISO();
    markDirty(kind); viewTrash();
  });
}

/* ───────────────────────── 화면: 미리보기 ───────────────────────── */

function viewPreview() {
  const pages = [['../index.html', '시작 화면'], ['../exhibitions.html', '전시'], ['../paintings.html', '회화'],
                 ['../videos.html', '영상'], ['../ink.html', '타투']];
  render(`
    <div class="phead"><div><h1>미리보기</h1>
      <p>게시된 내용이 보입니다. 임시저장한 내용은 게시해야 나타납니다.</p></div></div>
    <div class="pvbar">
      ${pages.map(([h, l], i) => `<button class="chip" data-p="${h}" aria-pressed="${i === 0}">${l}</button>`).join('')}
      <a class="btn sm ghost" id="newtab" href="../index.html" target="_blank" rel="noopener">새 창으로 ↗</a>
    </div>
    <iframe class="pvframe" id="pv" src="../index.html" title="미리보기"></iframe>`);
  $('#view').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    $('#view').querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#pv').src = b.dataset.p + '?t=' + Date.now();
    $('#newtab').href = b.dataset.p;
  });
}

/* ───────────────────────── 길 찾기 ───────────────────────── */

function route() {
  const h = location.hash.split('?')[0] || '#/';
  const p = h.replace(/^#\//, '').split('/').filter(Boolean);
  if (!p.length) return viewHome();
  if (p[0] === 'works' && p[1] === 'new') return viewEdit(p[2] || 'paintings', null);
  if (p[0] === 'works' && p.length === 3) return viewEdit(p[1], decodeURIComponent(p[2]));
  if (p[0] === 'works') return viewWorks();
  if (p[0] === 'exhibitions') return viewExhibitions();
  if (p[0] === 'trash') return viewTrash();
  if (p[0] === 'preview') return viewPreview();
  return viewHome();
}

async function loadStore() { S.store = await api('../api/content'); }

addEventListener('hashchange', route);
addEventListener('beforeunload', e => {
  if (Object.values(S.dirty).some(Boolean)) { e.preventDefault(); e.returnValue = ''; }
});

/* 서버(Cloudflare Pages Functions)가 붙어 있는지, 설정이 끝났는지 확인합니다 */
async function probe() {
  let r;
  try { r = await fetch('../api/health', { credentials: 'same-origin' }); }
  catch (e) { return { state: 'no-backend' }; }
  if (!r.ok && r.status !== 500) return { state: 'no-backend' };
  if (!(r.headers.get('content-type') || '').includes('json')) return { state: 'no-backend' };
  const d = await r.json().catch(() => null);
  if (!d) return { state: 'no-backend' };
  if (!d.ok) return { state: 'needs-config', missing: d.missing || [], kv: d.kv };
  return { state: 'ok', uploads: d.uploads !== false, missingUploads: d.missingUploads || [] };
}

function bootPanel(title, lines) {
  $('#boot').outerHTML = `<main class="main" style="max-width:620px;margin:0 auto">
    <div class="phead"><div><h1>${esc(title)}</h1></div></div>
    <div class="bar warn" style="display:block">${lines}</div>
  </main>`;
}

(async function boot() {
  const p = await probe();
  if (p.state === 'no-backend') {
    return bootPanel('아직 관리 서버가 연결되지 않았습니다', `
      <p style="margin:0 0 12px">지금 보고 계신 주소는 <b>파일만 내보내는 곳</b>이라 로그인과 저장을 처리할 서버가 없습니다.
      관리 화면은 Cloudflare Pages에 올린 뒤부터 열립니다.</p>
      <p style="margin:0 0 12px">저장소의 <b>DEPLOY.md</b> 에 순서가 적혀 있습니다. 설정이 끝나면
      <code>/api/health</code> 가 <code>{"ok":true}</code> 를 돌려주고, 이 화면에 로그인 창이 나옵니다.</p>
      <p style="margin:0"><a class="btn sm" href="../index.html">사이트로 돌아가기</a></p>`);
  }
  if (p.state === 'needs-config') {
    return bootPanel('설정이 조금 남았습니다', `
      <p style="margin:0 0 12px">서버는 붙었지만 로그인에 꼭 필요한 값이 아직 비어 있습니다.
      Cloudflare → Settings → Variables and Secrets 에 넣고 다시 배포해 주세요.
      (ImageKit 값은 없어도 들어올 수 있습니다. 사진 올리기만 안 됩니다.)</p>
      <p style="margin:0 0 12px"><b>${esc((p.missing || []).join(', ') || '없음')}</b>${p.kv ? '' : '<br>그리고 KV 바인딩 <b>STORE</b> 가 연결되어 있지 않습니다.'}</p>
      <p style="margin:0"><a class="btn sm" href="../index.html">사이트로 돌아가기</a></p>`);
  }
  S.uploads = p.uploads;
  S.missingUploads = p.missingUploads;
  try {
    const me = await api('../api/me');
    if (!me.user) { location.href = 'login.html'; return; }
    S.user = me.user;
    await loadStore();
  } catch (e) {
    $('#boot').textContent = '관리 화면을 불러오지 못했습니다: ' + e.message;
    return;
  }
  try { localStorage.setItem('ls-admin', '1'); } catch (e) {}   /* footer의 관리 링크를 드러내기 위한 표시 */
  $('#boot').remove();
  $('#app').hidden = false;
  $('#who').innerHTML = `${S.user.avatar ? `<img src="${esc(S.user.avatar)}" alt="">` : ''}<span>${esc(S.user.name)}</span>`;
  $('#logout').addEventListener('click', async () => {
    await api('../api/auth/logout', { method: 'POST' });
    try { localStorage.removeItem('ls-admin'); } catch (e) {}
    location.href = 'login.html';
  });
  route();
})();

})();

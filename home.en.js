/* 시작 화면의 영어 원고. 한국어는 index.html 안에 그대로 있고, 이 파일은 EN을 골랐을 때만 쓰입니다.
   왼쪽 따옴표 안의 글만 고치면 됩니다. 순서는 화면에 나오는 순서와 같습니다. */

window.EN_STRINGS = {
  /* 화면에 뜨는 짧은 말 */
  stageWord: 'Capture',          /* 작품을 펼쳤을 때 "Capture I · 2 / 5" */
  putBack:   'Put back on the shelf'
};

window.applyEN = function () {
  const q  = (s) => document.querySelector(s);
  const qa = (s) => [...document.querySelectorAll(s)];
  const put = (el, t) => { if (el && t != null) el.textContent = t; };

  /* 두 번째 섹션 — 해독 */
  put(q('.split .srk'), 'HAEDOK');
  put(q('.roofstage'), null);
  const roof = q('.roof img');
  if (roof) roof.alt = 'Line drawing of a bell pavilion. Below the middle of the columns it fades into the background.';
  const hero = q('.hero');
  if (hero) hero.setAttribute('aria-label', 'Lee Soyoon — Antidote. A film of a falling drop of water.');

  /* 두 번째 섹션 — 글 */
  put(q('.intro h2'), 'Between drawing the poison out and reading what it was');
  const ip = qa('.intro p');
  put(ip[0], 'Feelings held down for a long time do not disappear. They pool somewhere in the body. An antidote is two things at once: letting them run out (Detox), and slowly reading what they were (Decoding).');
  put(ip[1], 'Facing them, twisting them, reading them again — carried into painting and drawing, video and pattern. The works below are arranged along the stages of that feeling.');
  const dup = q('.intro p.en'); if (dup) dup.style.display = 'none';
  put(q('.intro p.note'), 'Sample text · to be replaced with the artist’s own');

  /* 세 번째 섹션 — 포착 */
  put(q('.process .kicker'), 'The process — along the stages of a feeling');
  const h2 = q('.process h2.step');
  if (h2) { const num = h2.querySelector('.num'); h2.textContent = 'Capture'; if (num) h2.prepend(num); }
  put(q('.process header p:not(.kicker)'), 'Holding the moment a feeling first surfaces. Works that look at it instead of turning away.');

  const roman = ['I', 'II', 'III'];
  qa('.stagehd').forEach((h, i) => {
    const num = h.querySelector('.en');
    h.textContent = 'Capture ' + (roman[i] || i + 1);
    if (num) h.prepend(num);
  });

  qa('.hint').forEach(el => put(el, 'Hover a slot to open it, or click to see that work on its own.'));
  qa('.shelfcap').forEach(cap => {
    const s = cap.querySelectorAll('span');
    put(s[0], 'Pick a work from the shelf');
    put(s[1], (s[1] ? s[1].textContent.replace(/[^0-9]/g, '') : '5') + ' works');
  });

  qa('.shelf .book').forEach(b => {
    b.dataset.meta = 'Year · Medium · Size';
    b.dataset.desc = 'This is where the description goes. Replace it with the artist’s text.';
    /* 자리 표시용 제목만 영어로 바꾸고, 실제 작품 제목은 그대로 둡니다 */
    const t = b.dataset.title || '';
    let en = null;
    let m = t.match(/^작품 이미지 자리 (\d+)$/);        if (m) en = 'Work image ' + m[1];
    m = t.match(/^포착 (\d+) — 작품 (\d+)$/);          if (m) en = 'Capture ' + (roman[m[1] - 1] || m[1]) + ' — work ' + m[2];
    if (en) {
      b.dataset.title = en;
      const img = b.querySelector('img'); if (img) img.alt = en;
      const sp = b.querySelector('.spine'); const n = sp && sp.querySelector('b');
      if (sp) { sp.textContent = en; if (n) sp.prepend(n); }
    }
  });
  qa('.shelf').forEach((s, i) =>
    s.setAttribute('aria-label', 'Capture ' + (roman[i] || i + 1) + ' — 5 works'));

  const nx = q('.next');
  if (nx) { const s = nx.querySelectorAll('span');
    put(s[0], 'II Twisting · Fracture'); put(s[1], 'continues in the next section'); }

  /* 연락처 */
  put(q('.contact p'), 'Contact details go here. To be replaced with the artist’s own.');
};

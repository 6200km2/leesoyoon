/* 이소윤 포트폴리오 — Worker (정적 파일 + 관리자 API)
 *
 * public/ 안의 파일을 그대로 내보내고, /api/* 요청만 이 코드가 처리합니다.
 * 사이트와 같은 주소에서 돌아가므로 로그인 쿠키가 자사 쿠키로 취급됩니다.
 *
 * 필요한 환경변수 (Cloudflare 대시보드 → Settings → Variables and Secrets, 전부 Secret):
 *   GITHUB_CLIENT_ID      GitHub OAuth App의 Client ID
 *   GITHUB_CLIENT_SECRET  같은 앱의 Client Secret
 *   ADMIN_LOGINS          접근을 허용할 GitHub 아이디, 쉼표로 구분. 예) soyoon,6200km2
 *   SESSION_SECRET        아무 긴 임의 문자열 (로그인 쿠키 서명용)
 *   REPO_OWNER            저장소 소유자. 예) 6200km2
 *   REPO_NAME             저장소 이름.   예) leesoyoon
 *   REPO_BRANCH           배포 대상 가지. 예) main
 *   IMAGEKIT_PUBLIC_KEY   ImageKit Public Key
 *   IMAGEKIT_PRIVATE_KEY  ImageKit Private Key   ← 절대 브라우저로 내보내지 않습니다
 *   IMAGEKIT_URL_ENDPOINT 예) https://ik.imagekit.io/xxxxxx
 *   IMAGEKIT_FOLDER       이 사이트가 쓸 폴더. 예) leesoyoon  (다른 폴더는 건드리지 않습니다)
 *
 * KV 바인딩 STORE 와 정적 파일 바인딩 ASSETS 는 wrangler.toml 에 적혀 있습니다.
 */

const KINDS = ['exhibitions', 'paintings', 'videos', 'ink', 'drawings'];

/* 로그인과 저장에 꼭 있어야 하는 것 */
const CORE = ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'ADMIN_LOGINS', 'SESSION_SECRET',
              'REPO_OWNER', 'REPO_NAME', 'REPO_BRANCH'];
/* 사진·영상 업로드에만 쓰이는 것. 없어도 관리 화면에는 들어갈 수 있습니다. */
const UPLOAD = ['IMAGEKIT_PUBLIC_KEY', 'IMAGEKIT_PRIVATE_KEY', 'IMAGEKIT_URL_ENDPOINT'];

/* 저장소 안에서 작품 자료가 있는 곳. 정적 파일이 public/ 아래로 옮겨졌으므로 여기도 같이 따라갑니다. */
const CONTENT_DIR = 'public/content';
const SESSION_HOURS = 12;
const COOKIE = 'ls_session';

/* ─────────────────────────── 작은 도구들 ─────────────────────────── */

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, headers)
  });

const fail = (status, code, message) => json({ error: code, message }, status);

function cookies(req) {
  const out = {};
  (req.headers.get('cookie') || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function setCookie(name, value, maxAge) {
  const bits = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax'];
  bits.push(`Max-Age=${maxAge}`);
  return bits.join('; ');
}

const enc = new TextEncoder();

async function hmac(secret, data, hash = 'SHA-256') {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const rid = () => crypto.randomUUID().replace(/-/g, '');

/* 타이밍 차이를 남기지 않는 비교 */
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/* ─────────────────────────── 세션 ─────────────────────────── */

async function newSession(env, user, token) {
  const id = rid();
  const exp = Date.now() + SESSION_HOURS * 3600e3;
  await env.STORE.put('sess:' + id, JSON.stringify({ login: user.login, name: user.name || user.login, avatar: user.avatar_url, token, exp }),
    { expirationTtl: SESSION_HOURS * 3600 });
  const sig = await hmac(env.SESSION_SECRET, id);
  return { value: id + '.' + sig, exp };
}

/* 쿠키를 검증하고 세션을 돌려줍니다. 없거나 만료면 null. */
async function readSession(env, req) {
  const raw = cookies(req)[COOKIE];
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  if (dot < 1) return null;
  const id = raw.slice(0, dot), sig = raw.slice(dot + 1);
  if (!same(sig, await hmac(env.SESSION_SECRET, id))) return null;   /* 위조된 쿠키 */
  const body = await env.STORE.get('sess:' + id);
  if (!body) return null;                                            /* 로그아웃했거나 만료 */
  const s = JSON.parse(body);
  if (!s.exp || s.exp < Date.now()) { await env.STORE.delete('sess:' + id); return null; }
  s.id = id;
  return s;
}

function allowed(env, login) {
  return String(env.ADMIN_LOGINS || '')
    .split(',').map(x => x.trim().toLowerCase()).filter(Boolean)
    .includes(String(login).toLowerCase());
}

/* 모든 쓰기 경로는 이걸 먼저 지납니다. 화면을 감추는 것으로 끝내지 않습니다. */
async function requireAdmin(env, req) {
  const s = await readSession(env, req);
  if (!s) throw fail(401, 'unauthenticated', '로그인이 필요합니다.');
  if (!allowed(env, s.login)) throw fail(403, 'forbidden', '이 계정은 관리자로 등록되어 있지 않습니다.');
  return s;
}

/* ─────────────────────────── GitHub ─────────────────────────── */

function gh(env, session, path, init = {}) {
  const token = (session && session.token) || env.GITHUB_TOKEN;
  return fetch('https://api.github.com' + path, Object.assign({}, init, {
    headers: Object.assign({
      authorization: 'Bearer ' + token,
      accept: 'application/vnd.github+json',
      'user-agent': 'leesoyoon-admin',
      'content-type': 'application/json'
    }, init.headers || {})
  }));
}

const b64encode = str => {
  const bytes = enc.encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};

const b64decode = b64 => {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
};

async function readPublished(env, session, kind) {
  const p = `/repos/${env.REPO_OWNER}/${env.REPO_NAME}/contents/${CONTENT_DIR}/${kind}.json?ref=${env.REPO_BRANCH}`;
  const r = await gh(env, session, p);
  if (r.status === 404) return { data: { kind, rev: 0, updated: null, items: [] }, sha: null };
  if (!r.ok) throw fail(502, 'github_read_failed', `GitHub에서 ${kind} 자료를 읽지 못했습니다. (${r.status})`);
  const meta = await r.json();
  return { data: JSON.parse(b64decode(meta.content)), sha: meta.sha };
}

async function writePublished(env, session, kind, data, sha, message) {
  const body = {
    message,
    content: b64encode(JSON.stringify(data, null, 1) + '\n'),
    branch: env.REPO_BRANCH
  };
  if (sha) body.sha = sha;
  const r = await gh(env, session, `/repos/${env.REPO_OWNER}/${env.REPO_NAME}/contents/${CONTENT_DIR}/${kind}.json`, {
    method: 'PUT', body: JSON.stringify(body)
  });
  if (r.status === 409 || r.status === 422) {
    throw fail(409, 'conflict', '다른 곳에서 먼저 저장된 내용이 있습니다. 화면을 새로 고친 뒤 다시 저장해 주세요.');
  }
  if (!r.ok) throw fail(502, 'github_write_failed', `GitHub에 저장하지 못했습니다. (${r.status})`);
  const out = await r.json();
  return out.content.sha;
}

/* ─────────────────────────── 자료 검사 ─────────────────────────── */

/* 이 사이트의 파일만 받습니다. 저장소 안의 상대 경로이거나, 우리 ImageKit 폴더의 주소여야 합니다. */
function checkSrc(env, src) {
  if (typeof src !== 'string' || !src) return false;
  if (/^(https?:)?\/\//i.test(src)) {
    const base = String(env.IMAGEKIT_URL_ENDPOINT || '').replace(/\/+$/, '');
    const folder = '/' + String(env.IMAGEKIT_FOLDER || '').replace(/^\/+|\/+$/g, '');
    return !!base && src.startsWith(base + (folder === '/' ? '' : folder) + '/');
  }
  return !src.startsWith('/') && !src.includes('..') && !src.includes(':');
}

function validate(env, kind, data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.items))
    throw fail(400, 'bad_payload', '자료 형식이 올바르지 않습니다.');
  if (data.items.length > 500) throw fail(400, 'too_many', '항목이 너무 많습니다.');
  const ids = new Set();
  for (const it of data.items) {
    if (!it.id || typeof it.id !== 'string') throw fail(400, 'bad_item', '아이디가 없는 항목이 있습니다.');
    if (ids.has(it.id)) throw fail(400, 'dup_id', `아이디가 겹칩니다: ${it.id}`);
    ids.add(it.id);
    it.kind = kind;
    it.published = !!it.published;
    it.deleted = !!it.deleted;
    const media = Array.isArray(it.media) ? it.media : (it.media = []);
    for (const m of media) {
      if (!checkSrc(env, m.src))
        throw fail(400, 'bad_src', `이 사이트의 파일이 아닙니다: ${String(m.src).slice(0, 80)}`);
      if (m.poster && !checkSrc(env, m.poster))
        throw fail(400, 'bad_src', `이 사이트의 파일이 아닙니다: ${String(m.poster).slice(0, 80)}`);
    }
    if (typeof it.cover !== 'number' || it.cover < 0 || it.cover >= Math.max(1, media.length)) it.cover = 0;
  }
  data.kind = kind;
  return data;
}

/* ─────────────────────────── 라우팅 ─────────────────────────── */

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const seg = path ? path.split('/') : [];
  const method = request.method.toUpperCase();

  try {
    /* ── 상태 확인 ── */
    if (path === 'health') {
      const missing = CORE.filter(k => !env[k]);
      const missingUploads = UPLOAD.filter(k => !env[k]);
      return json({
        ok: missing.length === 0 && !!env.STORE,
        missing,
        uploads: missingUploads.length === 0,
        missingUploads,
        kv: !!env.STORE
      });
    }

    /* ── 로그인 시작 ── */
    if (path === 'auth/login') {
      if (!env.GITHUB_CLIENT_ID) return fail(500, 'not_configured', '아직 GitHub 로그인 설정이 끝나지 않았습니다.');
      const state = rid();
      const next = url.searchParams.get('next') || '/admin/';
      await env.STORE.put('state:' + state, next, { expirationTtl: 600 });
      const auth = new URL('https://github.com/login/oauth/authorize');
      auth.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
      auth.searchParams.set('redirect_uri', url.origin + '/api/auth/callback');
      auth.searchParams.set('scope', 'repo');
      auth.searchParams.set('state', state);
      return Response.redirect(auth.toString(), 302);
    }

    /* ── 로그인 완료 ── */
    if (path === 'auth/callback') {
      const code = url.searchParams.get('code'), state = url.searchParams.get('state');
      if (!code || !state) return Response.redirect(url.origin + '/admin/login.html?e=missing', 302);
      const next = await env.STORE.get('state:' + state);
      if (next === null) return Response.redirect(url.origin + '/admin/login.html?e=state', 302);
      await env.STORE.delete('state:' + state);

      const tr = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET,
          code, redirect_uri: url.origin + '/api/auth/callback'
        })
      });
      const tok = await tr.json().catch(() => ({}));
      if (!tok.access_token) return Response.redirect(url.origin + '/admin/login.html?e=token', 302);

      const ur = await fetch('https://api.github.com/user', {
        headers: { authorization: 'Bearer ' + tok.access_token, accept: 'application/vnd.github+json', 'user-agent': 'leesoyoon-admin' }
      });
      const user = await ur.json().catch(() => ({}));
      if (!user.login) return Response.redirect(url.origin + '/admin/login.html?e=user', 302);
      /* 허용 목록에 없으면 세션을 만들지 않습니다 */
      if (!allowed(env, user.login)) return Response.redirect(url.origin + '/admin/login.html?e=denied', 302);

      const s = await newSession(env, user, tok.access_token);
      return new Response(null, {
        status: 302,
        headers: { location: url.origin + next, 'set-cookie': setCookie(COOKIE, s.value, SESSION_HOURS * 3600) }
      });
    }

    /* ── 로그아웃 ── */
    if (path === 'auth/logout' && method === 'POST') {
      const s = await readSession(env, request);
      if (s) await env.STORE.delete('sess:' + s.id);          /* 서버에서도 지웁니다 */
      return json({ ok: true }, 200, { 'set-cookie': setCookie(COOKIE, '', 0) });
    }

    /* ── 지금 누구인가 ── */
    if (path === 'me') {
      const s = await readSession(env, request);
      if (!s || !allowed(env, s.login)) return json({ user: null });
      return json({ user: { login: s.login, name: s.name, avatar: s.avatar }, expires: s.exp });
    }

    /* ── ImageKit 업로드 인증값 ── */
    if (path === 'upload-auth') {
      const s = await requireAdmin(env, request);
      if (!env.IMAGEKIT_PRIVATE_KEY) return fail(500, 'not_configured', 'ImageKit 설정이 아직 끝나지 않았습니다.');
      const token = rid();
      const expire = Math.floor(Date.now() / 1000) + 600;      /* 10분 */
      /* ImageKit은 private key로 만든 token+expire의 HMAC-SHA1(소문자 16진수)을 받습니다 */
      const signature = await hmac(env.IMAGEKIT_PRIVATE_KEY, token + expire, 'SHA-1');
      return json({
        token, expire, signature,
        publicKey: env.IMAGEKIT_PUBLIC_KEY,
        urlEndpoint: String(env.IMAGEKIT_URL_ENDPOINT || '').replace(/\/+$/, ''),
        folder: '/' + String(env.IMAGEKIT_FOLDER || 'leesoyoon').replace(/^\/+|\/+$/g, ''),
        by: s.login
      });
    }

    /* ── 전체 목록 (관리자 홈과 작품 목록용) ── */
    if (path === 'content' && method === 'GET') {
      const s = await requireAdmin(env, request);
      const out = {};
      for (const kind of KINDS) {
        const { data, sha } = await readPublished(env, s, kind);
        const draftRaw = await env.STORE.get('draft:' + kind);
        const draft = draftRaw ? JSON.parse(draftRaw) : null;
        out[kind] = {
          sha,
          rev: data.rev || 0,
          items: (draft ? draft.data.items : data.items) || [],
          hasDraft: !!draft,
          draftAt: draft ? draft.at : null,
          draftBy: draft ? draft.by : null,
          stale: !!(draft && draft.baseSha !== sha)
        };
      }
      return json(out);
    }

    /* ── 한 모음 읽기 ── */
    if (seg[0] === 'content' && seg.length === 2 && method === 'GET') {
      const s = await requireAdmin(env, request);
      const kind = seg[1];
      if (!KINDS.includes(kind)) return fail(404, 'unknown_kind', '없는 분류입니다.');
      const { data, sha } = await readPublished(env, s, kind);
      const draftRaw = await env.STORE.get('draft:' + kind);
      const draft = draftRaw ? JSON.parse(draftRaw) : null;
      return json({ kind, sha, published: data, draft: draft ? draft.data : null,
                    draftAt: draft ? draft.at : null, draftBy: draft ? draft.by : null,
                    stale: !!(draft && draft.baseSha !== sha) });
    }

    /* ── 임시저장 (공개 저장소에 올라가지 않습니다) ── */
    if (seg[0] === 'content' && seg.length === 2 && method === 'PUT') {
      const s = await requireAdmin(env, request);
      const kind = seg[1];
      if (!KINDS.includes(kind)) return fail(404, 'unknown_kind', '없는 분류입니다.');
      const body = await request.json().catch(() => null);
      const data = validate(env, kind, body && body.data);
      const { sha } = await readPublished(env, s, kind);
      const at = new Date().toISOString();
      await env.STORE.put('draft:' + kind, JSON.stringify({ data, baseSha: body.sha || sha, at, by: s.login }));
      return json({ ok: true, saved: 'draft', at, by: s.login, stale: (body.sha || sha) !== sha });
    }

    /* ── 임시저장 버리기 ── */
    if (seg[0] === 'content' && seg[2] === 'draft' && method === 'DELETE') {
      await requireAdmin(env, request);
      if (!KINDS.includes(seg[1])) return fail(404, 'unknown_kind', '없는 분류입니다.');
      await env.STORE.delete('draft:' + seg[1]);
      return json({ ok: true });
    }

    /* ── 게시: 저장소에 커밋 → 사이트에 반영 ── */
    if (seg[0] === 'content' && seg[2] === 'publish' && method === 'POST') {
      const s = await requireAdmin(env, request);
      const kind = seg[1];
      if (!KINDS.includes(kind)) return fail(404, 'unknown_kind', '없는 분류입니다.');
      const body = await request.json().catch(() => ({}));

      let data = body.data;
      if (!data) {
        const draftRaw = await env.STORE.get('draft:' + kind);
        if (!draftRaw) return fail(400, 'nothing_to_publish', '게시할 내용이 없습니다.');
        data = JSON.parse(draftRaw).data;
      }
      data = validate(env, kind, data);

      const { data: live, sha } = await readPublished(env, s, kind);
      /* 내가 보고 있던 것과 저장소가 다르면 조용히 덮어쓰지 않습니다 */
      if (body.sha !== undefined && body.sha !== null && body.sha !== sha)
        return fail(409, 'conflict', '다른 곳에서 먼저 저장된 내용이 있습니다. 화면을 새로 고친 뒤 다시 게시해 주세요.');

      data.rev = (live.rev || 0) + 1;
      data.updated = new Date().toISOString();
      const newSha = await writePublished(env, s, kind, data, sha,
        `${kind} 업데이트 (관리자: ${s.login})`);
      await env.STORE.delete('draft:' + kind);
      return json({ ok: true, rev: data.rev, sha: newSha, updated: data.updated });
    }

    return fail(404, 'not_found', '없는 주소입니다.');

  } catch (e) {
    if (e instanceof Response) return e;
    return fail(500, 'server_error', '서버에서 문제가 생겼습니다: ' + (e && e.message ? e.message : String(e)));
  }
}

/* 정적 파일이 아닌 요청만 여기로 옵니다. /api/* 는 우리가 처리하고, 나머지는 파일로 돌려보냅니다. */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return handleApi(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};

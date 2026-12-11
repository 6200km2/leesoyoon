# 관리자 기능을 켜는 법

이 저장소는 **Cloudflare Worker** 하나로 돌아갑니다.

- `public/` — 사람들이 보는 사이트 파일 전부
- `worker/index.js` — `/api/*` 를 처리하는 서버 코드 (로그인, 업로드 인증, 저장·게시)
- `wrangler.toml` — 위 둘을 어떻게 올릴지 적어 둔 설정

Cloudflare가 `public/` 은 그냥 파일로 내보내고, `/api/` 로 들어오는 요청만 `worker/index.js` 로 넘깁니다.
사이트와 서버가 같은 주소에 있어서 로그인 쿠키가 막히지 않습니다.

비밀 키는 전부 Cloudflare 대시보드에만 넣습니다. 저장소에는 넣지 않습니다.

---

## 1. KV 저장 공간 만들기 (제일 먼저)

로그인 세션과 **임시저장**이 들어갈 곳입니다. 공개 저장소에는 올라가지 않습니다.

1. Cloudflare 대시보드 → **Storage & Databases → KV → Create Instance**
2. 이름은 `leesoyoon-admin`
3. 만들고 나면 **Namespace ID** 라는 긴 글자가 나옵니다. 복사해 둡니다.
4. 저장소의 `wrangler.toml` 을 열어 `PUT_YOUR_KV_NAMESPACE_ID_HERE` 자리에 붙여 넣고 저장합니다.

이 ID는 비밀 키가 아니라 식별 번호라서 저장소에 있어도 괜찮습니다.

## 2. 배포 설정 확인

Worker → **Settings → Build** 에서:

| 항목 | 값 |
|---|---|
| Build command | 비움 |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |

1번을 커밋하면 자동으로 다시 배포됩니다. 성공하면 `무언가.workers.dev` 주소로 사이트가 열립니다.

## 3. 작가님 GitHub 계정

1. 소윤 작가가 <https://github.com/signup> 에서 계정을 만듭니다.
2. 아이디를 받아 저장소 **Settings → Collaborators** 에서 **Write** 권한으로 초대합니다.

작가님이 GitHub에 직접 들어가실 일은 없습니다. 로그인에만 쓰입니다.

## 4. GitHub 로그인 앱 만들기

1. <https://github.com/settings/developers> → **New OAuth App**
2. Application name: `이소윤 작품 관리`
   Homepage URL: `https://<사이트주소>`
   Authorization callback URL: `https://<사이트주소>/api/auth/callback`
3. **Client ID** 를 적어 두고 **Generate a new client secret** 으로 비밀값을 만듭니다.

## 5. ImageKit 준비

1. <https://imagekit.io> 가입 후 **Developer → API Keys** 에서
   Public Key, Private Key, URL Endpoint 를 확인합니다.
2. Media Library 에 `leesoyoon` 폴더를 하나 만듭니다.

무료 플랜 기준 사진 25MB, 영상 100MB 까지 올라갑니다. 관리자 화면이 미리 확인해서 안내합니다.

## 6. 환경변수 넣기

Worker → **Settings → Variables and Secrets** 에서 아래를 넣습니다. 모두 **Secret** 으로 넣습니다.

| 이름 | 값 |
|---|---|
| `GITHUB_CLIENT_ID` | 4단계의 Client ID |
| `GITHUB_CLIENT_SECRET` | 4단계의 Client Secret |
| `ADMIN_LOGINS` | 허용할 GitHub 아이디, 쉼표로 구분. 예 `6200km2,soyoonlee` |
| `SESSION_SECRET` | 아무 긴 임의 문자열 (40자 이상 권장) |
| `REPO_OWNER` | `6200km2` |
| `REPO_NAME` | `leesoyoon` |
| `REPO_BRANCH` | `main` |
| `IMAGEKIT_PUBLIC_KEY` | ImageKit Public Key |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit Private Key |
| `IMAGEKIT_URL_ENDPOINT` | 예 `https://ik.imagekit.io/abcd1234` |
| `IMAGEKIT_FOLDER` | `leesoyoon` |

넣은 뒤 **Deployments → Retry** 로 한 번 다시 배포합니다.

## 7. 확인

1. `https://<사이트주소>/api/health` 를 엽니다.
   `{"ok":true,"missing":[],"kv":true}` 가 나오면 끝난 것입니다.
   `missing` 에 이름이 남아 있으면 그 환경변수가 빠진 것입니다.
2. `https://<사이트주소>/admin/` 을 엽니다. 로그인 화면이 나옵니다.

설정이 덜 됐으면 관리 화면이 무엇이 비었는지 직접 알려줍니다.

---

## 작가님께 안내할 사용법

1. `https://<사이트주소>/admin/` 에 들어가 **GitHub 계정으로 로그인** 을 누릅니다.
   (사이트 맨 아래 오른쪽 구석의 작은 **관리** 링크로도 들어갈 수 있습니다. 로그인한 사람에게만 보입니다.)
2. **작품 추가** 를 누르고 분류(회화 · 드로잉 · 영상 · 타투 도안)를 고릅니다.
3. 사진이나 영상을 끌어다 놓습니다. 여러 개를 한 번에 올려도 됩니다.
   - **대표로** 를 눌러 목록에 나올 화면을 정합니다.
   - **↑ ↓** 로 순서를 바꿉니다.
   - 타투는 각 파일을 **도안** 과 **활용 예시** 로 나눌 수 있습니다.
4. 한국어와 English 제목·설명을 적습니다.
5. **홈페이지에 공개하기** 를 켭니다.
6. **임시저장** 은 혼자만 보는 보관입니다. **홈페이지에 게시** 를 눌러야 사이트에 올라갑니다.
7. 게시하면 "저장 완료 → 홈페이지 반영 중 → 반영되었습니다" 가 차례로 뜹니다. 보통 1분 안쪽입니다.

삭제는 **휴지통** 으로 갑니다. 되돌릴 수 있고, ImageKit에 올린 원본은 지워지지 않습니다.

---

## 작업 분담이 섞이지 않는 이유

- 디자인과 기능은 `public/*.html`, `public/shell.css`, `public/shell.js`, `public/content.js` 에 있습니다.
- 작가님이 등록한 내용은 `public/content/*.json` 에만 들어갑니다.
- 서로 다른 파일이라 디자인을 고쳐 배포해도 등록된 작품이 지워지지 않습니다.
- 같은 파일을 동시에 고치면 게시할 때 **충돌 안내**가 뜨고, 조용히 덮어쓰지 않습니다.

디자인 작업 전에는 `git pull` 로 작가님이 등록한 최신 `public/content/` 를 먼저 받아 두시면 됩니다.

---

## 알아두실 점

- 관리자 화면에서 삭제해도 ImageKit의 원본 파일은 남습니다. 저장 용량을 비우려면
  ImageKit 대시보드에서 직접 지우셔야 합니다. 사이트에서 아직 쓰는 파일을 실수로
  지우는 일을 막기 위해 일부러 이렇게 두었습니다.
- 로그인은 12시간이 지나면 자동으로 풀립니다.
- `ADMIN_LOGINS` 에 없는 GitHub 계정은 서버에서 막습니다. 주소를 직접 입력해도 들어올 수 없습니다.
- `assets-src/` 와 `README.md`, `DEPLOY.md` 는 `public/` 밖에 있어서 사이트로 나가지 않습니다.

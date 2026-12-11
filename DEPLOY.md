# 관리자 기능을 켜는 법

이 사이트는 정적 파일 + 작은 서버 함수로 되어 있습니다.
서버 함수(`functions/api/[[route]].js`)는 **Cloudflare Pages**에서 돌아갑니다.
GitHub Pages는 서버 함수를 실행할 수 없어서, 관리자 기능을 쓰려면 Cloudflare Pages로 서비스해야 합니다.

아래 순서대로 하시면 됩니다. 비밀 키는 전부 Cloudflare 대시보드에만 넣고,
저장소나 브라우저 코드에는 넣지 않습니다.

---

## 1. 작가님 GitHub 계정

1. 소윤 작가가 <https://github.com/signup> 에서 계정을 만듭니다.
2. 아이디를 받아 `Settings → Collaborators` 에서 이 저장소에 **Write** 권한으로 초대합니다.

작가님이 GitHub에 직접 들어가실 일은 없습니다. 로그인에만 쓰입니다.

## 2. Cloudflare Pages 연결

1. <https://dash.cloudflare.com> → **Workers & Pages → Create → Pages → Connect to Git**
2. 저장소 `6200km2/leesoyoon`, 가지 `main` 선택
3. 빌드 설정: **Framework preset** 없음, **Build command** 비움, **Output directory** `/`
4. 배포가 끝나면 `https://<프로젝트이름>.pages.dev` 주소가 생깁니다.

## 3. 저장 공간(KV) 만들기

1. **Workers & Pages → KV → Create namespace**, 이름은 `leesoyoon-admin`
2. Pages 프로젝트 → **Settings → Bindings → Add → KV namespace**
   - Variable name: `STORE`
   - KV namespace: 방금 만든 것
   - Production 과 Preview 양쪽에 모두 추가합니다.

이 공간에는 로그인 세션과 **임시저장**이 들어갑니다. 공개 저장소에는 올라가지 않습니다.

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
3. (선택) **Users** 에서 작가님을 추가하면 작가님도 ImageKit 대시보드를 볼 수 있습니다.
   관리자 화면에서 올리고 지우는 데는 필요 없습니다.

무료 플랜 기준: 사진 25MB, 영상 100MB 까지 올라갑니다. 관리자 화면이 미리 확인해서 안내합니다.

## 6. 환경변수 넣기

Pages 프로젝트 → **Settings → Variables and Secrets** 에서 아래를 넣습니다.
모두 **Secret** 으로 넣고, Production 과 Preview 양쪽에 넣습니다.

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

넣은 뒤 **Deployments → 맨 위 → Retry deployment** 로 한 번 다시 배포합니다.

## 7. 확인

1. `https://<사이트주소>/api/health` 를 엽니다.
   `{"ok":true,"missing":[],"kv":true}` 가 나오면 설정이 끝난 것입니다.
   `missing` 에 이름이 남아 있으면 그 환경변수가 빠진 것입니다.
2. `https://<사이트주소>/admin/` 을 엽니다. 로그인 화면이 나옵니다.
3. GitHub으로 로그인하면 관리 화면이 열립니다.

---

## 작가님께 안내할 사용법

1. `https://<사이트주소>/admin/` 에 들어가 **GitHub 계정으로 로그인** 을 누릅니다.
2. **작품 추가** 를 누르고 분류(회화 · 드로잉 · 영상 · 타투 도안)를 고릅니다.
3. 사진이나 영상을 끌어다 놓습니다. 여러 개를 한 번에 올려도 됩니다.
   - 올린 뒤 **대표로** 를 눌러 목록에 나올 화면을 정합니다.
   - **↑ ↓** 로 순서를 바꿉니다.
   - 타투는 각 파일을 **도안** 과 **활용 예시** 로 나눌 수 있습니다.
4. 한국어와 English 제목·설명을 적습니다.
5. **홈페이지에 공개하기** 를 켭니다.
6. **임시저장** 은 혼자만 보는 보관입니다. **홈페이지에 게시** 를 눌러야 사이트에 올라갑니다.
7. 게시하면 "저장 완료 → 홈페이지 반영 중 → 반영되었습니다" 가 차례로 뜹니다. 보통 1분 안쪽입니다.

삭제는 **휴지통** 으로 갑니다. 되돌릴 수 있고, ImageKit에 올린 원본은 지워지지 않습니다.

---

## 작업 분담이 섞이지 않는 이유

- 디자인과 기능은 `*.html`, `shell.css`, `shell.js`, `content.js` 에 있습니다.
- 작가님이 등록한 내용은 `content/*.json` 에만 들어갑니다.
- 서로 다른 파일이라 디자인을 고쳐 배포해도 등록된 작품이 지워지지 않습니다.
- 같은 파일을 동시에 고치면 게시할 때 **충돌 안내**가 뜨고, 조용히 덮어쓰지 않습니다.

디자인 작업을 할 때는 `git pull` 을 먼저 해서 작가님이 등록한 최신 `content/` 를 받아 두시면 됩니다.

---

## 알아두실 점

- 관리자 화면에서 삭제해도 ImageKit의 원본 파일은 남습니다. 저장 용량을 비우려면
  ImageKit 대시보드에서 직접 지우셔야 합니다. 사이트에서 아직 쓰는 파일을 실수로
  지우는 일을 막기 위해 일부러 이렇게 두었습니다.
- 로그인은 12시간이 지나면 자동으로 풀립니다.
- `ADMIN_LOGINS` 에 없는 GitHub 계정은 로그인 화면에서 막힙니다. 서버에서 막는 것이라
  주소를 직접 입력해도 들어올 수 없습니다.

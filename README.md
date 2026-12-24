# DemoShop

로그인한 고객이 노트북·휴대폰·PC부품을 검색하고 주문할 수 있는 로컬 데모입니다. 직원은 별도 관리자 화면에서 주문을 처리합니다. 결제나 배송은 발생하지 않습니다.

## 실행 방법

macOS에서 Node.js 26.13.1, npm 11.20.0으로 검증했습니다. 처음 설치할 때 아래 명령을 프로젝트 루트에서 실행하세요. **기존 환경 파일이 있으면 유지하세요. 시드는 기존 고객·직원·상품·주문·장바구니 데이터를 전부 지웁니다.**

```sh
npm install
test -f .env || sed "s/SESSION_SECRET=/SESSION_SECRET=$(openssl rand -hex 32)/" .env.example > .env
npm run db:migrate
npm run db:seed
npm run dev
```

이미 설치와 시드가 끝난 작업 폴더에서는 `npm run dev`만 실행하면 됩니다. [고객 로그인](http://localhost:3000/login) 또는 [관리자 로그인](http://localhost:3000/admin/login)으로 접속하세요. 신규 고객은 [회원가입](http://localhost:3000/signup) 후 로그인합니다.

- `.env.example`의 `DATABASE_URL="file:./shop.db"`는 `prisma/shop.db`를 가리킵니다. `SESSION_SECRET`에는 32바이트 이상의 무작위 값을 사용합니다. 환경 파일과 SQLite 파일은 Git에서 제외했습니다.
- `npm run db:migrate`는 `prisma migrate dev --skip-seed`로 테이블을 만들고 클라이언트를 생성합니다. 시드 실행 시점을 분리했습니다.
- Prisma 6의 시드 명령은 `npx prisma db seed`입니다. `prisma.config.ts`에서 `tsx prisma/seed.ts`를 지정했습니다. 시드는 입력 검증과 해시 생성을 마친 후 삭제와 삽입을 한 트랜잭션으로 처리합니다. `NODE_ENV=production`에서는 거부합니다. 재실행하면 자동 증가 ID는 달라질 수 있습니다.
- 개발 환경에서 Turbopack의 FSEvent 시작 오류와 Webpack 파일 감시 한도 오류를 확인해 개발 서버는 Webpack과 1초 주기 폴링을 사용합니다. 프로덕션 빌드도 Webpack을 사용합니다.

## 로컬 전용 계정

| 구분 | 아이디 | 비밀번호 | 사용 범위 |
|---|---|---|---|
| 고객 | demo01 ~ demo05 | Demo1234! | 상품 조회·장바구니·주문·내 주문 |
| ADMIN | admin | Admin1234! | 전체 관리자 기능 |
| STAFF | staff | Staff1234! | 대시보드·상품 조회·주문 조회와 상태 변경 |

공개된 데모 비밀번호이므로 외부에 배포하지 마세요. DB에는 계정마다 다른 salt를 사용한 bcrypt cost 12 해시만 저장합니다.

## 구현 결정

- Next.js 16.5.3 App Router, React 19, strict TypeScript, Tailwind CSS 4, shadcn/ui Button, Prisma 6.19.3 및 SQLite를 사용합니다. 정확한 직접 의존성은 package.json에, 전이 의존성은 package-lock.json에 고정했습니다. [Next.js Proxy 문서](https://nextjs.org/docs/app/api-reference/file-conventions/proxy), [Prisma SQLite 문서](https://www.prisma.io/docs/orm/overview/databases/sqlite), [시드 문서](https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding)를 참고했습니다.
- `proxy.ts`는 고객의 원래 경로와 검색 조건을 전달합니다. 로그인 복귀는 쇼핑 경로만 허용합니다. 서버 컴포넌트와 변경 Route Handler에서 각각 DB의 사용자·직원 활성 상태·권한을 확인합니다. 직원과 고객의 jose 서명 쿠키는 별개입니다. 고객은 7일, 직원은 8시간 동안 유효합니다.
- 변경 API는 `app/api/[...path]/route.ts`에서 Origin, JSON 형식, 권한과 Zod 입력을 검사합니다. 직접 호출할 때도 현재 사이트와 일치하는 Origin 헤더가 필요합니다. 판매 중지·취소는 브라우저 확인 대화상자를 사용합니다.
- 검색 조건은 q, cateID, sort, page, 주문 필터는 status로 보존합니다. 고객 목록 화면의 상품과 본인 주문은 페이지당 12건, 관리자 목록은 20건입니다. 날짜는 서울 시간으로 표시합니다.
- 주문 총액은 32비트 범위를 넘을 수 있어 Prisma BigInt로 저장합니다. SQLite에서는 정수로 저장하고 화면에서는 원 단위로 표시합니다. 주문 생성 API는 주문 번호만 반환합니다. 재고 차감과 취소 복원은 각각 조건부 갱신과 트랜잭션으로 처리합니다. 취소로 재고가 99,999개를 넘으면 전체 변경을 거부합니다.
- 제공된 `seed-data/products.json`을 읽기만 합니다. 상품 ID·카테고리·모델명·설명·가격·재고를 유지하고 스키마에 없는 brand와 prodImageSource는 제외합니다. 이미지가 비어 있는 시드 상품에는 카테고리별 SVG를 지정하고 경로가 없거나 로드에 실패하면 기본 SVG를 표시합니다. 샘플 주문은 재고에 이미 반영된 것으로 봅니다.

## 검증

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
sqlite3 -header -column prisma/shop.db < prisma/check.sql
```

Playwright는 3218 포트의 빌드된 서버와 별도 `prisma/e2e.db`를 사용합니다. 실행할 때 이 테스트 DB를 초기화합니다. 브라우저가 없는 환경에서는 `npm run e2e -- --grep-invert 360px`로 HTTP 테스트만 실행할 수 있습니다.

시드를 연속 두 번 실행해 상품 100개, 고객 5명, 주문 10건, 직원 2명(ADMIN·STAFF 각 1명)을 확인했습니다. 품절은 5개, 각 주문 상태는 2건씩이며 주문 상세 합계 불일치와 bcrypt 형식 오류는 0건입니다.

## PRD와 다른 점 및 미구현 항목

- 지정된 원본 데이터가 실제 모델명과 노트북 30개·휴대폰 25개·PC부품 45개로 구성돼 있습니다. PRD 5.8의 가상 브랜드 및 35·30·35 분포는 충족하지 않습니다. 임의로 다른 상품을 만들거나 분류를 변경하지 않았습니다. 가격·사양은 데모용 추정치입니다.
- 360px 가입부터 주문까지의 Playwright 시나리오를 작성했으나 이 환경에서 macOS 브라우저 프로세스 실행 권한 문제로 화면 검증을 완료하지 못했습니다. HTTP 테스트는 별도로 실행했습니다.
- npm audit에서 Prisma 설정 도구의 deepmerge-ts, effect 관련 높은 심각도 경고 4건이 보고됐습니다. npm이 제안한 Prisma 8 강제 업그레이드는 적용하지 않았습니다.
- PRD 범위 밖인 실제 결제·배송비·추적, 이메일 인증·비밀번호 찾기, 회원 정보 수정·탈퇴, 고객 직접 취소, 카테고리·직원 편집, 파일 업로드, 로그인 시도 제한은 구현하지 않았습니다. 로그아웃은 쿠키를 삭제하며 별도의 서버 토큰 폐기 목록은 없습니다.

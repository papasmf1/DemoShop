# DemoShop PRD: 노트북·휴대폰·PC부품 가상 쇼핑몰

| 항목 | 내용 |
|---|---|
| 문서 버전 | 1.0 |
| 작성일 | 2026-12-24 |
| 대상 독자 | 구현팀(Codex) |
| 실행 환경 | 로컬 데모(단일 서버, SQLite) |

## 1. 개요

### 1.1 목표
고객이 가입·로그인하여 상품을 찾고 주문하며, 관리자가 상품과 주문을 관리하는 데모 쇼핑몰을 만든다. 시드 명령만으로 상품 100개, 고객, 주문, 관리자 계정이 준비되어야 한다.

### 1.2 사용자
| 사용자 | 설명 |
|---|---|
| 비회원 | 회원가입과 로그인만 가능 |
| 고객 | 상품 조회, 장바구니, 주문, 본인 주문 내역 조회 |
| 직원(STAFF) | 관리자 페이지에서 상품 조회, 주문 조회·상태 변경 |
| 관리자(ADMIN) | 관리자 페이지의 모든 기능 |

### 1.3 범위 제외
- 실제 결제, 배송비 계산, 배송 추적
- 이메일 인증, 비밀번호 찾기, 회원 정보 수정·탈퇴
- 고객의 직접 주문 취소(취소는 관리자 화면에서만 처리)
- 카테고리·직원의 등록/수정/삭제 화면(시드로만 입력)
- 이미지 파일 업로드(이미지 경로만 입력)
- 로그인 시도 횟수 제한(외부 공개 시 필수 추가)

## 2. 변경 사항 요약 (초안 대비)

### 2.1 테이블별 변경
| 테이블 | 추가/변경 | 이유 |
|---|---|---|
| Categories | `cateName` UNIQUE | 같은 이름의 카테고리 중복 방지 |
| Categories | `sortOrder`, `createdAt`, `updatedAt` 추가 | 메뉴 순서 제어, 이력 확인 |
| Products | `cateID`를 FK로 지정 | 존재하지 않는 카테고리 참조 방지 |
| Products | `prodDesc`, `prodImage`, `stock` 추가 | 상세 화면과 재고 관리에 필요 |
| Products | `isActive` 추가 | 주문 이력을 보존하면서 상품을 판매 중지하기 위함 |
| Products | `createdAt`, `updatedAt` 추가 | `createdAt`이 상품 등록일 역할 |
| Customers | `custLoginId` 추가(UNIQUE) | 로그인 ID와 내부 식별자를 분리(2.2 참고) |
| Customers | `custPwd` → `custPwdHash` | 평문 저장 금지. 이름으로 해시임을 명시 |
| Customers | `createdAt`, `updatedAt` 추가 | 가입일 표시, 이력 확인 |
| Orders | `custID`(FK) 추가 | 초안에는 주문한 고객을 알 방법이 없음 |
| Orders | `totalAmount`, `shipAddr`, `status`, `updatedAt` 추가 | 총액, 주문 당시 배송지, 처리 상태, 수정일 기록 |
| OrderDetails | 복합 PK(`orderID`, `prodID`)와 각 FK 지정 | 한 주문에 같은 상품은 한 행만 존재 |
| OrderDetails | `price`를 **주문 당시 단가**로 정의 | 상품 가격이 바뀌어도 과거 주문 금액 유지 |
| OrderDetails | `prodName` 추가 | 상품명이 바뀌어도 주문 당시 이름 유지 |
| Employees | `empLoginId`(UNIQUE), `empPwdHash`, `role` 추가 | 관리자 로그인과 권한 구분 |
| Employees | `isActive`, `createdAt`, `updatedAt` 추가 | 퇴사자 접근 차단, 이력 확인 |
| **CartItems** | 테이블 신규 추가 | 장바구니 저장(2.2 참고) |

### 2.2 주요 설계 결정
1. **로그인 ID 분리:** `custID`는 자동 증가 정수 PK, `custLoginId`는 고객이 입력하는 ID다. 로그인 ID 정책이 바뀌어도 주문의 FK에 영향이 없다. 요구사항에 이메일이 없으므로 이메일 컬럼은 추가하지 않는다.
2. **장바구니는 DB에 저장:** 쇼핑 기능이 로그인 전제이므로 고객별로 저장한다. 브라우저를 바꿔도 유지되고, 주문과 장바구니 비우기를 한 트랜잭션으로 처리할 수 있다.
3. **금액은 INTEGER(원):** 원화는 소수 단위를 쓰지 않으며, SQLite에는 정밀 DECIMAL 저장 형식이 없다. 외화를 지원하게 되면 DECIMAL을 재검토한다.
4. **상품 삭제는 판매 중지:** 삭제 시 행을 지우지 않고 `isActive`를 false로 바꾼다.
5. **총액 저장:** `totalAmount`는 상세 합계로 계산할 수 있지만 목록 조회와 주문 시점 기록을 위해 저장한다. 서버만 계산하며 이후 수정하지 않는다.
6. **감사 컬럼:** `createdAt`, `updatedAt`을 기본으로 둔다. Orders는 `orderDate`가 생성일이므로 `createdAt`을 두지 않는다. OrderDetails는 생성 후 수정하지 않으므로 둘 다 두지 않는다.
7. **컬럼명 표기:** 초안의 `custID`, `empId` 등 대소문자를 그대로 유지한다.

## 3. ERD

```mermaid
erDiagram
    Categories ||--o{ Products : "분류"
    Customers ||--o{ Orders : "주문"
    Orders ||--|{ OrderDetails : "포함"
    Products ||--o{ OrderDetails : "판매"
    Customers ||--o{ CartItems : "담기"
    Products ||--o{ CartItems : "담김"

    Categories {
        int cateID PK
        string cateName UK
        string cateDesc
        int sortOrder
        datetime createdAt
        datetime updatedAt
    }
    Products {
        int prodID PK
        int cateID FK
        string prodName
        string prodDesc
        int prodPrice
        int stock
        string prodImage
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
    Customers {
        int custID PK
        string custLoginId UK
        string custPwdHash
        string custName
        string custAddr
        datetime createdAt
        datetime updatedAt
    }
    Orders {
        int orderID PK
        int custID FK
        datetime orderDate
        int totalAmount
        string shipAddr
        string status
        datetime updatedAt
    }
    OrderDetails {
        int orderID PK, FK
        int prodID PK, FK
        string prodName
        int qty
        int price
    }
    CartItems {
        int custID PK, FK
        int prodID PK, FK
        int qty
        datetime createdAt
        datetime updatedAt
    }
    Employees {
        int empId PK
        string empLoginId UK
        string empPwdHash
        string empName
        string empTitle
        string role
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
```

Employees는 로그인과 권한 확인에만 쓰이므로 다른 테이블과 관계가 없다.

## 4. 최종 테이블 정의서

**공통 규칙**
- 타입은 논리 타입이다. SQLite는 VARCHAR 길이를 강제하지 않으므로 길이는 서버 입력 검증으로 보장한다.
- `status`, `role`은 문자열로 저장하고, 허용값은 애플리케이션 상수와 서버 검증으로 제한한다.
- 일시는 UTC로 저장하고 화면에는 Asia/Seoul로 표시한다.
- `updatedAt`은 생성 시 현재 시각으로 설정하고, 수정할 때마다 갱신한다.

### 4.1 Categories
| 컬럼 | 타입 | PK | FK | NULL | UNIQUE | 기본값 | 설명 |
|---|---|---|---|---|---|---|---|
| cateID | INTEGER | ✔ | | N | ✔ | 자동 증가 | 카테고리 번호 |
| cateName | VARCHAR(50) | | | N | ✔ | | 카테고리명 |
| cateDesc | VARCHAR(255) | | | Y | | NULL | 설명 |
| sortOrder | INTEGER | | | N | | 0 | 정렬 순서(오름차순) |
| createdAt | DATETIME | | | N | | 현재 시각 | 생성일 |
| updatedAt | DATETIME | | | N | | 현재 시각 | 수정일 |

### 4.2 Products
| 컬럼 | 타입 | PK | FK | NULL | UNIQUE | 기본값 | 설명 |
|---|---|---|---|---|---|---|---|
| prodID | INTEGER | ✔ | | N | ✔ | 자동 증가 | 상품 번호 |
| cateID | INTEGER | | Categories.cateID | N | | | 소속 카테고리 |
| prodName | VARCHAR(100) | | | N | | | 상품명 |
| prodDesc | TEXT | | | N | | 빈 문자열 | 상품 설명·사양(최대 2,000자) |
| prodPrice | INTEGER | | | N | | | 현재 판매가(원), 0 이상 |
| stock | INTEGER | | | N | | 0 | 재고 수량, 0 이상 |
| prodImage | VARCHAR(255) | | | Y | | NULL | 이미지 경로. NULL이면 기본 이미지 표시 |
| isActive | BOOLEAN | | | N | | true | 판매 여부. false면 고객에게 숨김 |
| createdAt | DATETIME | | | N | | 현재 시각 | 상품 등록일 |
| updatedAt | DATETIME | | | N | | 현재 시각 | 수정일 |

### 4.3 Customers
| 컬럼 | 타입 | PK | FK | NULL | UNIQUE | 기본값 | 설명 |
|---|---|---|---|---|---|---|---|
| custID | INTEGER | ✔ | | N | ✔ | 자동 증가 | 내부 고객 번호 |
| custLoginId | VARCHAR(20) | | | N | ✔ | | 로그인 ID, 소문자로 저장 |
| custPwdHash | VARCHAR(255) | | | N | | | bcrypt 해시. 평문 저장 금지 |
| custName | VARCHAR(50) | | | N | | | 고객 이름 |
| custAddr | VARCHAR(255) | | | N | | | 기본 주소 |
| createdAt | DATETIME | | | N | | 현재 시각 | 가입일 |
| updatedAt | DATETIME | | | N | | 현재 시각 | 수정일 |

### 4.4 Orders
| 컬럼 | 타입 | PK | FK | NULL | UNIQUE | 기본값 | 설명 |
|---|---|---|---|---|---|---|---|
| orderID | INTEGER | ✔ | | N | ✔ | 자동 증가 | 주문 번호 |
| custID | INTEGER | | Customers.custID | N | | | 주문 고객 |
| orderDate | DATETIME | | | N | | 현재 시각 | 주문 일시(생성일 겸용) |
| totalAmount | INTEGER | | | N | | | 주문 총액(원), 상세의 qty × price 합계 |
| shipAddr | VARCHAR(255) | | | N | | | 주문 당시 배송지 |
| status | VARCHAR(20) | | | N | | PENDING | 주문 상태(4.8 참고) |
| updatedAt | DATETIME | | | N | | 현재 시각 | 최근 상태 변경일 |

### 4.5 OrderDetails
| 컬럼 | 타입 | PK | FK | NULL | UNIQUE | 기본값 | 설명 |
|---|---|---|---|---|---|---|---|
| orderID | INTEGER | ✔(복합) | Orders.orderID | N | 복합 | | 주문 번호 |
| prodID | INTEGER | ✔(복합) | Products.prodID | N | 복합 | | 상품 번호 |
| prodName | VARCHAR(100) | | | N | | | **주문 당시 상품명** |
| qty | INTEGER | | | N | | | 수량, 1~99 |
| price | INTEGER | | | N | | | **주문 당시 단가(원)**. 현재가나 소계가 아님 |

### 4.6 CartItems
| 컬럼 | 타입 | PK | FK | NULL | UNIQUE | 기본값 | 설명 |
|---|---|---|---|---|---|---|---|
| custID | INTEGER | ✔(복합) | Customers.custID | N | 복합 | | 장바구니 소유 고객 |
| prodID | INTEGER | ✔(복합) | Products.prodID | N | 복합 | | 담은 상품 |
| qty | INTEGER | | | N | | 1 | 수량, 1~99 |
| createdAt | DATETIME | | | N | | 현재 시각 | 담은 일시 |
| updatedAt | DATETIME | | | N | | 현재 시각 | 수정일 |

장바구니에는 가격을 저장하지 않고 항상 상품의 현재가를 표시한다.

### 4.7 Employees
| 컬럼 | 타입 | PK | FK | NULL | UNIQUE | 기본값 | 설명 |
|---|---|---|---|---|---|---|---|
| empId | INTEGER | ✔ | | N | ✔ | 자동 증가 | 직원 번호 |
| empLoginId | VARCHAR(20) | | | N | ✔ | | 관리자 로그인 ID, 소문자로 저장 |
| empPwdHash | VARCHAR(255) | | | N | | | bcrypt 해시. 평문 저장 금지 |
| empName | VARCHAR(50) | | | N | | | 직원 이름 |
| empTitle | VARCHAR(50) | | | Y | | NULL | 직함(표시용, 권한과 무관) |
| role | VARCHAR(20) | | | N | | STAFF | 권한: ADMIN 또는 STAFF |
| isActive | BOOLEAN | | | N | | true | false면 로그인·접근 불가 |
| createdAt | DATETIME | | | N | | 현재 시각 | 등록일 |
| updatedAt | DATETIME | | | N | | 현재 시각 | 수정일 |

### 4.8 주문 상태
| 값 | 화면 표시 | 변경 가능한 다음 상태 |
|---|---|---|
| PENDING | 주문접수 | PREPARING, CANCELLED |
| PREPARING | 상품준비중 | SHIPPED, CANCELLED |
| SHIPPED | 배송중 | DELIVERED |
| DELIVERED | 배송완료 | 없음 |
| CANCELLED | 주문취소 | 없음 |

CANCELLED로 변경할 때는 상태 변경과 재고 복원을 한 트랜잭션으로 처리한다. 판매 중지된 상품의 재고도 복원하되 `isActive`는 바꾸지 않는다.

### 4.9 추가 인덱스
PK와 UNIQUE 인덱스 외에 다음을 추가한다.

| 테이블 | 인덱스 컬럼 | 용도 |
|---|---|---|
| Products | (cateID, isActive) | 카테고리 필터 |
| Products | (isActive, createdAt) | 최신 상품 목록 |
| Orders | (custID, orderDate) | 내 주문 내역 |
| Orders | (status, orderDate) | 관리자 주문 목록 |
| OrderDetails | (prodID) | 상품 FK 조회 |
| CartItems | (prodID) | 상품 FK 조회 |

상품명 검색은 부분 일치라 일반 인덱스의 효과가 작다. 100개 규모에서는 별도 검색 인덱스를 두지 않는다.

### 4.10 FK 삭제 규칙
| 관계 | 부모 삭제 시 | 이유 |
|---|---|---|
| Categories → Products | RESTRICT | 상품이 있는 카테고리 보호 |
| Customers → Orders | RESTRICT | 주문 이력 보존 |
| Orders → OrderDetails | CASCADE | 상세는 주문에 종속 |
| Products → OrderDetails | RESTRICT | 주문 이력 보존 |
| Customers → CartItems | CASCADE | 임시 데이터 |
| Products → CartItems | CASCADE | 임시 데이터 |

## 5. 기능 요구사항

### 5.1 회원가입
- 입력: ID, 비밀번호, 비밀번호 확인, 이름, 주소. 모두 필수다.
- 비밀번호 확인은 화면에서만 검증하며 서버로 보내지 않는다.
- ID가 중복되면 "이미 사용 중인 ID입니다"를 표시한다.
- 가입에 성공하면 자동 로그인하지 않고 로그인 페이지로 이동한다.

| 필드 | 검증 규칙 |
|---|---|
| ID | 소문자로 변환 후 4~20자, 영문 소문자·숫자·밑줄 |
| 비밀번호 | 8~64자, 공백 없는 ASCII 문자, 영문과 숫자 각 1자 이상 |
| 이름 | 앞뒤 공백 제거 후 1~50자 |
| 주소·배송지 | 앞뒤 공백 제거 후 5~255자 |

비밀번호를 ASCII 64자로 제한하는 이유는 bcrypt가 72바이트까지만 처리하기 때문이다.

### 5.2 로그인/로그아웃
- 고객은 `/login`, 직원은 `/admin/login`을 사용하며 세션도 분리한다.
- 비로그인 사용자가 쇼핑 페이지에 접근하면 `/login`으로 보내고, 로그인 후 원래 페이지로 돌려보낸다.
- 복귀 주소는 사이트 내부 경로만 허용한다.
- 실패 시 원인을 구분하지 않고 "ID 또는 비밀번호가 올바르지 않습니다"로 통일한다. 비활성 직원도 같다.
- 로그아웃하면 해당 세션 쿠키를 삭제하고 로그인 페이지로 이동한다.

### 5.3 상품 목록·검색·상세
- 판매 중(`isActive` = true)인 상품만 표시한다.
- 카테고리 필터, 상품명 부분 검색, 정렬(최신순·낮은 가격순·높은 가격순)을 함께 쓸 수 있다.
- 페이지당 12개를 표시하고, 필터·검색·정렬·페이지 상태를 URL에 유지한다.
- 재고가 0이면 "품절"을 표시하고 담기 버튼을 비활성화한다.
- 없거나 판매 중지된 상품의 상세 페이지는 404로 처리한다.

### 5.4 장바구니
- 담기, 수량 변경, 개별 삭제를 지원한다.
- 이미 담긴 상품을 다시 담으면 수량을 합산한다.
- 최종 수량이 재고 또는 99개를 넘으면 변경하지 않고 오류를 표시한다.
- 담은 뒤 판매 중지되거나 재고가 부족해진 상품은 경고를 표시하고 주문을 막는다.

### 5.5 주문하기
- 장바구니 전체를 주문한다. 배송지는 고객 주소를 기본값으로 채우며 수정할 수 있다.
- 배송지를 수정해도 고객의 기본 주소는 바뀌지 않는다.
- 결제 없이 주문이 완료되며, 화면에 "데모 쇼핑몰로 실제 결제는 이루어지지 않습니다"를 표시한다.

서버는 다음을 **하나의 트랜잭션**으로 처리하고, 하나라도 실패하면 전부 되돌린다.
1. 장바구니와 상품의 현재 정보를 조회한다. 비어 있으면 중단한다.
2. 상품이 모두 판매 중인지 확인하고 현재가로 총액을 계산한다.
3. 화면에서 확인한 총액과 다르면 중단하고 재확인을 요청한다.
4. "재고가 주문 수량 이상"이라는 조건을 건 갱신으로 재고를 차감한다. 갱신된 행이 없으면 중단한다.
5. 주문과 주문 상세를 생성하면서 당시 상품명과 단가를 저장한다.
6. 장바구니를 비운다.

장바구니를 같은 트랜잭션에서 비우므로, 중복 제출된 두 번째 요청은 빈 장바구니 오류가 된다.

### 5.6 내 주문 내역
- 본인 주문만 최신순으로 표시한다.
- 상세에서 주문 당시의 상품명, 단가, 수량, 소계와 총액, 배송지, 상태를 보여준다.
- 다른 고객의 주문 번호로 접근하면 404로 처리한다.

### 5.7 관리자 페이지
| 기능 | STAFF | ADMIN |
|---|---|---|
| 대시보드 | ✔ | ✔ |
| 상품 목록·검색 | ✔ | ✔ |
| 상품 등록·수정·판매 중지 | ✖ | ✔ |
| 주문 목록·상세·상태 변경 | ✔ | ✔ |
| 고객 목록 조회 | ✖ | ✔ |
| 직원 목록 조회 | ✖ | ✔ |

- 상품 목록에는 판매 중지 상품도 포함한다. 수정 화면에서 다시 판매 중으로 바꿀 수 있다.
- 주문 상태는 4.8에서 허용한 단계로만 변경할 수 있다.
- 고객·직원 목록에 비밀번호 해시를 표시하거나 응답에 포함하지 않는다.
- 관리자 목록은 페이지당 20개를 표시한다.

| 상품 필드 | 검증 규칙 |
|---|---|
| 카테고리 | 존재하는 카테고리 |
| 상품명 | 1~100자 |
| 설명 | 0~2,000자 |
| 가격 | 0~100,000,000 정수 |
| 재고 | 0~99,999 정수 |
| 이미지 경로 | 비어 있거나 `/images/`로 시작하는 255자 이하 경로 |

### 5.8 샘플 데이터
| 데이터 | 수량 | 조건 |
|---|---|---|
| 카테고리 | 3 | 노트북, 휴대폰, PC부품 |
| 상품 | 100 | 노트북 35, 휴대폰 30, PC부품 35. 모두 판매 중, 최소 2개는 품절 |
| 고객 | 5 | 가상의 이름과 주소 |
| 주문 | 10 | 주문당 상품 1~3종, 5개 상태를 모두 포함, 고객 3명 이상에 분산 |
| 직원 | 2 | ADMIN 1명, STAFF 1명 |

- 상품명은 서로 달라야 하며, 가상 브랜드와 카테고리에 맞는 사양·가격을 사용한다.
- PC부품은 CPU, 그래픽카드, 메모리, SSD, 메인보드, 파워, 케이스 등을 포함한다.
- 주문 총액은 상세 합계와 일치해야 한다. 상품 재고는 시드 주문이 이미 반영된 값으로 본다.
- 이미지는 카테고리별 로컬 이미지 3개와 기본 이미지 1개를 재사용한다.

**데모 계정(로컬 전용)**
| 구분 | ID | 비밀번호 |
|---|---|---|
| 고객 | demo01 ~ demo05 | Demo1234! |
| ADMIN | admin | Admin1234! |
| STAFF | staff | Staff1234! |

## 6. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js(App Router) | 화면과 서버 기능을 한 프로젝트에서 구현 |
| 언어 | TypeScript(strict) | DB부터 화면까지 타입 일관성 확보 |
| UI | shadcn/ui, Tailwind CSS | 폼·표·대화상자를 빠르게 구성하고 수정 가능 |
| DB 접근 | Prisma | 스키마, 마이그레이션, 타입 안전한 조회를 통합 |
| DB 엔진 | SQLite | 별도 서버 없이 로컬 실행 |
| 입력 검증 | Zod | 서버와 화면에서 검증 규칙 공유 |
| 비밀번호 해시 | bcryptjs, cost 12 | bcrypt 계열이며 네이티브 빌드가 필요 없음 |
| 세션 | jose로 서명한 토큰 + httpOnly 쿠키 | 세션 테이블 없이 구현 가능 |
| 테스트 | Vitest, Playwright | 핵심 로직과 사용자 흐름 검증 |

> **버전 확인 필요:** 이 문서는 라이브러리의 최신 공식 문서를 조회하지 않고 작성했다. 착수 시 안정 버전을 고정하고, Prisma의 SQLite 연결·시드 설정과 Next.js의 요청 가로채기 파일 규칙(middleware/proxy)을 해당 버전의 문서에서 확인한다.

### 6.1 세션 정책
| 항목 | 고객 | 직원 |
|---|---|---|
| 쿠키 이름 | demoshop_session | demoshop_admin_session |
| 유효 기간 | 7일 | 8시간 |
| 토큰 내용 | 사용자 구분, custID | 사용자 구분, empId |

- 쿠키 속성은 httpOnly, SameSite=Lax, Path=/이며, 운영 환경에서는 Secure를 켠다.
- 요청마다 DB에서 사용자가 존재하는지 확인한다. 직원은 `isActive`와 `role`도 DB 값으로 판단한다.
- 로그아웃은 쿠키 삭제 방식이다. 이미 유출된 토큰은 만료 전까지 유효하므로, 외부 공개 시 서버 저장 세션을 검토한다.

## 7. 페이지/라우트

| 경로 | 권한 | 주요 UI |
|---|---|---|
| `/` | 전체 | 고객 로그인 시 `/products`, 아니면 `/login`으로 이동 |
| `/signup` | 비회원 | 가입 폼, 필드별 오류, 로그인 링크 |
| `/login` | 비회원 | 로그인 폼, 가입 링크 |
| `/products` | 고객 | 검색창, 카테고리 탭, 정렬, 상품 카드, 페이지 이동 |
| `/products/[prodID]` | 고객 | 이미지, 설명, 가격, 재고, 수량 선택, 담기 버튼 |
| `/cart` | 고객 | 상품 목록, 수량 변경, 삭제, 합계, 주문 버튼 |
| `/checkout` | 고객 | 주문 상품, 배송지, 총액, 데모 안내, 주문 확정 버튼 |
| `/orders` | 고객 | 주문 번호, 일시, 총액, 상태 배지 |
| `/orders/[orderID]` | 주문한 고객 | 상품 내역, 배송지, 총액, 상태 |
| `/admin/login` | 전체 | 관리자 로그인 폼 |
| `/admin` | STAFF, ADMIN | 판매 중 상품 수, 품절 수, 상태별 주문 수, 최근 주문 5건 |
| `/admin/products` | STAFF, ADMIN | 검색, 상품 표. ADMIN에게만 등록·수정·판매 중지 버튼 |
| `/admin/products/new` | ADMIN | 상품 등록 폼 |
| `/admin/products/[prodID]/edit` | ADMIN | 상품 수정 폼, 판매 여부 |
| `/admin/orders` | STAFF, ADMIN | 상태 필터, 주문 표 |
| `/admin/orders/[orderID]` | STAFF, ADMIN | 고객, 배송지, 상품 내역, 상태 변경 |
| `/admin/customers` | ADMIN | 로그인 ID, 이름, 주소, 가입일, 주문 수 |
| `/admin/employees` | ADMIN | 로그인 ID, 이름, 직함, 권한, 활성 여부 |

**공통 UI**
- 고객 헤더: 로고, 상품, 장바구니(담긴 상품 종류 수), 내 주문, 사용자 이름, 로그아웃
- 관리자: 권한에 맞는 메뉴만 표시하는 사이드바, 이름과 권한, 로그아웃
- 목록의 빈 상태, 로딩, 오류 화면을 제공한다.
- 주문 취소와 판매 중지 전에는 확인 대화상자를 표시한다.
- `/admin/login`은 인증이 필요한 관리자 레이아웃 밖에 두어 무한 이동을 막는다.

## 8. API 및 서버 조회

데이터 변경은 Route Handler로, 화면 조회는 서버 컴포넌트가 호출하는 서버 전용 함수로 구현한다. 같은 기능을 Server Action으로 중복 구현하지 않는다.

### 8.1 변경 API
| 메서드 | 경로 | 입력 | 성공 출력 | 권한 |
|---|---|---|---|---|
| POST | `/api/auth/signup` | loginId, password, name, address | 201, custID | 전체 |
| POST | `/api/auth/login` | loginId, password | 200, name + 쿠키 | 전체 |
| POST | `/api/auth/logout` | 없음 | 204, 쿠키 삭제 | 전체 |
| POST | `/api/cart/items` | prodID, qty | 200, prodID, 합산된 qty | 고객 |
| PATCH | `/api/cart/items/[prodID]` | qty | 200, prodID, qty | 고객 |
| DELETE | `/api/cart/items/[prodID]` | 없음 | 204 | 고객 |
| POST | `/api/orders` | shipAddr, expectedTotal | 201, orderID | 고객 |
| POST | `/api/admin/auth/login` | loginId, password | 200, name, role + 쿠키 | 전체 |
| POST | `/api/admin/auth/logout` | 없음 | 204, 쿠키 삭제 | 전체 |
| POST | `/api/admin/products` | cateID, prodName, prodDesc, prodPrice, stock, prodImage | 201, prodID | ADMIN |
| PATCH | `/api/admin/products/[prodID]` | 등록 필드와 isActive 중 변경할 값 | 200, 수정된 상품 | ADMIN |
| DELETE | `/api/admin/products/[prodID]` | 없음 | 204, isActive = false | ADMIN |
| PATCH | `/api/admin/orders/[orderID]/status` | status | 200, orderID, status | STAFF, ADMIN |

`expectedTotal`은 변경 감지용이며, 저장할 금액은 서버가 계산한다. custID는 입력으로 받지 않고 항상 세션에서 얻는다.

### 8.2 서버 조회 함수
| 기능 | 입력 | 출력 | 권한 |
|---|---|---|---|
| 카테고리 목록 | 없음 | sortOrder 순 목록 | 고객, 직원 |
| 상품 목록 | 검색어, cateID, 정렬, 페이지 | 판매 중 상품, 전체 개수 | 고객 |
| 상품 상세 | prodID | 상품과 카테고리명 | 고객 |
| 장바구니 | 세션 | 항목, 현재가, 주문 가능 여부, 합계 | 고객 |
| 내 주문 목록·상세 | 세션, 페이지 또는 orderID | 본인 주문 | 고객 |
| 관리자 대시보드 | 없음 | 집계, 최근 주문 | STAFF, ADMIN |
| 관리자 상품 목록 | 검색어, 페이지 | 전체 상태의 상품 | STAFF, ADMIN |
| 관리자 주문 목록·상세 | 상태, 페이지 또는 orderID | 주문과 고객 정보 | STAFF, ADMIN |
| 고객 목록 | 페이지 | 해시를 제외한 고객 정보 | ADMIN |
| 직원 목록 | 페이지 | 해시를 제외한 직원 정보 | ADMIN |

### 8.3 오류 응답
오류 본문은 `code`, `message`, 선택 항목인 `fieldErrors`로 통일한다.

| HTTP | code | 상황 |
|---|---|---|
| 400 | VALIDATION_ERROR | 입력 형식 오류 |
| 400 | EMPTY_CART | 빈 장바구니로 주문 |
| 401 | INVALID_CREDENTIALS | 로그인 실패 |
| 401 | UNAUTHENTICATED | 세션 없음 또는 만료 |
| 403 | FORBIDDEN | 권한 부족, 허용되지 않은 Origin |
| 404 | NOT_FOUND | 대상 없음, 타인의 주문 |
| 409 | DUPLICATE_LOGIN_ID | 로그인 ID 중복 |
| 409 | OUT_OF_STOCK | 재고 부족 |
| 409 | PRODUCT_UNAVAILABLE | 판매 중지 상품 |
| 409 | PRICE_CHANGED | 확인한 총액과 현재 총액 불일치 |
| 409 | INVALID_STATUS_TRANSITION | 허용되지 않은 상태 변경 |
| 500 | INTERNAL_ERROR | 서버 오류. 내부 정보는 노출하지 않음 |

관리자 **페이지** 접근 시 비로그인 사용자는 `/admin/login`으로 이동시키고, 권한이 부족한 직원에게는 접근 불가 화면을 표시한다.

## 9. 비기능 요구사항

### 9.1 보안
- 비밀번호는 bcrypt 해시로만 저장하며 로그와 응답에 평문이나 해시를 남기지 않는다.
- 모든 변경 API와 조회 함수가 권한을 직접 확인한다. 레이아웃이나 요청 가로채기 파일의 검사에만 의존하지 않는다.
- 고객 세션으로 관리자 기능에, 직원 세션으로 고객 기능에 접근할 수 없다.
- 모든 입력은 서버에서 Zod로 검증하고, 허용하지 않은 필드는 거부한다.
- 변경 API는 Origin이 현재 사이트와 같은지 검사하며, 본문이 있는 요청은 JSON만 받는다.
- DB는 Prisma의 매개변수화된 조회로 접근하고, 사용자 입력을 HTML로 직접 렌더링하지 않는다.
- 환경 변수 파일과 SQLite 파일은 Git에서 제외하고, 비밀값이 없는 `.env.example`을 제공한다.

### 9.2 데이터 정합성
- 주문 생성과 주문 취소는 각각 단일 트랜잭션으로 처리한다.
- 상태 변경은 현재 상태를 조건으로 갱신하여, 동시 취소로 재고가 두 번 복원되는 일을 막는다.
- 가격·재고·수량 범위는 서버에서 검증한다. 마이그레이션에 CHECK 제약을 추가할 수 있으면 함께 적용한다.

### 9.3 사용성
- 360px 모바일부터 데스크톱까지 지원하며, 넓은 관리자 표는 가로 스크롤을 허용한다.
- 폼 필드에 라벨을 연결하고 키보드로 주요 기능을 사용할 수 있어야 한다.
- 금액은 천 단위 구분 기호와 "원"으로 표시한다.

### 9.4 실행 및 시드
| 환경 변수 | 설명 |
|---|---|
| DATABASE_URL | SQLite 파일 경로 |
| SESSION_SECRET | 32바이트 이상의 무작위 값. 없거나 짧으면 서버 시작 또는 첫 인증 시 명확한 오류 발생 |

| 순서 | 명령 | 동작 |
|---|---|---|
| 1 | `npm install` | 의존성 설치 |
| 2 | `.env.example`을 `.env`로 복사 | 환경 변수 값 입력 |
| 3 | `npm run db:migrate` | DB 테이블 생성 |
| 4 | `npm run db:seed` | 샘플 데이터 입력 |
| 5 | `npm run dev` | 개발 서버 실행 |

- `db:*` 명령은 구현팀이 package.json에 정의한다.
- **시드는 기존 데이터를 모두 삭제하고 다시 입력한다.** 반복 실행해도 개수가 같아야 하며, 시작 시 삭제 사실을 출력한다.
- 삭제와 입력은 한 트랜잭션으로 처리하고, `NODE_ENV`가 production이면 실행을 거부한다.

## 10. 완료 기준 (Acceptance Criteria)

### DB·시드
- [ ] 빈 환경에서 9.4의 순서대로 실행하면 오류 없이 접속된다.
- [ ] 7개 테이블의 PK, FK, UNIQUE, 인덱스가 정의서와 일치한다.
- [ ] 시드 후 상품이 100개(35/30/35), 고객 5명, 주문 10건, 직원 2명이다.
- [ ] 시드를 두 번 실행해도 개수가 같다.
- [ ] 모든 시드 주문의 총액이 상세 합계와 같다.

### 인증
- [ ] ID, 비밀번호, 이름, 주소로 가입하고 로그인할 수 있다.
- [ ] 대소문자만 다른 ID도 중복으로 거부된다.
- [ ] DB에 비밀번호 평문이 없다.
- [ ] 비로그인으로 `/products`에 접근하면 로그인 페이지로 이동하고, 로그인 후 돌아온다.
- [ ] 외부 주소를 복귀 주소로 지정해도 외부로 이동하지 않는다.
- [ ] 로그아웃 후 쇼핑 페이지에 접근할 수 없다.

### 쇼핑
- [ ] 카테고리, 검색, 정렬을 함께 적용할 수 있고 새로고침해도 유지된다.
- [ ] 품절 상품은 담을 수 없고, 재고를 초과한 수량은 거부된다.
- [ ] 주문하면 주문과 상세가 생성되고 재고가 줄며 장바구니가 비워진다.
- [ ] 한 상품이라도 재고가 부족하면 주문, 재고, 장바구니가 모두 그대로다.
- [ ] 재고 1개인 상품을 두 고객이 동시에 주문하면 한 건만 성공한다.
- [ ] 결제 화면을 연 뒤 가격이 바뀌면 PRICE_CHANGED가 반환된다.
- [ ] 상품명과 가격을 수정해도 과거 주문 내역은 바뀌지 않는다.
- [ ] 다른 고객의 주문 상세에 접근하면 404가 표시된다.

### 관리자
- [ ] 비로그인 사용자와 고객은 관리자 페이지와 API를 사용할 수 없다.
- [ ] ADMIN은 상품을 등록·수정·판매 중지하고 다시 판매할 수 있다.
- [ ] 판매 중지 상품은 고객 목록에서 사라지고 기존 주문 내역에는 남는다.
- [ ] STAFF가 상품 변경 API를 직접 호출하면 403이 반환된다.
- [ ] STAFF는 고객·직원 목록을 볼 수 없다.
- [ ] 허용된 순서로만 주문 상태를 변경할 수 있다.
- [ ] 주문을 취소하면 재고가 정확히 한 번 복원된다.
- [ ] 비활성화된 직원은 기존 세션으로도 접근할 수 없다.
- [ ] 고객·직원 데이터 응답에 비밀번호 해시가 없다.

### 품질
- [ ] 타입 검사, 린트, 테스트, 프로덕션 빌드가 통과한다.
- [ ] 360px 화면에서 가입부터 주문까지 완료할 수 있다.

## 11. 구현 순서 체크리스트

- [ ] 1. Next.js, TypeScript, shadcn/ui 프로젝트를 생성하고 버전을 고정한다.
- [ ] 2. 환경 변수, `.env.example`, Git 제외 목록을 설정한다.
- [ ] 3. 4장에 따라 Prisma 스키마와 마이그레이션을 작성한다.
- [ ] 4. 상태·권한 상수, Zod 검증 규칙, 공통 오류 형식을 만든다.
- [ ] 5. 시드 스크립트와 로컬 이미지를 만들고 데이터 개수를 확인한다.
- [ ] 6. 비밀번호 해시, 고객·직원 세션, 권한 확인 함수를 구현한다.
- [ ] 7. 회원가입, 고객 로그인/로그아웃, 관리자 로그인/로그아웃을 구현한다.
- [ ] 8. 상품 목록, 필터, 검색, 정렬, 상세를 구현한다.
- [ ] 9. 장바구니를 구현한다.
- [ ] 10. 주문 트랜잭션과 결제 화면을 구현하고 동시 주문을 테스트한다.
- [ ] 11. 내 주문 목록과 상세를 구현한다.
- [ ] 12. 관리자 레이아웃, 대시보드, 상품 관리를 구현한다.
- [ ] 13. 관리자 주문 관리와 취소 시 재고 복원을 구현한다.
- [ ] 14. 고객 목록과 직원 목록을 구현한다.
- [ ] 15. 빈 상태, 로딩, 오류, 모바일 화면을 점검한다.
- [ ] 16. 10장의 완료 기준을 모두 검증하고 README에 실행 방법을 정리한다.

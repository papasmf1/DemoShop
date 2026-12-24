import { test, expect, type APIRequestContext } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const headers = { Origin: "http://localhost:3218" };
async function login(api: APIRequestContext, loginId: string) {
  const admin = !loginId.startsWith("demo");
  const password = admin
    ? loginId === "admin"
      ? "Admin1234!"
      : "Staff1234!"
    : "Demo1234!";
  const r = await api.post(
    admin ? "/api/admin/auth/login" : "/api/auth/login",
    { headers, data: { loginId, password } },
  );
  expect(r.status()).toBe(200);
}
test.afterAll(() => db.$disconnect());
test("360px 가입, 로그인, 검색, 주문, 로그아웃", async ({ page }) => {
  await page.goto("/signup");
  const data = {
    loginId: "Mobile01",
    password: "Mobile123",
    confirm: "Mobile123",
    name: "테스트",
    address: "서울시 가상구 한강로 1",
  };
  for (const [key, value] of Object.entries(data))
    await page.locator("#" + key).fill(value);
  await page.getByRole("button", { name: "회원가입" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/products?cateID=1");
  await expect(page).toHaveURL(/login\?returnTo=/);
  await page.locator("#loginId").fill("mobile01");
  await page.locator("#password").fill(data.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).toHaveURL(/products\?cateID=1/);
  await page.getByLabel("상품명 검색").fill("MacBook");
  await page.getByLabel("정렬").selectOption("asc");
  await page.getByRole("button", { name: "검색" }).click();
  await expect(page).toHaveURL(/sort=asc/);
  await page.reload();
  await expect(page.locator("article")).toHaveCount(4);
  await page.locator("article a").first().click();
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await page.getByRole("link", { name: "주문하기" }).click();
  await expect(page.getByLabel("배송지")).toHaveValue(data.address);
  await page.getByRole("button", { name: "주문 확정" }).click();
  await expect(page.getByText("주문접수")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page).toHaveURL(/login$/);
  await page.goto("/cart");
  await expect(page).toHaveURL(/login\?/);
});
test("관리자 권한과 세션 재검사", async ({ request }) => {
  expect(
    (await request.post("/api/admin/products", { headers, data: {} })).status(),
  ).toBe(401);
  await login(request, "staff");
  expect(
    (await request.post("/api/admin/products", { headers, data: {} })).status(),
  ).toBe(403);
  expect(await (await request.get("/admin/customers")).text()).toContain(
    "접근 불가",
  );
  await db.employees.update({
    where: { empLoginId: "staff" },
    data: { isActive: false },
  });
  expect(
    (await request.post("/api/admin/products", { headers, data: {} })).status(),
  ).toBe(401);
  await db.employees.update({
    where: { empLoginId: "staff" },
    data: { isActive: true },
  });
  await login(request, "admin");
  for (const path of ["customers", "employees"])
    expect(await (await request.get("/admin/" + path)).text()).not.toMatch(
      /PwdHash|\$2[aby]\$/,
    );
  const data = { cateID: 1, prodName: "임시", prodPrice: 2000, stock: 1 };
  const { prodID } = await (
    await request.post("/api/admin/products", { headers, data })
  ).json();
  const url = "/api/admin/products/" + prodID;
  expect((await request.delete(url, { headers })).status()).toBe(204);
  expect(
    (await request.patch(url, { headers, data: { isActive: true } })).status(),
  ).toBe(200);
});
test("동시 주문, 금액 검증, 취소 중복 방지와 스냅샷", async ({
  request,
  playwright,
  baseURL,
}) => {
  const second = await playwright.request.newContext({ baseURL });
  await login(request, "demo01");
  await login(second, "demo02");
  await login(request, "admin");
  const prodID = 1;
  const where = { prodID };
  const update = (data: object) =>
    request.patch("/api/admin/products/1", { headers, data });
  await update({ stock: 1, prodPrice: 3000, prodName: "이전 이름" });
  for (const api of [request, second]) {
    expect(
      (
        await api.post("/api/cart/items", { headers, data: { prodID, qty: 1 } })
      ).status(),
    ).toBe(200);
    expect(
      (
        await api.post("/api/cart/items", { headers, data: { prodID, qty: 1 } })
      ).status(),
    ).toBe(409);
  }
  const buy = (api: APIRequestContext, expectedTotal = 3000) =>
    api.post("/api/orders", {
      headers,
      data: { shipAddr: "서울시 테스트로", expectedTotal },
    });
  await update({ prodPrice: 4000 });
  expect(await (await buy(request)).json()).toMatchObject({
    code: "PRICE_CHANGED",
  });
  await update({ prodPrice: 3000 });
  const results = await Promise.all([buy(request), buy(second)]);
  expect(results.map((r) => r.status()).sort()).toEqual([201, 409]);
  const { orderID } = await results.find((r) => r.status() === 201)!.json();
  const loser = results[0].status() === 201 ? second : request;
  const winner = loser === second ? request : second;
  expect(await (await buy(winner)).json()).toMatchObject({
    code: "EMPTY_CART",
  });
  expect(await db.cartItems.count()).toBe(1);
  const stock = async () =>
    (await db.products.findUniqueOrThrow({ where })).stock;
  expect(await stock()).toBe(0);
  await update({ prodPrice: 50, prodName: "새 이름", isActive: false });
  expect(await db.orderDetails.findFirst({ where: { orderID } })).toMatchObject(
    { price: 3000, prodName: "이전 이름" },
  );
  const status = (status: string) =>
    request.patch("/api/admin/orders/" + orderID + "/status", {
      headers,
      data: { status },
    });
  expect((await status("SHIPPED")).status()).toBe(409);
  const cancelled = await Promise.all([
    status("CANCELLED"),
    status("CANCELLED"),
  ]);
  expect(cancelled.map((r) => r.status()).sort()).toEqual([200, 409]);
  expect(await stock()).toBe(1);
  expect(await (await buy(loser)).json()).toMatchObject({
    code: "PRODUCT_UNAVAILABLE",
  });
  expect((await loser.get("/orders/" + orderID)).status()).toBe(404);
  expect((await loser.get("/products/1")).status()).toBe(404);
  await second.dispose();
});
test("가입 중복과 잘못된 요청 거부", async ({ request }) => {
  const data = {
    loginId: "DEMO01",
    name: "홍",
    password: "Demo1234!",
    address: "서울시 가상구",
  };
  expect(
    (await request.post("/api/auth/signup", { headers, data })).status(),
  ).toBe(409);
  expect(
    (
      await request.post("/api/auth/signup", {
        headers,
        data: { ...data, role: "ADMIN" },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/auth/signup", {
        headers: { Origin: "https://example.org" },
        data,
      })
    ).status(),
  ).toBe(403);
});
test("고객 가입과 필터, 장바구니 롤백, 주문, 로그아웃", async ({ request }) => {
  const data = {
    loginId: "ShopTest",
    password: "Mytest123",
    name: "이하나",
    address: "가상구 테스트로 5",
  };
  const redirect = await request.get("/products?cateID=2", { maxRedirects: 0 });
  expect(redirect.status()).toBe(307);
  expect(decodeURIComponent(redirect.headers().location)).toContain(
    "/login?returnTo=/products?cateID=2",
  );
  const signup = await request.post("/api/auth/signup", { headers, data });
  expect(signup.status()).toBe(201);
  const { custID } = await signup.json();
  const login = await request.post("/api/auth/login", {
    headers,
    data: { loginId: "shoptest", password: data.password },
  });
  expect(login.status()).toBe(200);
  expect(login.headers()["set-cookie"]).toContain("HttpOnly");
  const list = await request.get("/products?cateID=2&q=iPhone&sort=asc");
  const html = await list.text();
  expect(html).toContain("iPhone");
  expect(html).not.toContain("MacBook");
  const items = await db.products.findMany({
    where: { isActive: true, stock: { gt: 3 } },
    take: 2,
    orderBy: { prodID: "asc" },
  });
  const [a, b] = items;
  const add = (prodID: number) =>
    request.post("/api/cart/items", { headers, data: { prodID, qty: 1 } });
  await add(a.prodID);
  expect(await (await add(a.prodID)).json()).toMatchObject({ qty: 2 });
  await add(b.prodID);
  const order = {
    shipAddr: "서울시 변경된 주소",
    expectedTotal: 2 * a.prodPrice + b.prodPrice,
  };
  const buy = () => request.post("/api/orders", { headers, data: order });
  const where = { prodID: b.prodID };
  await db.products.update({ where, data: { stock: 0 } });
  expect(await (await buy()).json()).toMatchObject({ code: "OUT_OF_STOCK" });
  expect(await db.cartItems.count({ where: { custID } })).toBe(2);
  expect(await db.orders.count({ where: { custID } })).toBe(0);
  expect(
    (await db.products.findUniqueOrThrow({ where: { prodID: a.prodID } }))
      .stock,
  ).toBe(a.stock);
  await db.products.update({ where, data: { stock: b.stock } });
  expect((await buy()).status()).toBe(201);
  expect(await db.cartItems.count({ where: { custID } })).toBe(0);
  expect(
    (await db.customers.findUniqueOrThrow({ where: { custID } })).custAddr,
  ).toBe(data.address);
  expect((await request.post("/api/auth/logout", { headers })).status()).toBe(
    204,
  );
  expect((await buy()).status()).toBe(401);
});

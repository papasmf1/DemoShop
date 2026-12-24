import { expect, it } from "vitest";
import { signup, patch, product, safeReturn, nextStatus } from "../lib/schema";
it("가입 입력 정규화와 제한", () => {
  const body = {
    loginId: "DeMo_1",
    password: "Demo1234!",
    name: " 김 ",
    address: " 서울시 가상구 ",
  };
  expect(signup.parse(body)).toMatchObject({
    loginId: "demo_1",
    name: "김",
    address: "서울시 가상구",
  });
  for (const password of [
    "12345678",
    "abcdefgh",
    "1가abcdef",
    "abc 1234",
    "ab12",
    "a1".repeat(33),
  ])
    expect(signup.safeParse({ ...body, password }).success).toBe(false);
  expect(signup.safeParse({ ...body, confirm: "bad" }).success).toBe(false);
});
it("외부 복귀 주소 거부", () => {
  for (const url of [
    "//evil.example",
    "/\\evil.example",
    "https://evil.example",
    "/admin",
    "javascript:alert(1)",
  ])
    expect(safeReturn(url)).toBe("/products");
  expect(safeReturn("/products/12?q=A")).toBe("/products/12?q=A");
});
it("상품 수정 시 생략한 필드 유지", () => {
  expect(patch.parse({ stock: 0 })).toEqual({ stock: 0 });
  for (const data of [
    {},
    { stock: 100000 },
    { prodPrice: 1.5 },
    { prodImage: "/images/../.env" },
    { custID: 4 },
  ])
    expect(patch.safeParse(data).success).toBe(false);
  expect(
    product.parse({ cateID: 1, prodPrice: 0, stock: 0, prodName: "제품" })
      .prodImage,
  ).toBeNull();
});
it("상태 전이", () => {
  expect(nextStatus.PREPARING).toEqual(["SHIPPED", "CANCELLED"]);
  expect(nextStatus.SHIPPED).toEqual(["DELIVERED"]);
  expect(nextStatus.CANCELLED).toEqual([]);
  expect(nextStatus.DELIVERED).toEqual([]);
});

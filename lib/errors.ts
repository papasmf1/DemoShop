import { z } from "zod";
import { Prisma } from "@prisma/client";
const failures = {
  VALIDATION_ERROR: [400, "입력값을 확인하세요."],
  EMPTY_CART: [400, "장바구니가 비어 있습니다."],
  INVALID_CREDENTIALS: [401, "ID 또는 비밀번호가 올바르지 않습니다"],
  UNAUTHENTICATED: [401, "다시 로그인하세요."],
  FORBIDDEN: [403, "접근 권한이 없습니다."],
  NOT_FOUND: [404, "대상을 찾을 수 없습니다."],
  DUPLICATE_LOGIN_ID: [409, "이미 사용 중인 ID입니다"],
  OUT_OF_STOCK: [409, "재고 또는 최대 수량 99개를 초과합니다."],
  PRODUCT_UNAVAILABLE: [409, "판매 중지된 상품입니다."],
  PRICE_CHANGED: [
    409,
    "가격이 변경되었습니다. 새로고침 후 총액을 다시 확인하세요.",
  ],
  INVALID_STATUS_TRANSITION: [409, "현재 주문 상태에서는 변경할 수 없습니다."],
  INTERNAL_ERROR: [500, "처리할 수 없습니다. 잠시 후 다시 시도하세요."],
} as const;
export class Problem extends Error {
  constructor(public code: keyof typeof failures) {
    super(code);
  }
}
export function fail(code: keyof typeof failures): never {
  throw new Problem(code);
}
export function errorResponse(e: unknown) {
  let code: keyof typeof failures = "INTERNAL_ERROR";
  if (e instanceof Problem) code = e.code;
  if (e instanceof z.ZodError || e instanceof SyntaxError)
    code = "VALIDATION_ERROR";
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") code = "DUPLICATE_LOGIN_ID";
    if (e.code === "P2025") code = "NOT_FOUND";
    if (e.code === "P2003") code = "VALIDATION_ERROR";
  }
  if (code === "INTERNAL_ERROR")
    console.error(
      e instanceof Error && e.message.startsWith("SESSION_SECRET")
        ? e.message
        : "DemoShop API 오류",
    );
  const [status, message] = failures[code];
  return Response.json(
    {
      code,
      message,
      fieldErrors:
        e instanceof z.ZodError ? z.flattenError(e).fieldErrors : undefined,
    },
    { status },
  );
}

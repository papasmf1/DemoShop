import { z } from "zod";
export const labels = {
  PENDING: "주문접수",
  PREPARING: "상품준비중",
  SHIPPED: "배송중",
  DELIVERED: "배송완료",
  CANCELLED: "주문취소",
};
export type Status = keyof typeof labels;
export const nextStatus: Record<Status, Status[]> = {
  PENDING: ["PREPARING", "CANCELLED"],
  PREPARING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
export const status = z.enum(Object.keys(labels) as [Status, ...Status[]]);
export const role = z.enum(["ADMIN", "STAFF"]);
export const id = z.int().min(1).max(2147483647);
export const pathId = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(id);
export const credentials = z.strictObject({
  loginId: z
    .string()
    .toLowerCase()
    .regex(/^[a-z0-9_]{4,20}$/, "영문, 숫자, 밑줄로 4~20자를 입력하세요."),
  password: z
    .string()
    .regex(
      /^(?=.*[a-zA-Z])(?=.*[0-9])[!-~]{8,64}$/,
      "영문과 숫자를 포함해 공백 없이 ASCII 8~64자를 입력하세요.",
    ),
});
export const address = z
  .string()
  .trim()
  .min(5, "주소를 5자 이상 입력하세요.")
  .max(255, "주소는 255자까지 입력할 수 있습니다.");
export const signup = credentials.extend({
  name: z
    .string()
    .trim()
    .min(1, "이름을 입력하세요.")
    .max(50, "이름은 50자까지 입력하세요."),
  address,
});
export const quantity = z.strictObject({ qty: z.int().min(1).max(99) });
export const product = z.strictObject({
  cateID: id,
  prodName: z.string().trim().min(1).max(100),
  prodDesc: z.string().max(2000).default(""),
  prodPrice: z.int().min(0).max(100000000),
  stock: z.int().min(0).max(99999),
  prodImage: z
    .string()
    .trim()
    .max(255)
    .refine(
      (v) => !v || (v.startsWith("/images/") && !/[\\?#%]|\.\./.test(v)),
      "이미지는 /images/ 아래 경로를 입력하세요.",
    )
    .nullish()
    .transform((v) => v || null),
});
export const patch = product
  .extend({ prodDesc: z.string().max(2000), isActive: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0);
export function safeReturn(value: string | null) {
  return value &&
    /^\/(products|cart|checkout|orders)(\/\d+)?(\?[^#]*)?$/.test(value)
    ? value
    : "/products";
}

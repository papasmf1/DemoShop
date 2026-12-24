import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import { id, role } from "./schema";
const cookie = (staff: boolean) =>
  staff ? "demoshop_admin_session" : "demoshop_session";
function secret() {
  const key = new TextEncoder().encode(process.env.SESSION_SECRET);
  if (key.length < 32)
    throw new Error("SESSION_SECRET에 32바이트 이상의 무작위 값을 설정하세요.");
  return key;
}
export async function issue(staff: boolean, userId: number) {
  const maxAge = staff ? 28800 : 604800;
  const token = await new SignJWT(
    staff
      ? { kind: "employee", empId: userId }
      : { kind: "customer", custID: userId },
  )
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + maxAge)
    .sign(secret());
  (await cookies()).set(cookie(staff), token, {
    httpOnly: true,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge,
  });
}
export async function logout(staff: boolean) {
  (await cookies()).delete(cookie(staff));
}
async function identity(staff: boolean) {
  const key = secret();
  const token = (await cookies()).get(cookie(staff))?.value;
  if (!token) return;
  const verified = await jwtVerify(token, key, {
    algorithms: ["HS256"],
    requiredClaims: ["exp"],
  }).catch(() => null);
  if (verified?.payload.kind !== (staff ? "employee" : "customer")) return;
  return id.safeParse(verified.payload[staff ? "empId" : "custID"]).data;
}
export async function customer() {
  const custID = await identity(false);
  return custID
    ? db.customers.findUnique({
        where: { custID },
        select: {
          custID: true,
          custName: true,
          custAddr: true,
          _count: { select: { cart: true } },
        },
      })
    : null;
}
export async function employee() {
  const empId = await identity(true);
  const user = empId
    ? await db.employees.findUnique({
        where: { empId, isActive: true },
        select: { empId: true, empName: true, role: true },
      })
    : null;
  return user && role.safeParse(user.role).success ? user : null;
}
export async function shopper() {
  const user = await customer();
  if (!user)
    redirect(
      "/login?returnTo=" +
        encodeURIComponent((await headers()).get("x-shop-path") || "/products"),
    );
  return user;
}
export async function operator() {
  const user = await employee();
  if (!user) redirect("/admin/login");
  return user;
}

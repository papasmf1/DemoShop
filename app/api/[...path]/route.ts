import { z } from "zod";
import { db } from "@/lib/db";
import { customer, employee } from "@/lib/session";
import { authenticate } from "@/lib/auth";
import { errorResponse, fail } from "@/lib/errors";
import {
  id,
  quantity,
  pathId,
  status,
  product,
  patch,
  address,
} from "@/lib/schema";
import { changeCart, checkout, transition } from "@/lib/commerce";
import type { NextRequest } from "next/server";

async function handle(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  try {
    const { method } = req;
    if (
      req.headers.get("origin") !==
      req.nextUrl.protocol + "//" + req.headers.get("host")
    )
      fail("FORBIDDEN");
    const raw = await req.text();
    if (
      raw &&
      (!/^application\/json(?:;|$)/i.test(
        req.headers.get("content-type") ?? "",
      ) ||
        method === "DELETE")
    )
      fail("VALIDATION_ERROR");
    const input: unknown = raw ? JSON.parse(raw) : undefined;
    const { path } = await ctx.params;
    const admin = path[0] === "admin";
    const segments = admin ? path.slice(1) : path;
    const [resource, key, part] = segments;
    const n = segments.length;
    const post = method === "POST",
      edit = method === "PATCH",
      remove = method === "DELETE";
    if (resource === "auth" && n === 2 && post)
      return await authenticate(key, admin, input);
    if (admin) {
      const user = await employee();
      if (!user) fail("UNAUTHENTICATED");
      if (resource === "orders" && n === 3 && part === "status" && edit) {
        const body = z.strictObject({ status }).parse(input);
        return Response.json(await transition(pathId.parse(key), body.status));
      }
      if (user.role !== "ADMIN") fail("FORBIDDEN");
      if (resource === "products") {
        if (post && n === 1)
          return Response.json(
            await db.products.create({
              data: product.parse(input),
              select: { prodID: true },
            }),
            { status: 201 },
          );
        if (n === 2 && (edit || remove)) {
          const data = remove ? { isActive: false } : patch.parse(input);
          const result = await db.products.update({
            where: { prodID: pathId.parse(key) },
            data,
          });
          return remove
            ? new Response(null, { status: 204 })
            : Response.json(result);
        }
      }
    } else {
      const user = await customer();
      if (!user) fail("UNAUTHENTICATED");
      const { custID } = user;
      if (resource === "cart" && key === "items") {
        if (post && n === 2) {
          const body = quantity.extend({ prodID: id }).parse(input);
          return Response.json(
            await changeCart(custID, body.prodID, body.qty, true),
          );
        }
        if (n === 3) {
          const prodID = pathId.parse(part);
          if (edit)
            return Response.json(
              await changeCart(
                custID,
                prodID,
                quantity.parse(input).qty,
                false,
              ),
            );
          if (remove) {
            await db.cartItems.delete({
              where: { custID_prodID: { custID, prodID } },
            });
            return new Response(null, { status: 204 });
          }
        }
      }
      if (resource === "orders" && post && n === 1) {
        const body = z
          .strictObject({
            shipAddr: address,
            expectedTotal: z.int().nonnegative(),
          })
          .parse(input);
        return Response.json(
          await checkout(custID, body.shipAddr, body.expectedTotal),
          { status: 201 },
        );
      }
    }
    fail("NOT_FOUND");
  } catch (e) {
    return errorResponse(e);
  }
}
export { handle as POST, handle as PATCH, handle as DELETE };

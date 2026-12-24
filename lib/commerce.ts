import { db } from "./db";
import { fail } from "./errors";
import { nextStatus, status, type Status } from "./schema";
import type { Products } from "@prisma/client";
type Line = { qty: number; product: Products };
export function total(items: Line[]) {
  return items.reduce((sum, i) => sum + i.qty * i.product.prodPrice, 0);
}
export function warning({ product, qty }: Line) {
  return !product.isActive
    ? "판매 중지"
    : product.stock < qty
      ? "재고 부족"
      : "";
}
export function changeCart(
  custID: number,
  prodID: number,
  qty: number,
  add: boolean,
) {
  const where = { custID_prodID: { custID, prodID } };
  return db.$transaction(async (tx) => {
    const item = await tx.cartItems.findUnique({ where });
    if (!item && !add) fail("NOT_FOUND");
    const product = await tx.products.findUnique({ where: { prodID } });
    if (!product) fail("NOT_FOUND");
    if (!product.isActive) fail("PRODUCT_UNAVAILABLE");
    const count = qty + (add ? (item?.qty ?? 0) : 0);
    if (count > 99 || count > product.stock) fail("OUT_OF_STOCK");
    return tx.cartItems.upsert({
      where,
      create: { custID, prodID, qty: count },
      update: { qty: count },
      select: { prodID: true, qty: true },
    });
  });
}
export function checkout(
  custID: number,
  shipAddr: string,
  expectedTotal: number,
) {
  return db.$transaction(async (tx) => {
    const items = await tx.cartItems.findMany({
      where: { custID },
      include: { product: true },
      orderBy: { prodID: "asc" },
    });
    if (!items.length) fail("EMPTY_CART");
    if (items.some((i) => !i.product.isActive)) fail("PRODUCT_UNAVAILABLE");
    const amount = total(items);
    if (amount !== expectedTotal) fail("PRICE_CHANGED");
    for (const { prodID, qty } of items) {
      const changed = await tx.products.updateMany({
        where: { prodID, isActive: true, stock: { gte: qty } },
        data: { stock: { decrement: qty } },
      });
      if (!changed.count) fail("OUT_OF_STOCK");
    }
    const order = await tx.orders.create({
      data: {
        custID,
        shipAddr,
        totalAmount: BigInt(amount),
        details: {
          create: items.map(({ product, qty }) => ({
            prodID: product.prodID,
            prodName: product.prodName,
            price: product.prodPrice,
            qty,
          })),
        },
      },
      select: { orderID: true },
    });
    await tx.cartItems.deleteMany({ where: { custID } });
    return order;
  });
}
export function transition(orderID: number, target: Status) {
  return db.$transaction(async (tx) => {
    const order = await tx.orders.findUnique({
      where: { orderID },
      include: { details: true },
    });
    if (!order) fail("NOT_FOUND");
    const current = status.parse(order.status);
    if (!nextStatus[current].includes(target))
      fail("INVALID_STATUS_TRANSITION");
    const changed = await tx.orders.updateMany({
      where: { orderID, status: current },
      data: { status: target },
    });
    if (!changed.count) fail("INVALID_STATUS_TRANSITION");
    if (target === "CANCELLED")
      for (const { prodID, qty } of order.details) {
        const updated = await tx.products.updateMany({
          where: { prodID, stock: { lte: 99999 - qty } },
          data: { stock: { increment: qty } },
        });
        if (!updated.count) fail("VALIDATION_ERROR");
      }
    return { orderID, status: target };
  });
}

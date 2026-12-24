import "dotenv/config";
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../lib/db";
import { product, id, labels } from "../lib/schema";

async function seed() {
  if (process.env.NODE_ENV === "production")
    throw Error("production에서는 시드를 실행할 수 없습니다.");
  console.log("주의: 기존 쇼핑몰 데이터를 모두 삭제하고 샘플로 교체합니다.");
  const source = JSON.parse(await readFile("seed-data/products.json", "utf8"));
  const rows = z
    .array(product.extend({ prodID: id }).strip())
    .length(100)
    .parse(source);
  if (
    new Set(rows.map((p) => p.prodName)).size !== 100 ||
    rows.filter((p) => !p.stock).length < 2
  )
    throw Error("상품명 또는 품절 데이터 오류");
  const images = ["laptop", "phone", "parts"];
  const passwords = await Promise.all(
    ["Admin1234!", "Staff1234!", ...Array<string>(5).fill("Demo1234!")].map(
      (p) => bcrypt.hash(p, 12),
    ),
  );
  await db.$transaction(
    async (tx) => {
      await tx.cartItems.deleteMany();
      await tx.orders.deleteMany();
      await tx.products.deleteMany();
      await tx.categories.deleteMany();
      await tx.customers.deleteMany();
      await tx.employees.deleteMany();
      await tx.categories.createMany({
        data: ["노트북", "휴대폰", "PC부품"].map((cateName, i) => ({
          cateID: i + 1,
          cateName,
          sortOrder: i + 1,
        })),
      });
      await tx.products.createMany({
        data: rows.map((p, i) => ({
          ...p,
          prodImage: p.prodImage || "/images/" + images[p.cateID - 1] + ".svg",
          createdAt: new Date(Date.now() - ((i * 37) % 100) * 60000),
        })),
      });
      await tx.employees.createMany({
        data: [
          {
            empLoginId: "admin",
            empName: "윤다온",
            empTitle: "점장",
            role: "ADMIN",
            empPwdHash: passwords[0],
          },
          {
            empLoginId: "staff",
            empName: "한유진",
            empTitle: "주문 담당",
            role: "STAFF",
            empPwdHash: passwords[1],
          },
        ],
      });
      const names = ["이하늘", "김새봄", "오지우", "민가온", "박서율"];
      const customers = [];
      for (const [i, custName] of names.entries())
        customers.push(
          await tx.customers.create({
            data: {
              custName,
              custAddr: "서울시 가상구 별빛로 " + (i + 1) + "길 12",
              custLoginId: "demo0" + (i + 1),
              custPwdHash: passwords[i + 2],
              createdAt: new Date(Date.now() - 30 * 86400000),
            },
          }),
        );
      for (let i = 0; i < 10; i++) {
        const { custID, custAddr } = customers[(i * 3 + Math.floor(i / 5)) % 5];
        const details = rows
          .slice(i * 9, i * 9 + 1 + (i % 3))
          .map(({ prodID, prodName, prodPrice }, j) => ({
            prodID,
            prodName,
            price: prodPrice,
            qty: j + 1,
          }));
        await tx.orders.create({
          data: {
            custID,
            shipAddr: custAddr,
            orderDate: new Date(Date.now() - i * 86400000),
            status: Object.keys(labels)[i % 5],
            totalAmount: BigInt(
              details.reduce((s, d) => s + d.qty * d.price, 0),
            ),
            details: { create: details },
          },
        });
      }
    },
    { timeout: 20000 },
  );
}
seed().finally(() => db.$disconnect());

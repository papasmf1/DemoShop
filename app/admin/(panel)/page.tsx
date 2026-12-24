import { operator } from "@/lib/session";
import { db } from "@/lib/db";
import { labels } from "@/lib/schema";
import { OrderList } from "@/components/orders";
import Link from "next/link";
export default async function Dashboard() {
  await operator();
  const active = await db.products.count({ where: { isActive: true } });
  const sold = await db.products.count({ where: { isActive: true, stock: 0 } });
  const groups = await db.orders.groupBy({ by: ["status"], _count: true });
  return (
    <>
      <h1>대시보드</h1>
      <div className="stats">
        <Link href="/admin/products">
          판매 중 상품<h2>{active}</h2>
        </Link>
        <Link href="/admin/products">
          품절 상품<h2>{sold}</h2>
        </Link>
        {Object.entries(labels).map(([s, l]) => (
          <Link key={s} href={"/admin/orders?status=" + s}>
            {l}
            <h2>{groups.find((g) => g.status === s)?._count ?? 0}</h2>
          </Link>
        ))}
      </div>
      <OrderList searchParams={Promise.resolve({})} admin recent />
    </>
  );
}

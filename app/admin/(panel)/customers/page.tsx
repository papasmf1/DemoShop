import { db } from "@/lib/db";
import { operator } from "@/lib/session";
import { Denied } from "@/components/editor";
import { date, filters, Pages, type Listing } from "@/components/common";
export default async function Customers({ searchParams }: Listing) {
  if ((await operator()).role !== "ADMIN") return <Denied />;
  const query = await searchParams;
  const { skip, take } = filters(query);
  const items = await db.customers.findMany({
    skip,
    take,
    orderBy: { custID: "desc" },
    select: {
      custLoginId: true,
      custName: true,
      custAddr: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
  });
  return (
    <>
      <h1>고객 목록</h1>
      <div className="tableBox">
        <table>
          <thead>
            <tr>
              <th>아이디</th>
              <th>이름</th>
              <th>주소</th>
              <th>가입일</th>
              <th>주문 수</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.custLoginId}>
                <td>{c.custLoginId}</td>
                <td>{c.custName}</td>
                <td>{c.custAddr}</td>
                <td>{date(c.createdAt)}</td>
                <td>{c._count.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pages query={query} count={await db.customers.count()} />
    </>
  );
}

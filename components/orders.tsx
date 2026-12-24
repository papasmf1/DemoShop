import { db } from "@/lib/db";
import { operator, shopper } from "@/lib/session";
import { won } from "@/lib/utils";
import { labels, nextStatus, status } from "@/lib/schema";
import { date, key, filters, badge, Pages, type Listing } from "./common";
import { Form } from "./form";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function OrderList({
  searchParams,
  admin = false,
  recent = false,
}: Listing & { admin?: boolean; recent?: boolean }) {
  let custID: number | undefined;
  if (admin) await operator();
  else custID = (await shopper()).custID;
  const query = await searchParams;
  const { skip, take, status: state } = filters(query, admin ? 20 : 12);
  const where = { custID, status: admin ? state : undefined };
  const orders = await db.orders.findMany({
    where,
    skip,
    take: recent ? 5 : take,
    orderBy: [{ orderDate: "desc" }, { orderID: "desc" }],
    include: { customer: { select: { custName: true } } },
  });
  const count = await db.orders.count({ where });
  return (
    <>
      {recent ? (
        <h2>최근 주문</h2>
      ) : (
        <h1>
          {admin ? "주문 관리" : "내 주문"} <em>{count}</em>
        </h1>
      )}
      {admin && !recent && (
        <nav className="tabs">
          <Link href="/admin/orders" aria-current={!state ? "page" : undefined}>
            전체
          </Link>
          {Object.entries(labels).map(([s, l]) => (
            <Link
              key={s}
              aria-current={state === s ? "page" : undefined}
              href={"?status=" + s}
            >
              {l}
            </Link>
          ))}
        </nav>
      )}
      <div className="tableBox">
        <table>
          <thead>
            <tr>
              <th>주문 번호</th>
              {admin && <th>고객</th>}
              <th>주문 일시</th>
              <th>총액</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.orderID}>
                <td>
                  <Link href={(admin ? "/admin" : "") + "/orders/" + o.orderID}>
                    #{o.orderID} 상세
                  </Link>
                </td>
                {admin && <td>{o.customer.custName}</td>}
                <td>{date(o.orderDate)}</td>
                <td>{won(o.totalAmount)}</td>
                <td>{badge(o.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(!recent || !count) && <Pages count={count} query={query} size={take} />}
    </>
  );
}
export type OrderProps = { params: Promise<{ orderID: string }> };
export async function OrderView({
  params,
  admin = false,
}: OrderProps & { admin?: boolean }) {
  let custID: number | undefined;
  if (admin) await operator();
  else custID = (await shopper()).custID;
  const orderID = key((await params).orderID);
  const o = await db.orders.findFirst({
    where: { orderID, custID },
    include: {
      details: true,
      customer: { select: { custName: true, custLoginId: true } },
    },
  });
  if (!o) notFound();
  return (
    <div className="stack">
      <Link href={admin ? "/admin/orders" : "/orders"}>← 주문 목록</Link>
      <div className="row">
        <h1>주문 #{orderID}</h1>
        {badge(o.status)}
      </div>
      <p>{date(o.orderDate)}</p>
      <section className="panel stack">
        {admin && (
          <p>
            고객　{o.customer.custName} ({o.customer.custLoginId})
          </p>
        )}
        <p>배송지　{o.shipAddr}</p>
        {o.details.map((d) => (
          <div className="line" key={d.prodID}>
            <div className="grow">
              <h3>{d.prodName}</h3>
              <small>
                {won(d.price)} × {d.qty}개
              </small>
            </div>
            <strong>{won(d.price * d.qty)}</strong>
          </div>
        ))}
        <h2 className="text-right">총액　{won(o.totalAmount)}</h2>
      </section>
      {admin && (
        <div className="row">
          {nextStatus[status.parse(o.status)].map((s) => (
            <Form
              key={s}
              url={"admin/orders/" + orderID + "/status"}
              method="PATCH"
              label={labels[s]}
              secondary={s === "CANCELLED"}
              question={
                s === "CANCELLED"
                  ? "주문을 취소하고 재고를 복원하시겠습니까?"
                  : undefined
              }
            >
              <input type="hidden" name="status" value={s} />
            </Form>
          ))}
        </div>
      )}
    </div>
  );
}

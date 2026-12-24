import { operator } from "@/lib/session";
import { db } from "@/lib/db";
import { won } from "@/lib/utils";
import { filters, SearchBar, Pages, type Listing } from "@/components/common";
import { Form } from "@/components/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
export default async function Products({ searchParams }: Listing) {
  const admin = (await operator()).role === "ADMIN";
  const query = await searchParams;
  const { q, skip, take } = filters(query);
  const where = { prodName: { contains: q } };
  const items = await db.products.findMany({
    where,
    include: { category: true },
    orderBy: { prodID: "desc" },
    skip,
    take,
  });
  const count = await db.products.count({ where });
  return (
    <>
      <div className="heading">
        <h1>
          상품 관리 <em>{count}</em>
        </h1>
        {admin && (
          <Button asChild>
            <Link href="/admin/products/new">상품 등록</Link>
          </Button>
        )}
      </div>
      <SearchBar query={query} />
      <div className="tableBox">
        <table>
          <thead>
            <tr>
              <th>번호</th>
              <th>카테고리</th>
              <th>상품명</th>
              <th>가격</th>
              <th>재고</th>
              <th>상태</th>
              {admin && <th>관리</th>}
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.prodID}>
                <td>{p.prodID}</td>
                <td>{p.category.cateName}</td>
                <td>{p.prodName}</td>
                <td>{won(p.prodPrice)}</td>
                <td>{p.stock}</td>
                <td>
                  {!p.isActive ? "판매 중지" : p.stock ? "판매 중" : "품절"}
                </td>
                {admin && (
                  <td>
                    <div className="row">
                      <Link href={"/admin/products/" + p.prodID + "/edit"}>
                        수정
                      </Link>
                      {p.isActive && (
                        <Form
                          url={"admin/products/" + p.prodID}
                          method="DELETE"
                          label="판매 중지"
                          secondary
                          question="판매를 중지하시겠습니까?"
                        />
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pages query={query} count={count} />
    </>
  );
}

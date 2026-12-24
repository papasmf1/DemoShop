import { operator } from "@/lib/session";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { Form } from "./form";
import { key } from "./common";
export function Denied() {
  return (
    <div className="empty">
      <h1>접근 불가</h1>ADMIN 권한이 필요합니다.
    </div>
  );
}
export async function Editor({ prodID }: { prodID?: string }) {
  if ((await operator()).role !== "ADMIN") return <Denied />;
  const p = prodID
    ? await db.products.findUnique({ where: { prodID: key(prodID) } })
    : null;
  if (prodID && !p) notFound();
  const categories = await db.categories.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return (
    <>
      <h1>상품 {p ? "수정" : "등록"}</h1>
      <div className="panel editor">
        <Form
          url={"admin/products" + (p ? "/" + p.prodID : "")}
          method={p ? "PATCH" : "POST"}
          label="저장"
          to="/admin/products"
        >
          <label>
            카테고리
            <select name="cateID" defaultValue={p?.cateID}>
              {categories.map((c) => (
                <option value={c.cateID} key={c.cateID}>
                  {c.cateName}
                </option>
              ))}
            </select>
          </label>
          <label>
            상품명
            <input
              name="prodName"
              required
              maxLength={100}
              defaultValue={p?.prodName}
            />
          </label>
          <label>
            설명
            <textarea
              name="prodDesc"
              maxLength={2000}
              defaultValue={p?.prodDesc}
            />
          </label>
          <label>
            가격 (원)
            <input
              name="prodPrice"
              type="number"
              required
              min={0}
              max={100000000}
              defaultValue={p?.prodPrice}
            />
          </label>
          <label>
            재고
            <input
              name="stock"
              type="number"
              required
              min={0}
              max={99999}
              defaultValue={p?.stock}
            />
          </label>
          <label>
            이미지 경로
            <input
              name="prodImage"
              maxLength={255}
              pattern="/images/.*"
              placeholder="/images/default.svg"
              defaultValue={p?.prodImage ?? ""}
            />
          </label>
          {p && (
            <label>
              판매 여부
              <select name="isActive" defaultValue={String(p.isActive)}>
                <option value="true">판매 중</option>
                <option value="false">판매 중지</option>
              </select>
            </label>
          )}
        </Form>
      </div>
    </>
  );
}

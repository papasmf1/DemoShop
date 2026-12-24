import { shopper } from "@/lib/session";
import { db } from "@/lib/db";
import { won } from "@/lib/utils";
import { key } from "@/components/common";
import { Picture } from "@/components/picture";
import { Form } from "@/components/form";
import { notFound } from "next/navigation";
import Link from "next/link";
export default async function Detail({
  params,
}: {
  params: Promise<{ prodID: string }>;
}) {
  await shopper();
  const p = await db.products.findUnique({
    where: { prodID: key((await params).prodID), isActive: true },
    include: { category: true },
  });
  if (!p) notFound();
  return (
    <>
      <Link href="/products">← 상품 목록</Link>
      <section className="detail panel">
        <Picture src={p.prodImage} />
        <div className="stack">
          <small>{p.category.cateName}</small>
          <h1>{p.prodName}</h1>
          <p className="whitespace-pre-line">{p.prodDesc}</p>
          <h2>{won(p.prodPrice)}</h2>
          <p>재고 {p.stock}개</p>
          <Form
            url="cart/items"
            label={p.stock ? "장바구니 담기" : "품절"}
            to="/cart"
            disabled={!p.stock}
          >
            <input type="hidden" name="prodID" value={p.prodID} />
            <label>
              수량
              <input
                name="qty"
                type="number"
                required
                min="1"
                max={Math.min(99, p.stock) || 1}
                defaultValue={1}
              />
            </label>
          </Form>
        </div>
      </section>
    </>
  );
}

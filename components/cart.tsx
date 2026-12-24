import { shopper } from "@/lib/session";
import { db } from "@/lib/db";
import { total, warning } from "@/lib/commerce";
import { won } from "@/lib/utils";
import { Picture } from "./picture";
import { Form } from "./form";
import { Button } from "./ui/button";
import Link from "next/link";
export async function Cart({ checkout = false }: { checkout?: boolean }) {
  const user = await shopper();
  const items = await db.cartItems.findMany({
    where: { custID: user.custID },
    include: { product: true },
    orderBy: { createdAt: "desc" },
  });
  const amount = total(items);
  const blocked = items.some(warning);
  return (
    <>
      <h1>
        {checkout ? "주문하기" : "장바구니"} <em>{items.length}</em>
      </h1>
      {!items.length ? (
        <div className="empty">
          장바구니가 비어 있습니다. <Link href="/products">상품 보러 가기</Link>
        </div>
      ) : (
        <div className="basket">
          <section className="panel">
            {items.map((i) => {
              const p = i.product,
                url = "cart/items/" + p.prodID;
              return (
                <div className="line" key={p.prodID}>
                  <Picture src={p.prodImage} />
                  <div className="grow">
                    <h3>{p.prodName}</h3>
                    <small>
                      {won(p.prodPrice)} × {i.qty}개
                    </small>
                    {warning(i) && (
                      <p role="alert">
                        {warning(i)} · 남은 재고 {p.stock}개
                      </p>
                    )}
                  </div>
                  <strong>{won(p.prodPrice * i.qty)}</strong>
                  {!checkout && (
                    <div className="row">
                      <Form
                        url={url}
                        method="PATCH"
                        label="변경"
                        secondary
                        disabled={!p.isActive || !p.stock}
                      >
                        <input
                          aria-label={p.prodName + " 수량"}
                          type="number"
                          min="1"
                          max="99"
                          name="qty"
                          required
                          defaultValue={i.qty}
                          key={i.qty}
                        />
                      </Form>
                      <Form url={url} method="DELETE" label="삭제" secondary />
                    </div>
                  )}
                </div>
              );
            })}
          </section>
          <aside className="panel stack">
            <div className="row between">
              총액<h2>{won(amount)}</h2>
            </div>
            {blocked && (
              <p role="alert">
                판매 중지 또는 재고 부족 상품을 수정하거나 삭제하세요.
              </p>
            )}
            {checkout ? (
              <>
                <p>데모 쇼핑몰로 실제 결제는 이루어지지 않습니다</p>
                <Form
                  url="orders"
                  label="주문 확정"
                  disabled={blocked}
                  to="/orders/:id"
                >
                  <input type="hidden" name="expectedTotal" value={amount} />
                  <label>
                    배송지
                    <textarea
                      name="shipAddr"
                      minLength={5}
                      maxLength={255}
                      required
                      defaultValue={user.custAddr}
                    />
                  </label>
                </Form>
                <Link href="/cart">장바구니 수정</Link>
              </>
            ) : blocked ? (
              <Button disabled>주문하기</Button>
            ) : (
              <Button asChild>
                <Link href="/checkout">주문하기</Link>
              </Button>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

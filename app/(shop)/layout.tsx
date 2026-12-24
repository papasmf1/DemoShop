import Link from "next/link";
import { Boxes, ShoppingBag, ReceiptText } from "lucide-react";
import { shopper } from "@/lib/session";
import { Form } from "@/components/form";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await shopper();
  return (
    <>
      <header>
        <div className="wrap row">
          <Link href="/products" className="brand">
            <Boxes />
            DemoShop
          </Link>
          <nav className="row">
            <Link href="/products">상품</Link>
            <Link href="/cart">
              <ShoppingBag size={17} />
              장바구니 <b>{user._count.cart}</b>
            </Link>
            <Link href="/orders">
              <ReceiptText size={17} />내 주문
            </Link>
          </nav>
          <div className="row account">
            {user.custName}님
            <Form secondary label="로그아웃" url="auth/logout" to="/login" />
          </div>
        </div>
      </header>
      <main className="wrap">
        {children}
        <footer className="mt-10 text-center text-sm text-slate-500">
          표시된 가격과 사양은 데모용 추정치입니다.
        </footer>
      </main>
    </>
  );
}

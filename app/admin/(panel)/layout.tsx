import Link from "next/link";
import {
  Boxes,
  LayoutDashboard,
  Package,
  ReceiptText,
  Users,
  Contact,
} from "lucide-react";
import { operator } from "@/lib/session";
import { Form } from "@/components/form";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const u = await operator();
  return (
    <div className="admin">
      <aside className="sidebar">
        <Link className="brand" href="/admin">
          <Boxes />
          DemoShop
        </Link>
        <nav>
          <Link href="/admin">
            <LayoutDashboard />
            대시보드
          </Link>
          <Link href="/admin/products">
            <Package />
            상품 관리
          </Link>
          <Link href="/admin/orders">
            <ReceiptText />
            주문 관리
          </Link>
          {u.role === "ADMIN" && (
            <>
              <Link href="/admin/customers">
                <Users />
                고객 목록
              </Link>
              <Link href="/admin/employees">
                <Contact />
                직원 목록
              </Link>
            </>
          )}
        </nav>
        <div className="stack">
          {u.empName} · {u.role}
          <Form
            url="admin/auth/logout"
            label="로그아웃"
            to="/admin/login"
            secondary
          />
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}

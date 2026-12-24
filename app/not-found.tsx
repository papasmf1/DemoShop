import Link from "next/link";
export default function Missing() {
  return (
    <div className="empty">
      <h1>404</h1>페이지를 찾을 수 없습니다. <Link href="/">처음으로</Link>
    </div>
  );
}

import "./globals.css";
export const metadata = {
  title: "DemoShop | 테크 스토어",
  description: "노트북, 휴대폰, PC부품 데모 쇼핑몰",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}

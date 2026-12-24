import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { pathId, labels, status } from "@/lib/schema";
import { Search } from "lucide-react";
export type Query = Record<string, string | string[] | undefined>;
export type Listing = { searchParams: Promise<Query> };
export function key(value: string) {
  return pathId.safeParse(value).data ?? notFound();
}
export function date(d: Date) {
  return d.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
export function badge(s: string) {
  return <span className={"badge " + s}>{labels[status.parse(s)]}</span>;
}
export function filters(q: Query, size = 20) {
  const parsed = z
    .strictObject({
      q: z.string().trim().max(100).optional(),
      page: pathId.pipe(z.number().max(100000)).optional(),
      cateID: pathId.optional(),
      sort: z.enum(["new", "asc", "desc"]).optional(),
      status: status.optional(),
    })
    .safeParse(q);
  if (!parsed.success) notFound();
  const { page = 1, ...rest } = parsed.data;
  return { ...rest, page, take: size, skip: (page - 1) * size };
}
export function url(q: Query, changes: Query) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...q, page: undefined, ...changes }))
    if (typeof v === "string" && v) params.set(k, v);
  return "?" + params;
}
export function Pages({
  query,
  count,
  size = 20,
}: {
  query: Query;
  count: number;
  size?: number;
}) {
  const { page } = filters(query, size);
  const last = Math.ceil(count / size);
  if (!count || page > last)
    return (
      <div className="empty">
        표시할 항목이 없습니다.{" "}
        {page > 1 && <Link href={url(query, {})}>첫 페이지</Link>}
      </div>
    );
  if (last < 2) return null;
  const start = Math.max(1, Math.min(page - 2, last - 4));
  const link = (i: number, title: string | number) => (
    <Link
      key={title}
      aria-current={page === i ? "page" : undefined}
      href={url(query, { page: String(i) })}
    >
      {title}
    </Link>
  );
  return (
    <nav className="pages">
      {page > 1 && link(page - 1, "이전")}
      {Array.from({ length: Math.min(last, 5) }, (_, i) =>
        link(start + i, start + i),
      )}
      {page < last && link(page + 1, "다음")}
    </nav>
  );
}
export function SearchBar({
  query,
  shop = false,
}: {
  query: Query;
  shop?: boolean;
}) {
  const { q, cateID, sort } = filters(query);
  return (
    <form className="search" key={JSON.stringify(query)}>
      {cateID && <input type="hidden" name="cateID" value={cateID} />}
      <label>
        <Search size={18} />
        <input
          aria-label="상품명 검색"
          placeholder="상품명 검색"
          name="q"
          maxLength={100}
          defaultValue={q}
        />
      </label>
      {shop && (
        <select aria-label="정렬" name="sort" defaultValue={sort}>
          <option value="new">최신순</option>
          <option value="asc">낮은 가격순</option>
          <option value="desc">높은 가격순</option>
        </select>
      )}
      <button>검색</button>
    </form>
  );
}

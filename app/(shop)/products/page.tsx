import { shopper } from "@/lib/session";
import { db } from "@/lib/db";
import { won } from "@/lib/utils";
import { Picture } from "@/components/picture";
import { Form } from "@/components/form";
import {
  filters,
  Pages,
  SearchBar,
  url,
  type Listing,
} from "@/components/common";
import Link from "next/link";
import { LayoutGrid, Laptop, Smartphone, Cpu } from "lucide-react";
export default async function Catalog({ searchParams }: Listing) {
  await shopper();
  const query = await searchParams;
  const { cateID, q, sort, skip, take } = filters(query, 12);
  const where = { isActive: true, cateID, prodName: { contains: q } };
  const [categories, items, count] = await Promise.all([
    db.categories.findMany({ orderBy: { sortOrder: "asc" } }),
    db.products.findMany({
      where,
      skip,
      take,
      include: { category: true },
      orderBy: [
        sort === "asc" || sort === "desc"
          ? { prodPrice: sort }
          : { createdAt: "desc" },
        { prodID: "desc" },
      ],
    }),
    db.products.count({ where }),
  ]);
  return (
    <>
      <div className="heading">
        <h1>
          전체 상품 <em>{count}</em>
        </h1>
        <SearchBar query={query} shop />
      </div>
      <nav className="tabs">
        {[{ cateName: "전체", cateID: 0 }, ...categories].map((c) => {
          const Icon =
            [LayoutGrid, Laptop, Smartphone, Cpu][c.cateID] || LayoutGrid;
          return (
            <Link
              key={c.cateID}
              aria-current={(cateID ?? 0) === c.cateID ? "page" : undefined}
              href={url(query, {
                cateID: c.cateID ? String(c.cateID) : undefined,
              })}
            >
              <Icon size={17} />
              {c.cateName}
            </Link>
          );
        })}
      </nav>
      <section className="catalog">
        {items.map((p) => (
          <article className="card" key={p.prodID}>
            <Link href={"/products/" + p.prodID}>
              <Picture src={p.prodImage} />
              <div className="copy">
                <small>{p.category.cateName}</small>
                <h3>{p.prodName}</h3>
              </div>
            </Link>
            <div className="row between">
              <strong>{won(p.prodPrice)}</strong>
              <Form
                url="cart/items"
                label={p.stock ? "담기" : "품절"}
                disabled={!p.stock}
                success="담았습니다"
              >
                <input type="hidden" name="prodID" value={p.prodID} />
                <input type="hidden" name="qty" value="1" />
              </Form>
            </div>
          </article>
        ))}
      </section>
      <Pages query={query} count={count} size={12} />
    </>
  );
}

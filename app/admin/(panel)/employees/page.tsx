import { db } from "@/lib/db";
import { operator } from "@/lib/session";
import { Denied } from "@/components/editor";
import { filters, Pages, type Listing } from "@/components/common";
export default async function Employees({ searchParams }: Listing) {
  if ((await operator()).role !== "ADMIN") return <Denied />;
  const query = await searchParams;
  const { skip, take } = filters(query);
  const items = await db.employees.findMany({
    skip,
    take,
    orderBy: { empId: "asc" },
    select: {
      empLoginId: true,
      empName: true,
      empTitle: true,
      role: true,
      isActive: true,
    },
  });
  return (
    <>
      <h1>직원 목록</h1>
      <div className="tableBox">
        <table>
          <thead>
            <tr>
              <th>아이디</th>
              <th>이름</th>
              <th>직함</th>
              <th>권한</th>
              <th>활성 여부</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.empLoginId}>
                <td>{e.empLoginId}</td>
                <td>{e.empName}</td>
                <td>{e.empTitle}</td>
                <td>{e.role}</td>
                <td>{e.isActive ? "활성" : "비활성"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pages query={query} count={await db.employees.count()} />
    </>
  );
}

import bcrypt from "bcryptjs";
import { db } from "./db";
import { credentials, signup, role } from "./schema";
import { issue, logout } from "./session";
import { fail } from "./errors";
export async function authenticate(
  action: string,
  staff: boolean,
  input: unknown,
) {
  if (action === "logout") {
    if (input !== undefined) fail("VALIDATION_ERROR");
    await logout(staff);
    return new Response(null, { status: 204 });
  }
  if (action === "signup" && !staff) {
    const { loginId, password, name, address } = signup.parse(input);
    const created = await db.customers.create({
      data: {
        custLoginId: loginId,
        custPwdHash: await bcrypt.hash(password, 12),
        custName: name,
        custAddr: address,
      },
      select: { custID: true },
    });
    return Response.json(created, { status: 201 });
  }
  if (action !== "login") fail("NOT_FOUND");
  const parsed = credentials.safeParse(input);
  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.code === "unrecognized_keys"))
      fail("VALIDATION_ERROR");
    fail("INVALID_CREDENTIALS");
  }
  const { loginId, password } = parsed.data;
  if (staff) {
    const user = await db.employees.findUnique({
      where: { empLoginId: loginId },
    });
    if (
      !user?.isActive ||
      !role.safeParse(user.role).success ||
      !(await bcrypt.compare(password, user.empPwdHash))
    )
      fail("INVALID_CREDENTIALS");
    await issue(true, user.empId);
    return Response.json({ name: user.empName, role: user.role });
  }
  const user = await db.customers.findUnique({
    where: { custLoginId: loginId },
  });
  if (!user || !(await bcrypt.compare(password, user.custPwdHash)))
    fail("INVALID_CREDENTIALS");
  await issue(false, user.custID);
  return Response.json({ name: user.custName });
}

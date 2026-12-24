import { redirect } from "next/navigation";
import { customer } from "@/lib/session";
export default async function Home() {
  redirect((await customer()) ? "/products" : "/login");
}

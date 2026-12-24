import { OrderList } from "@/components/orders";
import type { Listing } from "@/components/common";
export default function Page(props: Listing) {
  return <OrderList {...props} admin />;
}

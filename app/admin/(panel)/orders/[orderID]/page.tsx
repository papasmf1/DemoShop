import { OrderView, type OrderProps } from "@/components/orders";
export default function Page(props: OrderProps) {
  return <OrderView {...props} admin />;
}

import type { Metadata } from "next";
import { OrderTable } from "@/features/order";

export const metadata: Metadata = { title: "Pesanan" };

export default function OrdersPage() {
  return <OrderTable />;
}

import type { Metadata } from "next";
import { ExpenseFormScreen } from "./expense-form-screen";

export const metadata: Metadata = { title: "New expense" };

export default function Page() {
  return <ExpenseFormScreen />;
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hanuman Enterprises — Steel & Cement Inventory & Billing ERP",
  description:
    "Steel and cement stock-in, customer management, customer orders, and GST billing system for Hanuman Enterprises.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";

import "bootstrap/dist/css/bootstrap.min.css";

import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "ETS Global Language Test Booking",
  description: "Book, manage, and review language test sessions online.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): JSX.Element {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="bg-body-tertiary">
        <Navbar />
        <main className="container py-4 py-lg-5">{children}</main>
      </body>
    </html>
  );
}

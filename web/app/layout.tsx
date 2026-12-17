import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PMMC",
  description: "Photography and Movie Making Club",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

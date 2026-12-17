import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PMMC",
  description: "Photography and Movie Making Club",
};

// Runs before anything is drawn, so the page never flashes in the wrong colours.
const beforeDrawing = `
  const { dataset } = document.documentElement;
  dataset.theme = localStorage.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  if (navigator.userAgent.includes("Chrome/")) dataset.lens = "on";
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `{${beforeDrawing}}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

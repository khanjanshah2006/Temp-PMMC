import type { Metadata, Viewport } from "next";
import "./globals.css";

// The preview picture is opengraph-image.png beside this file.
export const metadata: Metadata = {
  title: "PMMC",
  description: "Private team site of the Photography and Movie Making Club",
  openGraph: { type: "website", siteName: "PMMC" },
  twitter: { card: "summary_large_image" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eff2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#101319" },
  ],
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

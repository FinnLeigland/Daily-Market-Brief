import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Vercel sets this on every deploy; it makes the link-preview image URLs absolute.
const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  openGraph: {
    type: "website",
    siteName: "Daily Market Brief",
    title: "Daily Market Brief: Macro & Equity Research Dashboard",
    description:
      "The economic cycle, recession risk, sector rotation and one up-or-down stock call per sector each day, every call graded after a month.",
  },
  twitter: { card: "summary_large_image" },
  title: {
    default: "Daily Market Brief: Macro & Equity Research Dashboard",
    template: "%s · Daily Market Brief",
  },
  description:
    "A live research dashboard: the economic cycle, recession risk, sector rotation and one up-or-down stock call per sector each day, every call graded after a month.",
};

export const viewport: Viewport = { themeColor: "#080d17" };

// Applies the saved "hide explanations / hide warnings" choices before the first paint, so nothing flashes.
const prefs = `try{var c=document.documentElement.classList;localStorage.getItem("dmb:hide-help")==="1"&&c.add("hide-help");localStorage.getItem("dmb:hide-warn")==="1"&&c.add("hide-warn")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefs }} />
      </head>
      <body className="min-h-dvh bg-bg text-ink">{children}</body>
    </html>
  );
}

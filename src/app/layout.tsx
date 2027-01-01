import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import SiteAnalytics from "../components/SiteAnalytics";
import SiteSpeedInsights from "../components/SiteSpeedInsights";
import { deploymentMetadata, PUBLIC_URL, SITE_TITLE, SITE_DESCRIPTION } from "../lib/site";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-display",
});

const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

const { indexable, base } = deploymentMetadata(process.env.VERCEL_ENV, process.env.VERCEL_URL);

export const metadata: Metadata = {
  metadataBase: base,
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: { canonical: PUBLIC_URL },
  robots: { index: indexable, follow: indexable },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Glutify",
    statusBarStyle: "default",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: "Glutify",
    url: PUBLIC_URL,
    locale: "en_CA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#faf9f4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection(); // Render document scripts with the nonce for this request.
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-body bg-glutify-bg text-glutify-ink antialiased">
        {children}
        <SiteAnalytics />
        <SiteSpeedInsights />
      </body>
    </html>
  );
}

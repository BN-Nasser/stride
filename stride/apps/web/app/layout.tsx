import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/providers/theme-provider";
import { StrideProvider } from "@/providers/stride-provider";
import { Toaster } from "sonner";
import { STRIDE_DEVELOPER } from "@stride/shared/constants/developer";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const title = "Stride — Your Life. Organized. Elevated.";
const description =
  "Tasks, habits, notes, and insights in one beautiful system across desktop, web, and mobile.";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Stride",
  description,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Windows, macOS, Linux, Web, Android, iOS",
  author: {
    "@type": "Person",
    name: STRIDE_DEVELOPER.name,
    email: STRIDE_DEVELOPER.email,
    url: STRIDE_DEVELOPER.github,
    jobTitle: STRIDE_DEVELOPER.title,
    address: { "@type": "PostalAddress", addressCountry: STRIDE_DEVELOPER.region },
  },
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: { default: title, template: "%s · Stride" },
  description,
  keywords: ["Stride", "tasks", "habits", "notes", "productivity", "Firebase", "sync"],
  authors: [{ name: "Mohamed Nasser Abdul-Hadi" }],
  openGraph: {
    title,
    description,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased min-h-screen noise`}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <StrideProvider>{children}</StrideProvider>
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}

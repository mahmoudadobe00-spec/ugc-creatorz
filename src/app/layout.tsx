import type { Metadata } from "next";
import { Lalezar, Readex_Pro } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { MobileNav } from "@/components/mobile-nav";
import { BetaNotice } from "@/components/beta-notice";
import { Track } from "@/components/track";
import { SignupPrompt } from "@/components/signup-prompt";
import { LaunchNotice } from "@/components/launch-notice";
import { Heartbeat } from "@/components/heartbeat";

const heading = Lalezar({
  variable: "--font-heading",
  subsets: ["arabic", "latin"],
  weight: "400",
});

const body = Readex_Pro({
  variable: "--font-body",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
});

const description = "منصة بتوصّل البراندات بصناع محتوى UGC والمصورين في كل محافظات مصر. انشر طلبك واستقبل عروض. مجاني و0% عمولة.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "UGC Creatorz | صناع المحتوى والمصورين في مصر",
  description,
  openGraph: {
    title: "UGC Creatorz — محتوى حقيقي من ناس حقيقيين",
    description,
    locale: "ar_EG",
    type: "website",
    siteName: "UGC Creatorz",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-20 font-sans md:pb-0">
        {/* Apply the saved theme before the page shows, so light mode doesn't flash dark. */}
        <Script id="theme" strategy="beforeInteractive">
          {`try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`}
        </Script>
        <BetaNotice />
        {children}
        <MobileNav />
        <Track />
        <SignupPrompt />
        <LaunchNotice />
        <Heartbeat />
      </body>
    </html>
  );
}

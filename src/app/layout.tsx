import type { Metadata } from "next";
import { Lalezar, Readex_Pro } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { MobileNav } from "@/components/mobile-nav";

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

export const metadata: Metadata = {
  title: "UGC Creatorz | صناع المحتوى والمصورين في مصر",
  description:
    "منصة بتوصّل البراندات بصناع محتوى UGC والمصورين في كل محافظات مصر. انشر طلبك واستقبل عروض.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-20 font-sans md:pb-0">
        {/* Apply the saved theme before the page shows, so light mode doesn't flash dark. */}
        <Script id="theme" strategy="beforeInteractive">
          {`try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`}
        </Script>
        {children}
        <MobileNav />
      </body>
    </html>
  );
}

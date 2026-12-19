import localFont from "next/font/local";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import TextReveal from "@/components/TextReveal";
import WhatsAppFloatingButton from "@/components/WhatsAppFloatingButton";
import StripeTransition from "@/components/StripeTransition";
import "./globals.css";

const suisseIntl = localFont({
  src: "../../public/fonts/SuisseIntl-Medium.ttf",
  variable: "--font-suisse",
  weight: "500",
  display: "swap",
});

const geistMono = localFont({
  src: "../../public/fonts/GeistMono-Regular.ttf",
  variable: "--font-geist-mono",
  weight: "400",
  display: "swap",
});

export const metadata = {
  title: "Dostan Machines",
  description: "Industrial machinery engineering and manufacturing.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${suisseIntl.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="isolate min-h-full flex flex-col overflow-x-hidden">
        <SmoothScroll />
        <Navbar />
        {/* Positioned and opaque so it scrolls over the footer, which sits
            sticky behind it (see Footer). No z-index here on purpose: that
            would make <main> a stacking context and trap full-screen
            overlays inside it (e.g. the hero loader) beneath the navbar. */}
        <main className="relative flex-1 bg-surface">{children}</main>
        <TextReveal />
        <Footer />
        <WhatsAppFloatingButton />
        <StripeTransition />
      </body>
    </html>
  );
}

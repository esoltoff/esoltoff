import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Eggersmann USA — Sample & Care Order Portal",
  description: "Order material samples and care products from Eggersmann USA.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <CartProvider>
          <Nav />
          <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}

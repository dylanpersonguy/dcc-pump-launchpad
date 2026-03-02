import "@/styles/globals.css";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "DCC Pump — Token Launchpad",
  description: "Launch and trade tokens instantly on DecentralChain with bonding curve liquidity.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-dcc-dark text-dcc-text">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#12122A",
              color: "#DFE6E9",
              border: "1px solid #1E1E3F",
            },
          }}
        />
      </body>
    </html>
  );
}

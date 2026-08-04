import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ok Reads", template: "%s · Ok Reads" },
  description: "A calm, private home for your reading life.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="antialiased">
        <QueryProvider>
          {children}
        </QueryProvider>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}



import type { Metadata } from "next";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ok Reads", template: "%s · Ok Reads" },
  description: "A calm, private home for your reading life.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://saltlab.dev/fonts/geist-mono.css" />
      </head>
      <body className="antialiased">
        <QueryProvider>
          {children}
        </QueryProvider>
        <Toaster richColors position="bottom-right" style={{ fontFamily: "var(--font-sans)" }} />
      </body>
    </html>
  );
}



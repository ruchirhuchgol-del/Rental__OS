import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rental Living OS - Shared Living Management",
  description: "Modern fintech-style platform for shared living management in India. Track expenses, simplify settlements, and manage your rental home.",
  keywords: ["Rental", "Shared Living", "Expenses", "Splitwise", "UPI", "India", "PG", "Co-living"],
  authors: [{ name: "Rental Living OS Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Rental Living OS",
    description: "Financial operating system for shared living in India",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
        suppressHydrationWarning
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}

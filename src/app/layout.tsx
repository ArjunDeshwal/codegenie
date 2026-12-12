import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { Geist, Geist_Mono } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { siteConfig } from "@/config/site";
import { TRPCReactProvider } from "@/trpc/client";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  icons: {
    icon: [
      {
        href: "/logo.svg",
        url: "/logo.svg",
      },
    ],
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
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ClerkProvider
          appearance={{
            variables: {
              colorPrimary: "#081526",
              colorBackground: "#ffffff",
              colorText: "#101114",
              fontFamily: "var(--font-geist-sans), Arial, sans-serif",
              fontFamilyButtons: "var(--font-geist-sans), Arial, sans-serif",
            },
          }}
        >
          <TRPCReactProvider>
            <TooltipProvider delayDuration={250}>
              <ThemeProvider
                enableSystem={false}
                forcedTheme="light"
                attribute="class"
                defaultTheme="light"
                disableTransitionOnChange
              >
                <Toaster theme="light" richColors position="bottom-right" />
                {children}
              </ThemeProvider>
            </TooltipProvider>
          </TRPCReactProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}

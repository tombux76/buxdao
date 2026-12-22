import type { Metadata } from "next";
import localFont from "next/font/local";
import { AppShell } from "@/components/layout/AppShell";
import { AuthSessionProvider } from "@/components/auth/AuthSessionProvider";
import { HubAuthSync } from "@/components/hub/HubAuthSync";
import { WalletProviders } from "@/components/wallet/WalletProviders";
import { LinkedWalletsProvider } from "@/hooks/useLinkedWallets";
import { site } from "@/content/site";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin-wght.woff2",
  variable: "--font-space-grotesk",
  display: "swap",
  weight: "300 700",
});

const syne = localFont({
  src: "./fonts/syne-latin-wght.woff2",
  variable: "--font-syne",
  display: "swap",
  weight: "400 800",
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin-wght.woff2",
  variable: "--font-geist-mono",
  display: "swap",
  weight: "100 900",
});

const metadataBaseUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  metadataBase: new URL(metadataBaseUrl),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.png", type: "image/png", sizes: "120x120" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: [{ url: "/og/default.png", alt: site.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: ["/og/default.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${syne.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">
        <AuthSessionProvider>
          <WalletProviders>
            <LinkedWalletsProvider>
              <HubAuthSync />
              <AppShell>{children}</AppShell>
            </LinkedWalletsProvider>
          </WalletProviders>
        </AuthSessionProvider>
      </body>
    </html>
  );
}

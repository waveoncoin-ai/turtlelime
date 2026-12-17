import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import "./globals.css";

const plusJakartaSans = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-italic.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

const spaceGrotesk = localFont({
  src: "../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  weight: "300 700",
  variable: "--font-space",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Turtlelime® — Creative Branding & Web Development Studio",
    template: "%s | Turtlelime®",
  },
  description:
    "Turtlelime is a creative studio specialized in interactive design, brand identity, packaging, and modern web development. First an idea.",
  keywords: [
    "Turtlelime",
    "creative agency",
    "brand identity",
    "custom web development",
    "UI/UX design",
    "brand packaging",
    "CMS development",
    "e-commerce development",
  ],
  openGraph: {
    title: "Turtlelime® — First an idea.",
    description:
      "Creative studio specialized in interactive design, brand identity, packaging, and modern web development.",
    type: "website",
    locale: "en_US",
    siteName: "Turtlelime",
    images: [
      {
        url: "/media/hero-turtle-desktop-poster.jpg",
        width: 1280,
        height: 720,
        alt: "Turtlelime creative studio mascot",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Turtlelime® — First an idea.",
    description:
      "Creative studio specialized in interactive design, brand identity, packaging, and web development.",
    images: ["/media/hero-turtle-desktop-poster.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#091d07",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="/models/turtle-animated-albedo-1k.jpg"
          media="(max-width: 899px)"
        />
        <link
          rel="preload"
          as="fetch"
          crossOrigin="anonymous"
          href="/models/turtle-animated-mobile.tmesh"
          media="(max-width: 899px)"
        />
        <link
          rel="preload"
          as="image"
          href="/models/turtle-animated-albedo-2k.jpg"
          media="(min-width: 900px)"
        />
        <link
          rel="preload"
          as="fetch"
          crossOrigin="anonymous"
          href="/models/turtle-animated-hd.tmesh"
          media="(min-width: 900px)"
        />
      </head>
      <body className="min-h-screen bg-[#091d07] text-white antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#d2ff00] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#091d07]"
        >
          Skip to main content
        </a>
        <SmoothScrollProvider />
        {children}
      </body>
    </html>
  );
}

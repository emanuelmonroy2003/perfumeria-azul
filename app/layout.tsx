import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://perfumeria-azul.vercel.app";

// El catálogo, los pedidos y la configuración viven en Vercel Blob y deben leerse
// siempre del origen, nunca de la caché de datos de Next.js.
export const fetchCache = "force-no-store";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Perfumería Azul | Fragancias que dejan huella",
    template: "%s | Perfumería Azul",
  },
  description:
    "Descubre Azul Nº 01 y una colección de fragancias de autor. Encuentra tu firma olfativa y haz tu pedido de forma fácil por WhatsApp.",
  keywords: [
    "perfumería",
    "perfumes",
    "fragancias de autor",
    "Perfumería Azul",
    "perfumes Colombia",
    "eau de parfum",
    "regalos perfumados",
  ],
  authors: [{ name: "Perfumería Azul" }],
  creator: "Perfumería Azul",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_CO",
    url: "/",
    siteName: "Perfumería Azul",
    title: "Perfumería Azul | El arte de estar presente",
    description:
      "Fragancias de autor que se quedan en la memoria. Descubre la colección de Perfumería Azul y encuentra tu firma invisible.",
    images: [
      {
        url: "/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "Perfumería Azul — El arte de estar presente",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Perfumería Azul | El arte de estar presente",
    description: "Fragancias de autor para dejar huella. Descubre tu firma invisible.",
    images: ["/og-cover.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#17243e",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CO">
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js');" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

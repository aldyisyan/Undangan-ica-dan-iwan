import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Undangan Pernikahan Ica & Iwan — 21 November 2026",
  description:
    "Undangan pernikahan digital Ica & Iwan — Sabtu, 21 November 2026. Akad pukul 09.00 dan resepsi pukul 11.00 di The Tribrata Darmawangsa, Jakarta.",
  icons: {
    icon: "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='14'%20fill='%23FDFBF7'/%3E%3Crect%20x='4.5'%20y='4.5'%20width='55'%20height='55'%20rx='10.5'%20fill='none'%20stroke='%23B5533C'%20stroke-width='3'/%3E%3Ctext%20x='32'%20y='42'%20text-anchor='middle'%20font-family='Georgia,serif'%20font-size='30'%20font-weight='700'%20fill='%23B5533C'%3EI%26I%3C/text%3E%3C/svg%3E",
  },
};

export const viewport: Viewport = {
  themeColor: "#FDFBF7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@400..700&family=Fraunces:ital,wght@0,400..700;1,400..700&family=Gochi+Hand&family=Karla:ital,wght@0,300..700;1,300..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

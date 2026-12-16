import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ambua Nest Realty — Property & Rental Workspace",
  description:
    "Track plots, units, tenants, rent collection, requests and notices for your rental portfolio.",
  applicationName: "Ambua Nest Realty",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icons/icon-512.png", type: "image/png" }],
    apple: [{ url: "/icons/icon-512.png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Ambua Nest",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#062c1e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}

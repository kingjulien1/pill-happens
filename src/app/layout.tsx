import { ViewportEffects } from "@/components/layout/viewport-effects";
import { RefreshIntro } from "@/components/intro/refresh-intro";
import { REFRESH_INTRO_BOOT } from "@/components/intro/refresh-intro-boot";
import type { Metadata, Viewport } from "next";
import { JournalBackground } from "@/components/layout/journal-background";
import { PwaProvider } from "@/providers/pwa-provider";
import { AppearanceHead } from "@/components/layout/appearance-head";
import {
  AppearanceProvider,
  AppearanceToaster,
} from "@/providers/appearance-provider";
import { APP_CANVAS_BY_MODE } from "@/lib/app-theme";
import { PAGE_REFRESH_BOOT_SCRIPT } from "@/lib/navigation/page-refresh-handoff";
import "./globals.css";
import "./brand-mark.css";
import "./layout-spacing.css";
import "./menu-surfaces.css";
import "./choice-menus.css";
import "./action-button-palette.css";

export const metadata: Metadata = {
  title: {
    default: "Pill happens · One day at a time",
    template: "%s · Pill happens",
  },
  description: "A quiet, private space to keep track. One day at a time.",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Pill happens",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    apple: [
      {
        url: "/icons/app/apple-touch-icon.png?v=brand-spectrum",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    {
      media: "(prefers-color-scheme: light)",
      color: APP_CANVAS_BY_MODE.light.base,
    },
    {
      media: "(prefers-color-scheme: dark)",
      color: APP_CANVAS_BY_MODE.dark.base,
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <AppearanceHead />
        <script
          data-page-refresh-boot
          dangerouslySetInnerHTML={{ __html: PAGE_REFRESH_BOOT_SCRIPT }}
        />
        <script dangerouslySetInnerHTML={{ __html: REFRESH_INTRO_BOOT }} />
      </head>
      <body>
        <ViewportEffects />
        <RefreshIntro />
        <AppearanceProvider>
          <PwaProvider>
            <JournalBackground />
            {children}
            <AppearanceToaster />
          </PwaProvider>
        </AppearanceProvider>
      </body>
    </html>
  );
}

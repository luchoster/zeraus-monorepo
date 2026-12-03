import "../public/css/styles.css";
import "react-toastify/dist/ReactToastify.css";
import "../public/css/zeraus.css";
import SiteChrome from "@/components/layout/SiteChrome";
import SiteFooter from "@/components/footers/SiteFooter";
import { SanityLive, sanityFetch } from "@/sanity/live";
import { SITE_SETTINGS_QUERY } from "@/sanity/queries";
import type { Metadata, Viewport } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://zera.us";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ZERAus | Digital Studio",
    template: "%s | ZERAus",
  },
  description:
    "ZERAus is a digital studio in Las Vegas building websites, software, integrations and brands.",
  manifest: "/favicon/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/favicon/apple-touch-icon.png",
    other: [{ rel: "mask-icon", url: "/favicon/safari-pinned-tab.svg", color: "#000000" }],
  },
  openGraph: {
    type: "website",
    siteName: "ZERAus",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    site: "@Zeraus_Studio",
  },
};

export const viewport: Viewport = {
  themeColor: "#191919",
};

function themeBootScript(defaultTheme: "light" | "dark", showToggle: boolean) {
  const def = JSON.stringify(defaultTheme);
  if (showToggle) {
    return `(function(){try{var d=${def};var s=localStorage.getItem("color-scheme");var scheme=(s==="light"||s==="dark")?s:d;document.documentElement.setAttribute("color-scheme",scheme);}catch(e){document.documentElement.setAttribute("color-scheme",${def});}})();`;
  }
  return `(function(){document.documentElement.setAttribute("color-scheme",${def});})();`;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { data: settings } = await sanityFetch({ query: SITE_SETTINGS_QUERY });
  const defaultTheme: "light" | "dark" =
    settings?.defaultTheme === "light" || settings?.defaultTheme === "dark"
      ? settings.defaultTheme
      : settings?.defaultColorScheme === "light"
        ? "light"
        : "dark";
  const showThemeToggle = settings?.showThemeToggle !== false;

  return (
    <html suppressHydrationWarning lang="en" className="no-touch" {...{ "color-scheme": defaultTheme }}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript(defaultTheme, showThemeToggle) }} />
      </head>
      <body>
        <SiteChrome>
          {children}
          <SiteFooter />
        </SiteChrome>
        <SanityLive />
      </body>
    </html>
  );
}

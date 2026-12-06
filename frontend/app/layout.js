import { siteOrigin, siteTitle, siteDescription } from "../lib/seo";
import { getPosts } from "../sanity/data";
import { Inter, Fira_Mono, IBM_Plex_Sans_KR, Goudy_Bookletter_1911, Doto } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import Header from "../components/layout/Header"
import SiteFooter from "../components/layout/SiteFooter"
import { ThemeProvider } from "next-themes";
import { CategoryProvider } from "../context/category"
import { SearchTagProvider } from "../context/searchTag"
import { ServiceProvider } from "../context/ServiceContext"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

const goudy = Goudy_Bookletter_1911({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-goudy",
  display: "swap",
});

const doto = Doto({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-doto",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const firaMono = Fira_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-fira-mono",
});

const plexSans = IBM_Plex_Sans_KR({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-plex-sans",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata = {
  icons: {
    icon: { url: "/new_logo_circle.png", type: "image/png" },
    shortcut: "/new_logo_circle.png",
    apple: "/new_logo_circle.png",
  },
  metadataBase: new URL(siteOrigin),
  title: siteTitle,
  description: siteDescription,
};

export default async function RootLayout({ children }) {
  const posts = await getPosts();

  return (
    <html
      lang="en"
      className={`${goudy.variable} ${inter.variable} ${firaMono.variable} ${plexSans.variable} ${doto.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
      <ThemeProvider
        attribute="class"
        enableSystem
        defaultTheme="system"
      >
          <Header posts={posts} />
          <ServiceProvider>
            <SearchTagProvider>
              <CategoryProvider>
                {children}
              </CategoryProvider>
            </SearchTagProvider>
          </ServiceProvider>
          <SiteFooter />
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            duration: 2500,
            classNames: {
              toast:
                "!rounded-full !px-5 !py-5 !border !border-white/30 !bg-white/20 !backdrop-blur-xl !shadow-[0_8px_30px_rgba(0,0,0,0.12)] !text-dark animate-toast-pop flex items-center justify-center",
              title: "!text-sm !font-semibold",
              description: "!text-xs !opacity-80",
            },
          }}
        />
          <Analytics />
          <SpeedInsights />
      </ThemeProvider>
      </body>
    </html>
  );
}

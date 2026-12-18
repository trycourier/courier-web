import type { Metadata } from "next";
import { Geist, Geist_Mono, Poppins, Montserrat, Playfair_Display, Raleway } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { API_KEY_SCRUB_SCRIPT } from "@/app/lib/api-key-scrub";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const raleway = Raleway({
  variable: "--font-raleway",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Courier Inbox Demo",
  description: "Design and customize your Courier Inbox components",
  icons: {
    icon: [
      { url: '/inbox-demo/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/inbox-demo/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/inbox-demo/favicon/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/inbox-demo/favicon/favicon.ico', sizes: 'any' },
    ],
    apple: [
      { url: '/inbox-demo/favicon/apple-icon-57x57.png', sizes: '57x57', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-60x60.png', sizes: '60x60', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-72x72.png', sizes: '72x72', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-76x76.png', sizes: '76x76', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-114x114.png', sizes: '114x114', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-120x120.png', sizes: '120x120', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-144x144.png', sizes: '144x144', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-152x152.png', sizes: '152x152', type: 'image/png' },
      { url: '/inbox-demo/favicon/apple-icon-180x180.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { rel: 'apple-touch-icon-precomposed', url: '/inbox-demo/favicon/apple-icon-precomposed.png' },
      { rel: 'apple-touch-icon', url: '/inbox-demo/favicon/apple-icon.png' },
    ],
  },
  manifest: '/inbox-demo/favicon/manifest.json',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        {/* Must run before Google Tag Manager: removes a legacy ?apiKey= from the URL so analytics never sees it. */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: API_KEY_SCRUB_SCRIPT }} />
        {/* Google Tag Manager - suppressHydrationWarning: extensions can inject scripts into head */}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-5PCP3R6');`,
          }}
        />
        {/* End Google Tag Manager */}

        {/* Microsoft Tiles */}
        <meta name="msapplication-TileColor" content="#ffffff" />
        <meta name="msapplication-TileImage" content="/inbox-demo/favicon/ms-icon-144x144.png" />
        <meta name="msapplication-config" content="/inbox-demo/favicon/browserconfig.xml" />

        {/* Android Chrome */}
        <link rel="icon" type="image/png" sizes="36x36" href="/inbox-demo/favicon/android-icon-36x36.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/inbox-demo/favicon/android-icon-48x48.png" />
        <link rel="icon" type="image/png" sizes="72x72" href="/inbox-demo/favicon/android-icon-72x72.png" />
        <link rel="icon" type="image/png" sizes="96x96" href="/inbox-demo/favicon/android-icon-96x96.png" />
        <link rel="icon" type="image/png" sizes="144x144" href="/inbox-demo/favicon/android-icon-144x144.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/inbox-demo/favicon/android-icon-192x192.png" />

        {/* Microsoft Icons */}
        <link rel="icon" type="image/png" sizes="70x70" href="/inbox-demo/favicon/ms-icon-70x70.png" />
        <link rel="icon" type="image/png" sizes="150x150" href="/inbox-demo/favicon/ms-icon-150x150.png" />
        <link rel="icon" type="image/png" sizes="310x310" href="/inbox-demo/favicon/ms-icon-310x310.png" />

        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function getThemePreference() {
                  if (typeof window !== 'undefined' && window.localStorage) {
                    const stored = localStorage.getItem('theme');
                    if (stored) return stored;
                  }
                  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                }
                
                function applyTheme(theme) {
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                }
                
                // Apply initial theme
                const theme = getThemePreference();
                applyTheme(theme);
                
                // Listen for system theme changes
                if (typeof window !== 'undefined' && window.matchMedia) {
                  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
                  mediaQuery.addEventListener('change', (e) => {
                    // Only update if user hasn't manually set a preference
                    if (!localStorage.getItem('theme')) {
                      applyTheme(e.matches ? 'dark' : 'light');
                    }
                  });
                }
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${poppins.variable} ${montserrat.variable} ${playfairDisplay.variable} ${raleway.variable} antialiased`}
      >
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-5PCP3R6"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}


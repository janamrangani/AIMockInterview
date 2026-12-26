import "./globals.css";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import Nav from "@/app/components/nav";
import Footer from "@/app/components/footer";

// Dark unless the visitor chose light. Runs before the page paints, so it never flashes.
const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export const metadata = {
  metadataBase: new URL("https://hirehearsal.vercel.app"),
  title: "Hirehearsal: practice job interviews with AI",
  description:
    "Practice job interviews by voice or video with Ash, an AI interviewer. Real questions for your company and role, follow-ups, and honest feedback.",
  // The picture for shared links is app/opengraph-image.jpg
  openGraph: { type: "website", siteName: "Hirehearsal", url: "/" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("dark font-sans antialiased", GeistSans.variable, GeistMono.variable)}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-background text-foreground flex flex-col">
        <Nav />
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
      </body>
    </html>
  );
}

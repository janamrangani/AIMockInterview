import "./globals.css";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import Nav from "@/app/components/nav";
import Footer from "@/app/components/footer";

// Dark unless the visitor chose light. Runs before the page paints, so it never flashes.
const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export const metadata = {
  title: "InterviewAI — Practice interviews that actually prepare you",
  description:
    "Real questions calibrated to your target company, adaptive AI follow-ups, and honest feedback — so you walk in confident.",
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

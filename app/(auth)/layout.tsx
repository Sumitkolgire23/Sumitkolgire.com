/* (auth) root layout — provides <html>/<body> without site nav/footer.
   Dark tokens come from lab.css imported here. */
import type { Metadata } from "next";
import { GeistSans, GeistMono, instrumentSerif } from "@/lib/fonts";
import "@/app/lab.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://sumitkolgire.com"),
  title: "Lab Access — Sumit Kolgire",
  description: "Private research lab login.",
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${GeistMono.variable} ${GeistSans.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}

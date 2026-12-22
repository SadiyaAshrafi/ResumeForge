import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResumeForge 2.0 | Intelligent Resume Builder",
  description:
    "Build a polished resume with guided writing, AI review & impact amplifier, transparent ATS compatibility estimate, and live web sharing.",
  keywords: [
    "resume builder",
    "ATS",
    "career",
    "job application",
    "resume maker",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

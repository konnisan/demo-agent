import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InternAgent",
  description: "A focused internship AI agent demo with login, chat, and knowledge base retrieval."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

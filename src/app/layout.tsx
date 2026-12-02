import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Group Chat — Multi-Model WhatsApp-Style Workspace",
  description:
    "Chat with Claude, Gemini, ChatGPT, DeepSeek, and OpenRouter models together in one private, BYOK group chat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="antialiased h-screen w-screen overflow-hidden">
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "VanguardFlow AI | AI Automation Agency & Sales Intelligence",
  description:
    "AI agents, workflow automation, chatbots, CRM integration, and internal AI sales intelligence platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-saas-mesh font-sans text-foreground antialiased selection:bg-primary/30 selection:text-foreground">
        <AppShell>{children}</AppShell>
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#191F2B",
              border: "1px solid rgba(148, 163, 184, 0.2)",
              color: "#F8FAFC",
            },
          }}
        />
      </body>
    </html>
  );
}

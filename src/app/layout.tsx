import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { SocketProvider } from "@/contexts/SocketContext";
import { CallProvider } from "@/contexts/CallContext";

export const metadata: Metadata = {
  title: "UniConnect — Campus Communication Platform",
  description:
    "Student-centric, real-time campus communication platform for courses, verified notices, study lounges, and WebRTC calls.",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "UniConnect",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: "resizes-content",
  viewportFit: "cover",
  themeColor: "#1e1f22",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className="font-sans antialiased bg-[#1e1f22] text-[#f2f3f5]"
        suppressHydrationWarning
      >
        <AuthProvider>
          <SocketProvider>
            <CallProvider>{children}</CallProvider>
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CoolInk Flow — panel studia",
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "CoolInk Flow", statusBarStyle: "black-translucent" },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}

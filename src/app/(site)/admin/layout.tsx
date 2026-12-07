import type { Metadata } from "next";

// Auth decisions depend on the request; never prerender or cache admin pages.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Yönetim paneli",
    template: "%s · Yönetim paneli",
  },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="tr" className="min-h-dvh">
      {children}
    </div>
  );
}

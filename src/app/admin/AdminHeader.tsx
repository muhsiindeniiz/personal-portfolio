import Link from "next/link";
import { logout } from "./actions";

const sections = [
  { key: "posts", href: "/admin/posts", label: "Yazılar" },
  { key: "applications", href: "/admin/applications", label: "Başvurular" },
] as const;

export default function AdminHeader({
  email,
  current,
}: {
  email: string;
  current: (typeof sections)[number]["key"];
}) {
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 pt-6 sm:px-8">
      <nav aria-label="Yönetim" className="flex items-center gap-1">
        {sections.map((section) => (
          <Link
            key={section.key}
            href={section.href}
            aria-current={section.key === current ? "page" : undefined}
            className="-ml-2 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hocus:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring first:-ml-2 [&:not(:first-child)]:ml-2"
          >
            {section.label}
          </Link>
        ))}
      </nav>
      <div className="flex min-w-0 items-center gap-4">
        <span className="hidden truncate text-xs text-muted-foreground sm:inline">{email}</span>
        <form action={logout}>
          <button
            type="submit"
            className="rounded-md border px-3 py-1.5 text-xs text-muted-foreground transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Çıkış yap
          </button>
        </form>
      </div>
    </header>
  );
}

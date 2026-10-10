import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { PAGE_SIZE, listMentorshipApplications } from "@/lib/mentorship/store";
import AdminHeader from "../AdminHeader";
import { formatDate, hoursLabel, levelLabel } from "../format";

const linkClass =
  "rounded-md border px-3 py-1.5 text-xs text-muted-foreground transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function parsePage(value: string | string[] | undefined): number {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

export default async function AdminApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const session = await requireAdmin();
  const page = parsePage((await searchParams).page);
  const result = await listMentorshipApplications(page);
  const totalPages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;

  return (
    <>
      <AdminHeader email={session.email} current="applications" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pb-24 pt-10 sm:px-8">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight">Mentörlük başvuruları</h1>
          {result && (
            <p className="shrink-0 text-sm text-muted-foreground">{result.total} başvuru</p>
          )}
        </div>

        {!result ? (
          <p role="alert" className="rounded-md border border-destructive/50 px-4 py-3 text-sm">
            Başvurular yüklenemedi. Veritabanı bağlantısını kontrol et.
          </p>
        ) : result.rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz başvuru yok.</p>
        ) : (
          <ul className="divide-y border-y">
            {result.rows.map((application) => (
              <li key={application.id}>
                <Link
                  href={`/admin/applications/${application.id}`}
                  className="group flex flex-col gap-1 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate font-medium group-hover:underline">
                      {application.fullName}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {levelLabel(application.frontendLevel)} · {hoursLabel(application.weeklyHours)}
                    </span>
                  </span>
                  <time
                    dateTime={application.createdAt}
                    className="shrink-0 text-xs text-muted-foreground/70"
                  >
                    {formatDate(application.createdAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {result && totalPages > 1 && (
          <nav aria-label="Sayfalama" className="flex items-center justify-between gap-4">
            {page > 1 ? (
              <Link href={`/admin/applications?page=${page - 1}`} className={linkClass}>
                Önceki
              </Link>
            ) : (
              <span />
            )}
            <span className="text-xs text-muted-foreground">
              {page} / {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={`/admin/applications?page=${page + 1}`} className={linkClass}>
                Sonraki
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </main>
    </>
  );
}

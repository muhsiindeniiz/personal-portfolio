// Shown by the admin loading.tsx files while a page waits on the database, so
// navigation responds immediately instead of freezing on the old page.
export default function AdminPageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Yükleniyor…</span>
      <div
        aria-hidden="true"
        className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 pt-6 sm:px-8"
      >
        <div className="h-6 w-16 animate-pulse rounded-md bg-muted" />
        <div className="h-7 w-20 animate-pulse rounded-md bg-muted" />
      </div>
      <div
        aria-hidden="true"
        className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 pb-24 pt-10 sm:px-8"
      >
        <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
        <div className="flex flex-col divide-y border-y">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex flex-col gap-2 py-4">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-muted/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

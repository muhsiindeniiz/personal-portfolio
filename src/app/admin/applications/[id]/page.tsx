import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { normalizeLinkedinUrl } from "@/lib/mentorship/schema";
import { getMentorshipApplication } from "@/lib/mentorship/store";
import AdminHeader from "../../AdminHeader";
import { formatDate, hoursLabel, levelLabel } from "../../format";

const answerClass = "whitespace-pre-wrap break-words leading-relaxed text-muted-foreground";

export default async function AdminApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdmin();
  const { id } = await params;
  const application = await getMentorshipApplication(id);

  if (application === null) notFound();

  return (
    <>
      <AdminHeader email={session.email} current="applications" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pb-24 pt-10 sm:px-8">
        <Link
          href="/admin/applications"
          className="-ml-2 self-start rounded-md px-2 py-1 text-xs text-muted-foreground/70 transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true">←</span> Tüm başvurular
        </Link>

        {application === "error" ? (
          <p role="alert" className="rounded-md border border-destructive/50 px-4 py-3 text-sm">
            Başvuru yüklenemedi. Veritabanı bağlantısını kontrol et.
          </p>
        ) : (
          <ApplicationDetail application={application} />
        )}
      </main>
    </>
  );
}

function ApplicationDetail({
  application,
}: {
  application: Exclude<Awaited<ReturnType<typeof getMentorshipApplication>>, null | "error">;
}) {
  // Only link to URLs that are still canonical LinkedIn profile URLs.
  const linkedin = normalizeLinkedinUrl(application.linkedinUrl);

  const facts = [
    { term: "Başvuru tarihi", detail: formatDate(application.createdAt) },
    { term: "Frontend seviyesi", detail: levelLabel(application.frontendLevel) },
    { term: "Haftalık süre", detail: hoursLabel(application.weeklyHours) },
    { term: "Çalışma taahhüdü", detail: application.commitmentAccepted ? "Kabul edildi" : "Kabul edilmedi" },
  ];

  const answers = [
    { question: "Frontend alanında ulaşmak istediği hedef", answer: application.frontendGoal },
    { question: "Programa katılma nedeni", answer: application.motivation },
    { question: "6 aylık hedef", answer: application.sixMonthGoal },
    { question: "Haftalık programa uyum konusundaki durumlar", answer: application.scheduleObstacles },
  ];

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight break-words">{application.fullName}</h1>
        {linkedin ? (
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start text-sm break-all text-muted-foreground underline underline-offset-4 hocus:text-foreground"
          >
            {linkedin}
          </a>
        ) : (
          <p className="text-sm break-all text-muted-foreground">{application.linkedinUrl}</p>
        )}
      </header>

      <dl className="divide-y border-y text-sm">
        {facts.map((fact) => (
          <div
            key={fact.term}
            className="flex flex-col gap-0.5 py-3 xs:flex-row xs:items-baseline xs:justify-between xs:gap-6"
          >
            <dt className="text-muted-foreground/70">{fact.term}</dt>
            <dd className="xs:text-right">{fact.detail}</dd>
          </div>
        ))}
      </dl>

      {answers.map((item) => (
        <section key={item.question} className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">{item.question}</h2>
          <p className={answerClass}>{item.answer}</p>
        </section>
      ))}
    </article>
  );
}

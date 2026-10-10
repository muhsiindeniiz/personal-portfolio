import type { Metadata } from "next";
import Link from "next/link";
import ApplicationForm from "./ApplicationForm";

const title = "Frontend Mentörlük Programı";
const description =
  "Frontend alanında kendini geliştirmek isteyen 3 kişiye ücretsiz, gönüllü mentörlük. %30 teori, %70 pratik; düzenli çalışma, gerçek projeler ve kod incelemesi.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: "/frontend-mentor-application",
  },
  openGraph: {
    type: "website",
    url: "/frontend-mentor-application",
    title,
    description,
    locale: "tr_TR",
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
};

const programFacts = [
  { term: "Yaklaşım", detail: "%30 teori · %70 pratik" },
  { term: "Çalışma", detail: "Düzenli çalışma ve proje geliştirme" },
  { term: "Destek", detail: "Teknik rehberlik ve kod incelemesi" },
  { term: "Ücret", detail: "Ücretsiz gönüllü mentörlük" },
  { term: "Kontenjan", detail: "3 kişi" },
];

export default function FrontendMentorApplicationPage() {
  return (
    <div lang="tr" className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-xl px-5 pt-6 sm:px-8">
        <Link
          href="/"
          className="-ml-2 inline-flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground/70 transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true">←</span>
          Ana sayfa
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-14 px-5 pb-24 pt-10 sm:px-8 sm:pt-16">
        <section aria-labelledby="program-title" className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <p className="font-mono text-xs lowercase tracking-tight text-muted-foreground/60">
              Başvurular açık · Ücretsiz
            </p>
            <h1
              id="program-title"
              className="text-3xl font-bold tracking-tight text-balance sm:text-4xl"
            >
              Frontend Mentörlük Programı
            </h1>
            <p className="leading-relaxed text-pretty text-muted-foreground">
              Frontend alanında kendini geliştirmek isteyen 3 kişiye gönüllü
              mentörlük veriyorum. Program; düzenli çalışma, gerçek projeler
              geliştirme ve uzun vadeli öğrenme üzerine kuruludur.
            </p>
          </div>

          <dl className="divide-y border-y text-sm">
            {programFacts.map((fact) => (
              <div
                key={fact.term}
                className="flex flex-col gap-0.5 py-3 xs:flex-row xs:items-baseline xs:justify-between xs:gap-6"
              >
                <dt className="text-muted-foreground/70">{fact.term}</dt>
                <dd className="text-foreground xs:text-right">{fact.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="application-title" className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h2
              id="application-title"
              className="text-xl font-semibold tracking-tight"
            >
              Başvuru formu
            </h2>
            <p className="leading-relaxed text-pretty text-muted-foreground">
              Bu program yalnızca video izlemek veya hazır kod almak isteyenlere
              göre değil. Haftalık görevleri tamamlamaya, aktif olarak çalışmaya
              ve gerçek projeler geliştirmeye hazırsan başvurunu bekliyorum.
            </p>
          </div>

          <ApplicationForm />
        </section>
      </main>
    </div>
  );
}

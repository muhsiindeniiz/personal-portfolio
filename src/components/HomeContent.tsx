import Image from "next/image";
import { profile, socials, projects } from "@/lib/data";
import { XIcon, LinkedInIcon, ArrowUpRightIcon, EnvelopeIcon } from "./icons";

const sectionClass =
  "@container mx-auto grid w-full max-w-(--breakpoint-md) items-baseline gap-x-6 gap-y-4 p-5 py-0 xs:grid-cols-[75px_1fr] sm:px-8";

const headingClass =
  'font-mono text-xs font-normal lowercase tracking-tight text-muted-foreground/60 before:content-["/"] xs:text-right';

const socialLinkClass =
  "group flex items-center gap-2.5";
const socialIconWrap =
  "flex size-8 items-center justify-center rounded border bg-background bg-linear-to-tr from-muted to-muted/0 transition-shadow duration-300 group-hocus:ring-2 group-hocus:ring-border dark:bg-linear-to-bl";
const socialLabel =
  "text-sm text-muted-foreground transition-colors group-hocus:text-foreground";

export default function HomeContent() {
  return (
    <main className="flex grow flex-col justify-center gap-10 py-20">
      {/* Intro / avatar */}
      <section className={sectionClass}>
        <div />
        <div className="flex flex-col gap-6">
          <Image
            src={profile.avatar}
            alt={profile.name}
            width={200}
            height={200}
            sizes="100px"
            priority
            className="size-[6rem] select-none rounded-full ring-4 ring-ring ring-offset-2"
          />
          <div className="flex flex-col gap-1">
            <h1 className="cursor-default select-none text-3xl font-bold tracking-tight">
              {profile.name}
            </h1>
            <p className="text-sm text-muted-foreground">{profile.title}</p>
          </div>
        </div>
      </section>

      {/* About */}
      <section className={`${sectionClass} -mt-6 [&>h2]:sr-only [&>h2]:xs:not-sr-only`}>
        <h2 id="about" className={headingClass}>
          About
        </h2>
        <div className="prose flex max-w-lg flex-col gap-2.5 text-balance text-muted-foreground prose-p:my-0">
          <p>
            Hey — I&apos;m Muhsin, a software engineer who ships products
            end-to-end.
          </p>
          <p>
            10 years building for the web, the last 2 on mobile — across{" "}
            <span className="rounded border border-foreground/5 bg-haze-200/90 px-1.5 py-[3px] align-baseline text-sm text-muted-foreground dark:bg-haze-700/20">
              React / Next.js
            </span>{" "}
            <span className="rounded border border-foreground/5 bg-tasman-200/90 px-1.5 py-[3px] align-baseline text-sm text-muted-foreground dark:bg-tasman-600/20">
              React Native
            </span>{" "}
            <span className="rounded border border-foreground/5 bg-pink-200/90 px-1.5 py-[3px] align-baseline text-sm text-muted-foreground dark:bg-pink-700/20">
              AI Products
            </span>
            .
          </p>
          <p>
            At Troy AI I single-handedly built the web front-end for the
            reservation CRM in 3 months — it raised{" "}
            <span className="font-medium text-foreground/80">$250K</span> seed
            after launch.
          </p>
          <p>
            The product pivoted into A1 Mobile, where I owned the front-end
            architecture as founding engineer; 1.5 years later it raised{" "}
            <span className="font-medium text-foreground/80">$10M</span>.
          </p>
          <p>
            After that, I built the Madlen LMS (
            <span className="font-medium text-foreground/80">70K+ students</span>,{" "}
            <span className="font-medium text-foreground/80">4K+ teachers</span>)
            and Imperum&apos;s autonomous AI-powered security operations. Today I
            build the web &amp; mobile apps for Apilex — a legal-tech platform
            trusted by{" "}
            <span className="font-medium text-foreground/80">
              3,500+ lawyers
            </span>
            .
          </p>
          <p>
            Off the clock: ✍️ writing, ☕ coffee, and 🌅 long evening walks.
          </p>
        </div>
      </section>

      {/* Socials */}
      <section className={`${sectionClass} items-center`}>
        <h2 id="socials" className={headingClass}>
          Socials
        </h2>
        <div className="flex flex-wrap items-center justify-start gap-5">
          <a
            href={`mailto:${profile.email}`}
            className={socialLinkClass}
          >
            <div className={socialIconWrap}>
              <EnvelopeIcon className="text-foreground" />
            </div>
            <span className={socialLabel}>{profile.email}</span>
          </a>
          <a
            href={socials.twitter}
            target="_blank"
            rel="noreferrer"
            className={socialLinkClass}
          >
            <div className={socialIconWrap}>
              <XIcon className="text-foreground" />
            </div>
            <span className={socialLabel}>Twitter</span>
          </a>
          <a
            href={socials.linkedin}
            target="_blank"
            rel="noreferrer"
            className={socialLinkClass}
          >
            <div className={socialIconWrap}>
              <LinkedInIcon className="text-foreground" />
            </div>
            <span className={socialLabel}>LinkedIn</span>
          </a>
        </div>
      </section>

      {/* Projects */}
      <section className={sectionClass}>
        <h2 id="projects" className={headingClass}>
          Projects
        </h2>
        <div className="relative -m-4 overflow-hidden p-4">
          <div className="grid gap-4 [@container(min-width:38rem)]:grid-cols-2">
            {projects.map((project) => (
              <a
                key={project.href}
                href={project.href}
                target="_blank"
                rel="noreferrer"
                className={`group relative flex flex-col gap-2 overflow-hidden rounded-lg border bg-background px-4 py-3 transition-shadows duration-300 hocus:ring-2 ${project.border} ${project.ring}`}
              >
                <div className="flex w-full flex-row items-baseline justify-between">
                  <span className="text-xs text-muted-foreground/75">
                    {project.description}
                  </span>
                  <span className="flex size-5 items-center justify-center rounded-sm border bg-muted text-xs text-muted-foreground group-hocus:text-foreground dark:bg-muted/50">
                    <ArrowUpRightIcon />
                  </span>
                </div>
                <h2 className="mb-1 font-medium tracking-tight text-balance">
                  {project.title}
                </h2>
                <div
                  className={`pointer-events-none absolute inset-0 ${project.overlay}`}
                />
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

import Link from "next/link";
import { socials } from "@/lib/data";
import { HouseIcon, XIcon, LinkedInIcon } from "./icons";

const itemClass =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none transition-all hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50";

export default function Dock() {
  return (
    <div className="transition-opacity duration-1000">
      <div className="pointer-events-none fixed inset-x-4 bottom-4 sm:bottom-8">
        <div className="pointer-events-auto mx-auto mt-8 flex h-[58px] w-max items-center gap-2 rounded-2xl border border-border bg-background/50 p-2 backdrop-blur-md dark:bg-background/30">
          <Link href="/" className={itemClass}>
            <span className="sr-only">Home</span>
            <HouseIcon />
          </Link>

          <div className="h-[58px] w-px shrink-0 bg-border opacity-50" />

          <a
            href={socials.twitter}
            target="_blank"
            rel="noreferrer"
            className={itemClass}
          >
            <span className="sr-only">Twitter</span>
            <XIcon />
          </a>
          <a
            href={socials.linkedin}
            target="_blank"
            rel="noreferrer"
            className={itemClass}
          >
            <span className="sr-only">LinkedIn</span>
            <LinkedInIcon />
          </a>
        </div>
      </div>
    </div>
  );
}

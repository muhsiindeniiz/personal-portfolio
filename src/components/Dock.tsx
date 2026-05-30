"use client";

import Link from "next/link";
import { useRef, useState, useEffect, useCallback } from "react";
import { socials } from "@/lib/data";
import { HouseIcon, XIcon, LinkedInIcon, GitHubIcon } from "./icons";

const BASE_SIZE = 40;
const MAX_SIZE = 66;
const DISTANCE = 130;

type NavItem = { label: string; href: string; internal: boolean; icon: React.ReactNode };
type DockEntry = { kind: "item"; item: NavItem } | { kind: "divider" };

const ENTRIES: DockEntry[] = [
  { kind: "item", item: { label: "Home", href: "/", internal: true, icon: <HouseIcon /> } },
  { kind: "item", item: { label: "Blog", href: "/blog", internal: true, icon: <BookIcon /> } },
  { kind: "divider" },
  { kind: "item", item: { label: "Twitter", href: socials.twitter, internal: false, icon: <XIcon /> } },
  { kind: "item", item: { label: "GitHub", href: socials.github, internal: false, icon: <GitHubIcon /> } },
  { kind: "item", item: { label: "LinkedIn", href: socials.linkedin, internal: false, icon: <LinkedInIcon /> } },
];

const NAV_ITEMS: NavItem[] = ENTRIES.flatMap((e) =>
  e.kind === "item" ? [e.item] : []
);

function Tooltip({ label }: { label: string }) {
  return (
    <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-background/90 px-2 py-1 text-xs text-foreground opacity-0 shadow-md backdrop-blur-sm transition-opacity duration-150 group-hover/item:opacity-100">
      {label}
    </span>
  );
}

const linkClass =
  "inline-flex items-center justify-center w-full h-full rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export default function Dock() {
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mouseXRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentSizes = useRef<number[]>(NAV_ITEMS.map(() => BASE_SIZE));
  const [sizes, setSizes] = useState<number[]>(NAV_ITEMS.map(() => BASE_SIZE));

  const computeTarget = useCallback((mouseX: number | null): number[] => {
    return itemRefs.current.map((el) => {
      if (!el || mouseX === null) return BASE_SIZE;
      const rect = el.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(mouseX - center);
      if (dist >= DISTANCE) return BASE_SIZE;
      const t = 1 - dist / DISTANCE;
      const eased = 1 - Math.pow(1 - t, 2);
      return BASE_SIZE + (MAX_SIZE - BASE_SIZE) * eased;
    });
  }, []);

  const animate = useCallback(() => {
    const targets = computeTarget(mouseXRef.current);
    let needsMore = false;
    const next = currentSizes.current.map((cur, i) => {
      const diff = targets[i] - cur;
      if (Math.abs(diff) < 0.25) return targets[i];
      needsMore = true;
      return cur + diff * 0.18;
    });
    currentSizes.current = next;
    setSizes([...next]);
    if (needsMore) rafRef.current = requestAnimationFrame(animate);
  }, [computeTarget]);

  const kick = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(animate);
  }, [animate]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    mouseXRef.current = e.clientX;
    kick();
  }, [kick]);

  const handleMouseLeave = useCallback(() => {
    mouseXRef.current = null;
    kick();
  }, [kick]);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  let navIdx = 0;

  return (
    <div className="transition-opacity duration-1000">
      <div className="pointer-events-none fixed inset-x-4 bottom-4 sm:bottom-8">
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="pointer-events-auto mx-auto mt-8 flex h-[58px] w-max items-end gap-1.5 rounded-2xl border border-border bg-background/50 px-2 pb-2 backdrop-blur-md dark:bg-background/30"
        >
          {ENTRIES.map((entry, i) => {
            if (entry.kind === "divider") {
              return (
                <div key={`div-${i}`} className="h-8 w-px shrink-0 self-center bg-border opacity-50" />
              );
            }

            const idx = navIdx++;
            const { label, href, internal, icon } = entry.item;
            const size = sizes[idx];

            return (
              <div
                key={label}
                ref={(el) => { itemRefs.current[idx] = el; }}
                className="group/item relative flex shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50"
                style={{ width: size, height: size }}
              >
                <Tooltip label={label} />
                {internal ? (
                  <Link href={href} className={linkClass}>
                    <span className="sr-only">{label}</span>
                    {icon}
                  </Link>
                ) : (
                  <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
                    <span className="sr-only">{label}</span>
                    {icon}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function BookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} fill="currentColor" viewBox="0 0 256 256" {...props}>
      <path d="M232,48H160a40,40,0,0,0-32,16A40,40,0,0,0,96,48H24a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8H96a24,24,0,0,1,24,24,8,8,0,0,0,16,0,24,24,0,0,1,24-24h72a8,8,0,0,0,8-8V56A8,8,0,0,0,232,48ZM96,192H32V64H96a24,24,0,0,1,24,24V200A39.81,39.81,0,0,0,96,192Zm128,0H160a39.81,39.81,0,0,0-24,8V88a24,24,0,0,1,24-24h64Z" />
    </svg>
  );
}

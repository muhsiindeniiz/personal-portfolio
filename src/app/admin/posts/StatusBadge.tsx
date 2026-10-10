import { POST_STATUSES, type PostStatus } from "@/lib/blog/schema";

export default function StatusBadge({ status }: { status: PostStatus }) {
  const label = POST_STATUSES.find((option) => option.value === status)?.label ?? status;
  return (
    <span
      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] lowercase ${
        status === "published"
          ? "border-tasman-600/50 text-tasman-200"
          : "text-muted-foreground"
      }`}
    >
      {label}
    </span>
  );
}

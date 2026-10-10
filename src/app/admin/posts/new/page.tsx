import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import AdminHeader from "../../AdminHeader";
import PostEditor from "../PostEditor";

export const metadata: Metadata = { title: "Yeni yazı" };

export default async function NewPostPage() {
  const session = await requireAdmin();

  return (
    <>
      <AdminHeader email={session.email} current="posts" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pb-24 pt-10 sm:px-8">
        <Link
          href="/admin/posts"
          className="-ml-2 self-start rounded-md px-2 py-1 text-xs text-muted-foreground/70 transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true">←</span> Tüm yazılar
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Yeni yazı</h1>
        <PostEditor mode="create" />
      </main>
    </>
  );
}

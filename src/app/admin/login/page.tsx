import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Yönetici girişi",
};

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Yönetici girişi</h1>
        <p className="text-sm text-muted-foreground">
          Blog yazılarını ve mentörlük başvurularını yönetmek için giriş yap.
        </p>
      </div>
      <LoginForm />
    </main>
  );
}

"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { createSession, destroySession, getSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validations";

export async function loginAction(formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Geçersiz giriş" };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !user.isActive) return { error: "E-posta veya şifre hatalı" };

  const valid = await bcrypt.compare(parsed.data.password, user.password);
  if (!valid) return { error: "E-posta veya şifre hatalı" };

  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/giris");
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/giris");
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.role !== "ADMIN") redirect("/");
  return session;
}

export async function requirePersonelAccess() {
  const session = await requireSession();
  if (session.role !== "ADMIN" && session.role !== "MUHASEBE") redirect("/");
  return session;
}

export async function revalidateApp() {
  revalidatePath("/", "layout");
}

"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FAMILY_DEVICE_COOKIE, findFamilyByKidCode, getKid, loginKid, logoutKid } from "@/lib/family";
import { addSki, removeSki, renameSki, setDefaultSki } from "@/lib/gear";
import { deleteDay, logDay, updateDay, updateNote, type FormState } from "@/lib/skidays";


export async function rememberFamily(_prev: FormState, formData: FormData): Promise<FormState> {
  const family = await findFamilyByKidCode(String(formData.get("code") ?? ""));
  if (!family) return { error: "Hmm, that code didn't work. Ask a grown-up for the family code!" };
  (await cookies()).set(FAMILY_DEVICE_COOKIE, family.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/kids");
}

export async function forgetFamily() {
  (await cookies()).delete(FAMILY_DEVICE_COOKIE);
  redirect("/kids");
}

export async function kidLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const familyId = (await cookies()).get(FAMILY_DEVICE_COOKIE)?.value;
  if (!familyId) redirect("/kids");
  const result = await loginKid(familyId, String(formData.get("kidId") ?? ""), String(formData.get("pin") ?? ""));
  if (!result.ok) {
    return result.reason === "locked"
      ? { error: `Too many tries! Wait ${result.minutes} minutes or ask a grown-up.` }
      : { error: "Oops, wrong PIN. Try again!" };
  }
  redirect("/me");
}

export async function kidLogout() {
  await logoutKid();
  redirect("/kids");
}

export async function logSkiDay(formData: FormData): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await logDay(kid, formData);
  revalidatePath("/me");
  return result;
}

export async function updateSkiDay(id: string, formData: FormData): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await updateDay(kid.id, id, formData);
  revalidatePath("/me");
  return result;
}

export async function updateSkiDayNote(id: string, text: string): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await updateNote(kid.id, id, text);
  revalidatePath("/me");
  return result;
}

export async function deleteSkiDay(id: string): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await deleteDay(kid.id, id);
  revalidatePath("/me");
  return result;
}

export async function addKidSki(name: string): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await addSki(kid.id, name);
  revalidatePath("/me");
  return result;
}

export async function renameKidSki(id: string, name: string): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await renameSki(kid.id, id, name);
  revalidatePath("/me");
  return result;
}

export async function setKidDefaultSki(id: string): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await setDefaultSki(kid.id, id);
  revalidatePath("/me");
  return result;
}

export async function removeKidSki(id: string): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const result = await removeSki(kid.id, id);
  revalidatePath("/me");
  return result;
}

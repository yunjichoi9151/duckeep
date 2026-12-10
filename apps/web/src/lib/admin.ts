// 관리자 화면에서 운영자인지 확인한다. proxy.ts가 먼저 막지만, 화면과 서버 동작에서도 한 번 더 확인한다.
import "server-only";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/supabase/server";

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

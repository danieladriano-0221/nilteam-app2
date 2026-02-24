import { createServerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { supabaseService } from "@/lib/supabaseServer";

export async function requireUser() {
  const supa = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies }
  );
  const { data } = await supa.auth.getUser();
  const user = data.user;
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return { supa, user };
}

export async function requireCoach() {
  const { user } = await requireUser();
  const service = supabaseService();

  const { data: prof } = await service.from("profiles").select("role").eq("id", user.id).single();
  if (!prof || prof.role !== "coach") throw new Error("NOT_COACH");
  return { user, service };
}

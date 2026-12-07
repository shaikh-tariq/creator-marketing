"use server";

import { z } from "zod";
import { supabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type WaitlistState = { error?: string; success?: string };

const schema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100, "Keep your name under 100 characters."),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  kind: z.enum(["seller", "influencer", "buyer"]).catch("seller"),
  about: z.string().trim().max(1000, "Keep this under 1,000 characters.").optional().default(""),
  website: z.string().optional(), // hidden trap field: real people leave it empty
});

export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };

  const { name, email, kind, about, website } = parsed.data;
  const thanks = `Thanks, ${name.split(" ")[0]}. You're on the list. We'll email ${email} when we open.`;

  // Bots fill every field. Pretend it worked and save nothing.
  if (website) return { success: thanks };
  if (!supabaseConfigured) return { error: "The waitlist isn't connected yet. Try again soon." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("join_waitlist", { p_name: name, p_email: email, p_kind: kind, p_about: about });
  if (error) {
    console.error("join_waitlist failed", error.message);
    return { error: "Something went wrong. Try again in a minute." };
  }
  return { success: thanks };
}

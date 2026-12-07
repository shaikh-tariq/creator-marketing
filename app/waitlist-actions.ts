"use server";

import { headers } from "next/headers";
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
  const secret = process.env.WAITLIST_SECRET;
  if (!supabaseConfigured || !secret) return { error: "The waitlist isn't connected yet. Try again soon." };

  // The visitor's internet address, used only to limit how often one connection can join.
  // Vercel sets x-forwarded-for itself, so visitors can't fake it.
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";

  const supabase = await createClient();
  const { error } = await supabase.rpc("join_waitlist", {
    p_name: name,
    p_email: email,
    p_kind: kind,
    p_about: about,
    p_ip: ip,
    p_secret: secret,
  });
  if (error) {
    if (error.message.includes("RATE_LIMITED")) {
      return { error: "Too many sign-ups from your connection. Please try again in an hour." };
    }
    console.error("join_waitlist failed", error.message);
    return { error: "Something went wrong. Try again in a minute." };
  }
  return { success: thanks };
}

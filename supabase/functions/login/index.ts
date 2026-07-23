import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { createAdminClient } from "../_shared/supabaseAdmin.ts";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const GENERIC_INVALID_MESSAGE = "Invalid phone number or password.";

function minutesRemaining(lockedUntil: string): number {
  const ms = new Date(lockedUntil).getTime() - Date.now();
  return Math.max(1, Math.ceil(ms / 60000));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { phone, password } = await req.json();

    if (typeof phone !== "string" || !phone.trim() || typeof password !== "string" || !password) {
      return jsonResponse({ error: "Phone number and password are required." }, 400);
    }

    const admin = createAdminClient();

    const { data: profile } = await admin
      .from("users")
      .select("id, is_active, failed_login_attempts, locked_until")
      .eq("phone", phone)
      .maybeSingle();

    // Don't reveal whether the phone number exists — same generic message
    // as a wrong password.
    if (!profile) {
      return jsonResponse({ error: GENERIC_INVALID_MESSAGE }, 401);
    }

    if (profile.locked_until && new Date(profile.locked_until).getTime() > Date.now()) {
      return jsonResponse(
        {
          error: `Too many failed attempts. Try again in ${minutesRemaining(profile.locked_until)} minute(s).`,
          lockedUntil: profile.locked_until,
        },
        423,
      );
    }

    if (!profile.is_active) {
      return jsonResponse({ error: "This account has been deactivated. Contact your admin." }, 403);
    }

    const { data: signInData, error: signInError } = await admin.auth.signInWithPassword({
      phone,
      password,
    });

    if (signInError || !signInData.session) {
      const nextFailedAttempts = (profile.failed_login_attempts ?? 0) + 1;
      const shouldLock = nextFailedAttempts >= MAX_FAILED_ATTEMPTS;

      await admin
        .from("users")
        .update({
          failed_login_attempts: nextFailedAttempts,
          locked_until: shouldLock
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000).toISOString()
            : null,
        })
        .eq("id", profile.id);

      if (shouldLock) {
        return jsonResponse(
          { error: `Too many failed attempts. Try again in ${LOCKOUT_MINUTES} minute(s).` },
          423,
        );
      }

      return jsonResponse({ error: GENERIC_INVALID_MESSAGE }, 401);
    }

    await admin
      .from("users")
      .update({ failed_login_attempts: 0, locked_until: null })
      .eq("id", profile.id);

    await admin.from("activity_log").insert({
      actor_id: profile.id,
      action: "login",
      entity_type: "user",
      entity_id: profile.id,
      metadata: {},
    });

    const { data: fullProfile } = await admin
      .from("users")
      .select("id, phone, name, role, must_change_password, is_active, photo_url")
      .eq("id", profile.id)
      .single();

    return jsonResponse({
      session: {
        access_token: signInData.session.access_token,
        refresh_token: signInData.session.refresh_token,
      },
      user: fullProfile,
    });
  } catch (err) {
    console.error("login error", err);
    return jsonResponse({ error: "Unexpected server error." }, 500);
  }
});

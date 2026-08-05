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

    const lockExpired = Boolean(
      profile.locked_until && new Date(profile.locked_until).getTime() <= Date.now(),
    );

    if (profile.locked_until && !lockExpired) {
      return jsonResponse(
        {
          error: `Too many failed attempts. Try again in ${minutesRemaining(profile.locked_until)} minute(s).`,
          lockedUntil: profile.locked_until,
        },
        423,
      );
    }

    // Once a lockout window has passed, the person gets a fresh set of
    // attempts — otherwise the stale counter would relock them on the very
    // next mistake.
    const priorFailedAttempts = lockExpired ? 0 : (profile.failed_login_attempts ?? 0);

    if (!profile.is_active) {
      return jsonResponse({ error: "This account has been deactivated. Contact your admin." }, 403);
    }

    // Sign in on a SEPARATE client. supabase-js stores the resulting session
    // on whichever client performed the sign-in and uses it for that client's
    // later requests — doing this on `admin` would silently downgrade every
    // subsequent write from the service role to the just-signed-in user, and
    // the users column guard would then reject the counter reset below.
    const signInClient = createAdminClient();
    const { data: signInData, error: signInError } = await signInClient.auth.signInWithPassword({
      phone,
      password,
    });

    if (signInError || !signInData.session) {
      const nextFailedAttempts = priorFailedAttempts + 1;
      const shouldLock = nextFailedAttempts >= MAX_FAILED_ATTEMPTS;

      const { error: counterError } = await admin
        .from("users")
        .update({
          failed_login_attempts: nextFailedAttempts,
          locked_until: shouldLock
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000).toISOString()
            : null,
        })
        .eq("id", profile.id);

      // A silent failure here would disable rate limiting entirely, so it
      // must be loud even though the response to the caller is unchanged.
      if (counterError) {
        console.error("failed to record failed login attempt", counterError.message);
      }

      if (shouldLock) {
        return jsonResponse(
          { error: `Too many failed attempts. Try again in ${LOCKOUT_MINUTES} minute(s).` },
          423,
        );
      }

      return jsonResponse({ error: GENERIC_INVALID_MESSAGE }, 401);
    }

    const { error: resetError } = await admin
      .from("users")
      .update({ failed_login_attempts: 0, locked_until: null })
      .eq("id", profile.id);

    // If this stops working, attempts accumulate across successful logins and
    // everyone eventually locks out permanently — worth shouting about.
    if (resetError) {
      console.error("failed to reset login attempt counter", resetError.message);
    }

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

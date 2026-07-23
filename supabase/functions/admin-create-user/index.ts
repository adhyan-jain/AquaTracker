import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { createAdminClient, getCallingUser } from "../_shared/supabaseAdmin.ts";

const VALID_ROLES = ["admin", "office", "technician"];

function generateTempPassword(length = 12): string {
  // Mixed character classes, drawn from crypto.getRandomValues — not a
  // predictable pattern like "Welcome123".
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O to avoid ambiguity
  const lower = "abcdefghijkmnopqrstuvwxyz"; // no l
  const digits = "23456789"; // no 0/1
  const symbols = "!@#$%^&*";
  const all = upper + lower + digits + symbols;

  const randomFrom = (charset: string) => {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    return charset[bytes[0] % charset.length];
  };

  // Guarantee at least one of each character class, then fill the rest.
  const required = [randomFrom(upper), randomFrom(lower), randomFrom(digits), randomFrom(symbols)];
  const rest = Array.from({ length: length - required.length }, () => randomFrom(all));
  const combined = [...required, ...rest];

  // Shuffle so the guaranteed characters aren't always in the same positions.
  for (let i = combined.length - 1; i > 0; i--) {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    const j = bytes[0] % (i + 1);
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return combined.join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const callingUser = await getCallingUser(req);
    if (!callingUser) {
      return jsonResponse({ error: "Not authenticated." }, 401);
    }

    const admin = createAdminClient();

    // Verify the caller's role server-side — never trust a role claim sent
    // by the client itself.
    const { data: callerProfile, error: callerError } = await admin
      .from("users")
      .select("id, role")
      .eq("id", callingUser.id)
      .single();

    if (callerError || !callerProfile || callerProfile.role !== "admin") {
      return jsonResponse({ error: "Only admins can create staff accounts." }, 403);
    }

    const { phone, name, role } = await req.json();

    if (typeof phone !== "string" || !phone.trim()) {
      return jsonResponse({ error: "Phone number is required." }, 400);
    }
    if (typeof name !== "string" || !name.trim()) {
      return jsonResponse({ error: "Name is required." }, 400);
    }
    if (typeof role !== "string" || !VALID_ROLES.includes(role)) {
      return jsonResponse({ error: "Role must be one of admin, office, technician." }, 400);
    }

    const tempPassword = generateTempPassword();

    const { data: createdAuthUser, error: createAuthError } = await admin.auth.admin.createUser({
      phone,
      password: tempPassword,
      phone_confirm: true,
    });

    if (createAuthError || !createdAuthUser.user) {
      return jsonResponse(
        { error: createAuthError?.message ?? "Could not create the auth account." },
        400,
      );
    }

    const newUserId = createdAuthUser.user.id;

    const { error: insertError } = await admin.from("users").insert({
      id: newUserId,
      phone,
      name,
      role,
      must_change_password: true,
      created_by: callerProfile.id,
    });

    if (insertError) {
      // Roll back the orphaned auth user rather than leaving a login with
      // no matching profile row.
      await admin.auth.admin.deleteUser(newUserId);
      return jsonResponse({ error: "Could not create the staff profile row." }, 500);
    }

    await admin.from("activity_log").insert({
      actor_id: callerProfile.id,
      action: "create_user",
      entity_type: "user",
      entity_id: newUserId,
      metadata: { role },
    });

    return jsonResponse({
      user: { id: newUserId, phone, name, role },
      tempPassword,
    });
  } catch (err) {
    console.error("admin-create-user error", err);
    return jsonResponse({ error: "Unexpected server error." }, 500);
  }
});

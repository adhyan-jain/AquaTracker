import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { createAdminClient, getCallingUser } from "../_shared/supabaseAdmin.ts";

const MIN_PASSWORD_LENGTH = 8;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const callingUser = await getCallingUser(req);
    if (!callingUser) {
      return jsonResponse({ error: "Not authenticated." }, 401);
    }

    const { new_password: newPassword } = await req.json();

    if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
      return jsonResponse(
        { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` },
        400,
      );
    }

    const admin = createAdminClient();

    const { error: updateAuthError } = await admin.auth.admin.updateUserById(callingUser.id, {
      password: newPassword,
    });

    if (updateAuthError) {
      return jsonResponse({ error: updateAuthError.message }, 400);
    }

    const { error: updateProfileError } = await admin
      .from("users")
      .update({ must_change_password: false })
      .eq("id", callingUser.id);

    if (updateProfileError) {
      return jsonResponse({ error: "Password changed, but profile update failed." }, 500);
    }

    await admin.from("activity_log").insert({
      actor_id: callingUser.id,
      action: "change_password",
      entity_type: "user",
      entity_id: callingUser.id,
      metadata: {},
    });

    return jsonResponse({ success: true });
  } catch (err) {
    console.error("change-password error", err);
    return jsonResponse({ error: "Unexpected server error." }, 500);
  }
});

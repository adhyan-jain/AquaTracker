// One-off script to seed the two initial admin accounts, bypassing the
// "created by an admin" chicken-and-egg problem (every other account goes
// through the admin-create-user edge function, which requires an admin to
// already be logged in).
//
// Run locally with Deno, pointed at whichever project you're seeding:
//
//   SUPABASE_URL=http://127.0.0.1:54321 \
//   SUPABASE_SERVICE_ROLE_KEY=<service-role-key-from-supabase-status> \
//   deno run --allow-net --allow-env supabase/scripts/seed-admins.ts
//
// Never run this against production with a service role key that ends up
// in shell history you don't control, and never commit the key anywhere.
// The temporary passwords are printed once at the end — hand them to the
// two admins directly and don't store them.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this script.");
  Deno.exit(1);
}

// Edit these two entries for your real initial admins before running.
const INITIAL_ADMINS = [
  { phone: "+911234500001", name: "Admin One" },
  { phone: "+911234500002", name: "Admin Two" },
];

function generateTempPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^&*";
  const all = upper + lower + digits + symbols;

  const randomFrom = (charset: string) => {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    return charset[bytes[0] % charset.length];
  };

  const required = [randomFrom(upper), randomFrom(lower), randomFrom(digits), randomFrom(symbols)];
  const rest = Array.from({ length: length - required.length }, () => randomFrom(all));
  const combined = [...required, ...rest];

  for (let i = combined.length - 1; i > 0; i--) {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    const j = bytes[0] % (i + 1);
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return combined.join("");
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const results: { phone: string; name: string; tempPassword: string }[] = [];

for (const { phone, name } of INITIAL_ADMINS) {
  const tempPassword = generateTempPassword();

  const { data: createdAuthUser, error: createAuthError } = await admin.auth.admin.createUser({
    phone,
    password: tempPassword,
    phone_confirm: true,
  });

  if (createAuthError || !createdAuthUser.user) {
    console.error(`Failed to create auth user for ${phone}:`, createAuthError?.message);
    continue;
  }

  const { error: insertError } = await admin.from("users").insert({
    id: createdAuthUser.user.id,
    phone,
    name,
    role: "admin",
    must_change_password: true,
    created_by: null,
  });

  if (insertError) {
    console.error(`Failed to insert users row for ${phone}:`, insertError.message);
    await admin.auth.admin.deleteUser(createdAuthUser.user.id);
    continue;
  }

  results.push({ phone, name, tempPassword });
}

console.log("\nSeeded admin accounts (temp passwords shown once — hand these off directly):\n");
for (const r of results) {
  console.log(`  ${r.name} (${r.phone}) — temp password: ${r.tempPassword}`);
}
console.log(
  "\nEach account has must_change_password = true and will be forced to set a new password on first login.\n",
);

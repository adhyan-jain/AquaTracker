// createClient() throws immediately if the URL is empty, which would crash
// the whole app (and static export) before a single screen renders when
// .env hasn't been configured yet. Falling back to a syntactically valid
// placeholder lets the app boot; any real auth/data call against it just
// fails at request time instead, which is the correct failure mode until
// .env is filled in.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export const ENABLE_SMS_OTP = false;

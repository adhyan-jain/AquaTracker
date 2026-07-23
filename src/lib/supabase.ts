import { createClient, type SupportedStorage } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../config";

// expo-secure-store has no web implementation; office/admin run in a desktop
// browser, so web falls back to localStorage there. Native (technician app)
// always uses the OS-encrypted keystore.
//
// Node 22+ ships its own bare-bones global `localStorage` (behind an
// unconfigured --localstorage-file flag), which exists but throws when
// touched. That global shows up during `expo export`'s static-render pass,
// which runs the app under Node with Platform.OS reporting "web" — so this
// checks for a real browser (window + document), not just Platform.OS.
const isBrowser = typeof window !== "undefined" && typeof document !== "undefined";

const SecureStoreAdapter: SupportedStorage = {
  getItem: (key: string) =>
    Platform.OS === "web" && isBrowser
      ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null)
      : Platform.OS === "web"
        ? Promise.resolve(null)
        : SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) =>
    Platform.OS === "web" && isBrowser
      ? Promise.resolve(globalThis.localStorage?.setItem(key, value))
      : Platform.OS === "web"
        ? Promise.resolve()
        : SecureStore.setItemAsync(key, value),
  removeItem: (key: string) =>
    Platform.OS === "web" && isBrowser
      ? Promise.resolve(globalThis.localStorage?.removeItem(key))
      : Platform.OS === "web"
        ? Promise.resolve()
        : SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: SecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

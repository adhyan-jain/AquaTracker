// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const eslintConfigPrettier = require("eslint-config-prettier");

module.exports = defineConfig([
  expoConfig,
  eslintConfigPrettier,
  {
    // supabase/ is Deno code (npm: specifiers, Deno globals), not part of the
    // Expo bundle — this config's resolver can't make sense of it.
    ignores: ["dist/*", "supabase/*"],
  },
]);

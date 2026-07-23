import { Redirect } from "expo-router";

// This file only exists so the "Admin" Tabs.Screen in ./_layout.tsx has a
// route to point at — its `href` sends navigation straight to /admin
// instead, so this component never actually renders.
export default function OfficeAdminTabPlaceholder() {
  return <Redirect href="/admin" />;
}

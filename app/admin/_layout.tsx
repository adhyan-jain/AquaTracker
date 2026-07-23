import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, typography } from "../../src/theme";

function TabLabel({ children, focused }: { children: string; focused: boolean }) {
  return (
    <Text
      style={{
        fontSize: typography.caption.fontSize,
        fontWeight: focused ? "700" : "500",
        color: focused ? colors.primary : colors.textSecondary,
      }}
    >
      {children}
    </Text>
  );
}

export default function AdminTabsLayout() {
  const { user } = useAuth();

  // Defense in depth — the real enforcement is server-side (RLS +
  // admin-create-user verifying the caller's role), this just keeps a
  // non-admin from ever seeing the tab bar flash before the root layout
  // redirects them.
  if (user && user.role !== "admin") {
    return <Redirect href="/office" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { height: 56, paddingBottom: 6, paddingTop: 6 },
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen
        name="users"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Users</TabLabel> }}
      />
      <Tabs.Screen
        name="activity-log"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Activity</TabLabel> }}
      />
      <Tabs.Screen
        name="live-map"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Live Map</TabLabel> }}
      />
    </Tabs>
  );
}

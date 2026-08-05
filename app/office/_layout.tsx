import { Tabs } from "expo-router";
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

// Admin gets everything office has, plus one "Admin" nav item leading into
// its own section (Users / Activity Log / Live Map, see app/admin/). Office
// never sees that tab at all — not even Live Map, per the location-privacy
// rule enforced server-side by the location_pings RLS policy.
export default function OfficeTabsLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { height: 56, paddingBottom: 6, paddingTop: 6 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Dashboard</TabLabel> }}
      />
      <Tabs.Screen
        name="dispatch"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Dispatch</TabLabel> }}
      />
      <Tabs.Screen
        name="jobs"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Jobs</TabLabel> }}
      />
      <Tabs.Screen
        name="customers"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Customers</TabLabel> }}
      />
      <Tabs.Screen
        name="amc"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>AMC</TabLabel> }}
      />
      <Tabs.Screen
        name="routes"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Routes</TabLabel> }}
      />
      <Tabs.Screen
        name="exports"
        options={{ tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Exports</TabLabel> }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          href: isAdmin ? "/admin" : null,
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Admin</TabLabel>,
        }}
      />

      {/* Reached from the lists above, not tabs of their own. */}
      <Tabs.Screen name="customer-form" options={{ href: null }} />
      <Tabs.Screen name="job-form" options={{ href: null }} />
      <Tabs.Screen name="job-detail" options={{ href: null }} />
    </Tabs>
  );
}

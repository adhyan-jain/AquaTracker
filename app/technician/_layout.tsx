import { Tabs } from "expo-router";
import { Text } from "react-native";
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

export default function TechnicianTabsLayout() {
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
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Today</TabLabel>,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>Profile</TabLabel>,
        }}
      />
      <Tabs.Screen
        name="job-detail"
        options={{
          // Reachable via navigation from Today's job list, not a tab itself.
          href: null,
        }}
      />
    </Tabs>
  );
}

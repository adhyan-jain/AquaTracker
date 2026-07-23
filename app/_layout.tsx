import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "../src/hooks/useAuth";
import { colors } from "../src/theme";

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const group = segments[0];

    if (!user) {
      if (group !== "auth") {
        router.replace("/auth/login");
      }
      return;
    }

    if (user.must_change_password) {
      if (segments.join("/") !== "auth/change-password") {
        router.replace("/auth/change-password");
      }
      return;
    }

    if (group === "auth" || group === undefined) {
      router.replace(user.role === "technician" ? "/technician" : "/office");
      return;
    }

    if (group === "technician" && user.role !== "technician") {
      router.replace(user.role === "admin" ? "/office" : "/office");
      return;
    }

    if (group === "office" && user.role === "technician") {
      router.replace("/technician");
      return;
    }

    if (group === "admin" && user.role !== "admin") {
      router.replace("/office");
      return;
    }
  }, [loading, user, segments, router]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});

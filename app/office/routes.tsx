import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

// Route metadata only (start/end time, distance) — no live position or
// path history here. That's admin-only, under app/admin/live-map.tsx.
export default function RoutesScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Routes" subtitle="Daily route summaries" />
      <EmptyState message="No route data yet." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

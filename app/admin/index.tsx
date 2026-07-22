import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function AdminDashboardScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Admin" subtitle="Live map, routes, and user management" />
      <EmptyState message="Live technician map will appear here once locations are being tracked." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});

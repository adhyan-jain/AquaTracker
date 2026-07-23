import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function ActivityLogScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Activity Log" subtitle="Audit trail across the whole app" />
      <EmptyState message="No activity recorded yet." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

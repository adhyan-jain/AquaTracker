import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function OfficeDashboardScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Dispatch Board" subtitle="All technician jobs" />
      <EmptyState message="No jobs scheduled yet. Create a job to get started." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});

import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function OfficeDashboardScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Dashboard" subtitle="Today at a glance" />
      <EmptyState message="Job summaries and key numbers will appear here." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});

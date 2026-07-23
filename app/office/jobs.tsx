import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function JobsScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Jobs" subtitle="All jobs, any status" />
      <EmptyState message="No jobs yet." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function TechnicianHomeScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="My Jobs" subtitle="Today's assigned jobs" />
      <EmptyState message="No jobs assigned yet. Check back once the office schedules your day." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});

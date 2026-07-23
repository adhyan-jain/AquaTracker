import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

// Stub — real job detail (status updates, photos, OTP, payment) comes later.
export default function JobDetailScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Job Detail" subtitle="Stub — full job flow coming soon" />
      <EmptyState message="Job details, status updates, and photo capture will live here." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});

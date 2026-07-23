import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

// Admin-only, by design: location_pings has no select policy for office,
// so this screen (and the data behind it) can never be reached by that
// role, even if they guessed the route.
export default function LiveMapScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Live Map" subtitle="All technicians, right now" />
      <EmptyState message="No technicians are currently online." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

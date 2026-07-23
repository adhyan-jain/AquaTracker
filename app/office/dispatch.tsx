import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function DispatchScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Dispatch" subtitle="Assign jobs to technicians" />
      <EmptyState message="No unassigned jobs right now." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

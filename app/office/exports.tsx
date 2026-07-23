import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function ExportsScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Exports" subtitle="Excel exports for jobs, customers, AMC" />
      <EmptyState message="No exports generated yet." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

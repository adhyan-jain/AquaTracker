import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function CustomersScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Customers" />
      <EmptyState message="No customers added yet." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

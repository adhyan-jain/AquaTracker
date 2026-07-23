import { StyleSheet, View } from "react-native";
import { EmptyState, ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function AmcScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="AMC Contracts" />
      <EmptyState message="No AMC contracts yet." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

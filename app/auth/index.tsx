import { StyleSheet, View } from "react-native";
import { ScreenHeader } from "../../src/components";
import { spacing } from "../../src/theme";

export default function AuthScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Sign in" subtitle="RO Service Tracker" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});

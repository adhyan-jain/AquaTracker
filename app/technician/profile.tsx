import { StyleSheet, Text, View } from "react-native";
import { Button, Card, ScreenHeader } from "../../src/components";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing, typography } from "../../src/theme";

export default function TechnicianProfileScreen() {
  const { user, signOut } = useAuth();

  return (
    <View style={styles.container}>
      <ScreenHeader title="Profile" />
      <Card>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.detail}>{user?.phone}</Text>
        <Text style={styles.detail}>Technician</Text>
      </Card>
      <View style={styles.signOut}>
        <Button label="Sign out" onPress={signOut} variant="destructive" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  name: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  detail: {
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  signOut: {
    marginTop: spacing.xl,
  },
});

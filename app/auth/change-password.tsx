import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, Card, ScreenHeader, TextField } from "../../src/components";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme";

const MIN_PASSWORD_LENGTH = 8;

export default function ChangePasswordScreen() {
  const { changePassword, signOut } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    const { error: changeError } = await changePassword(newPassword);
    setSubmitting(false);

    if (changeError) {
      setError(changeError);
    }
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Set a new password"
        subtitle="You must set your own password before continuing."
      />

      <Card style={styles.card}>
        <TextField
          label="New password"
          placeholder="At least 8 characters"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <TextField
          label="Confirm new password"
          placeholder="Re-enter password"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button label="Save password" onPress={handleSubmit} loading={submitting} />
        <View style={styles.signOutRow}>
          <Button label="Sign out instead" onPress={signOut} variant="secondary" />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundMuted,
  },
  card: {
    marginHorizontal: spacing.lg,
  },
  error: {
    marginBottom: spacing.lg,
    fontSize: 14,
    color: colors.error,
  },
  signOutRow: {
    marginTop: spacing.md,
  },
});

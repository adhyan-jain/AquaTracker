import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, Card, TextField } from "../../src/components";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing, typography } from "../../src/theme";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);

    if (!phone.trim() || !password) {
      setError("Enter your phone number and password.");
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn(phone.trim(), password);
    setSubmitting(false);

    if (signInError) {
      setError(signInError);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.brand}>
        <Text style={styles.brandTitle}>RO Service Tracker</Text>
        <Text style={styles.brandSubtitle}>Sign in to continue</Text>
      </View>

      <Card>
        <TextField
          label="Phone number"
          placeholder="9876543210"
          keyboardType="phone-pad"
          autoCapitalize="none"
          autoCorrect={false}
          value={phone}
          onChangeText={setPhone}
        />
        <TextField
          label="Password"
          placeholder="••••••••"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          value={password}
          onChangeText={setPassword}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button label="Sign in" onPress={handleSubmit} loading={submitting} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.backgroundMuted,
  },
  brand: {
    marginBottom: spacing.xxl,
    alignItems: "center",
  },
  brandTitle: {
    fontSize: typography.heading1.fontSize,
    fontWeight: typography.heading1.fontWeight,
    color: colors.primary,
  },
  brandSubtitle: {
    marginTop: spacing.xs,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  error: {
    marginBottom: spacing.lg,
    fontSize: typography.bodySmall.fontSize,
    color: colors.error,
  },
});

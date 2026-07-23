import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, Card, ScreenHeader, TextField } from "../../src/components";
import { supabase } from "../../src/lib/supabase";
import { colors, radius, spacing, typography } from "../../src/theme";
import type { UserRole } from "../../src/types/user";

const ROLE_OPTIONS: UserRole[] = ["technician", "office", "admin"];

interface CreatedAccount {
  phone: string;
  name: string;
  role: UserRole;
  tempPassword: string;
}

export default function AdminUsersScreen() {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("technician");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedAccount | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit() {
    setError(null);
    setCreated(null);
    setCopied(false);

    if (!phone.trim() || !name.trim()) {
      setError("Phone number and name are required.");
      return;
    }

    setSubmitting(true);
    const { data, error: invokeError } = await supabase.functions.invoke("admin-create-user", {
      body: { phone: phone.trim(), name: name.trim(), role },
    });
    setSubmitting(false);

    if (invokeError || !data?.tempPassword) {
      let message = "Could not create the account.";
      if (invokeError && typeof invokeError === "object" && "context" in invokeError) {
        try {
          const body = await (invokeError as { context: Response }).context.clone().json();
          if (typeof body?.error === "string") message = body.error;
        } catch {
          // keep the generic message
        }
      }
      setError(message);
      return;
    }

    setCreated({ phone: phone.trim(), name: name.trim(), role, tempPassword: data.tempPassword });
    setPhone("");
    setName("");
    setRole("technician");
  }

  async function handleCopy() {
    if (!created) return;
    await Clipboard.setStringAsync(created.tempPassword);
    setCopied(true);
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Users" subtitle="Create a staff account" />

      <Card style={styles.card}>
        <TextField
          label="Phone number"
          placeholder="9876543210"
          keyboardType="phone-pad"
          autoCapitalize="none"
          value={phone}
          onChangeText={setPhone}
        />
        <TextField label="Name" placeholder="Full name" value={name} onChangeText={setName} />

        <Text style={styles.roleLabel}>Role</Text>
        <View style={styles.roleRow}>
          {ROLE_OPTIONS.map((option) => (
            <Button
              key={option}
              label={option}
              onPress={() => setRole(option)}
              variant={role === option ? "primary" : "secondary"}
            />
          ))}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button label="Create account" onPress={handleSubmit} loading={submitting} />
      </Card>

      {created ? (
        <Card style={styles.card}>
          <Text style={styles.resultTitle}>Account created</Text>
          <Text style={styles.resultLine}>
            {created.name} — {created.phone} ({created.role})
          </Text>
          <View style={styles.passwordBox}>
            <Text style={styles.passwordText}>{created.tempPassword}</Text>
          </View>
          <Text style={styles.warning}>
            This temporary password will not be shown again. Share it with {created.name} directly
            now.
          </Text>
          <Button
            label={copied ? "Copied" : "Copy password"}
            onPress={handleCopy}
            variant="secondary"
          />
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  card: {
    marginBottom: spacing.lg,
  },
  roleLabel: {
    fontSize: typography.bodySmall.fontSize,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  roleRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  error: {
    marginBottom: spacing.lg,
    fontSize: typography.bodySmall.fontSize,
    color: colors.error,
  },
  resultTitle: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  resultLine: {
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  passwordBox: {
    backgroundColor: colors.backgroundMuted,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  passwordText: {
    fontSize: typography.heading3.fontSize,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  warning: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.warning,
    marginBottom: spacing.md,
  },
});

import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Card, EmptyState, ScreenHeader, TextField } from "../../src/components";
import { useAuth } from "../../src/hooks/useAuth";
import { createCustomer, getCustomer, updateCustomer } from "../../src/lib/customers";
import { colors, spacing, typography } from "../../src/theme";

export default function CustomerFormScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [pincode, setPincode] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string; pincode?: string }>(
    {},
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;

    (async () => {
      setLoadError(null);
      try {
        const customer = await getCustomer(id);
        if (!active) return;
        if (!customer) {
          setLoadError("That customer no longer exists.");
          return;
        }
        setName(customer.name);
        setPhone(customer.phone);
        setAddress(customer.address ?? "");
        setArea(customer.area ?? "");
        setPincode(customer.pincode ?? "");
        setNotes(customer.notes ?? "");
      } catch (err) {
        if (active) setLoadError(err instanceof Error ? err.message : "Could not load customer.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  function validate() {
    const errors: { name?: string; phone?: string; pincode?: string } = {};
    if (!name.trim()) errors.name = "Enter the customer's name.";
    if (!phone.trim()) {
      errors.phone = "Enter a phone number.";
    } else if (phone.replace(/\D/g, "").length < 10) {
      errors.phone = "That doesn't look like a full phone number.";
    }
    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      errors.pincode = "Pincode should be 6 digits.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit() {
    setSubmitError(null);
    if (!validate() || !user) return;

    const input = {
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim() || null,
      area: area.trim() || null,
      pincode: pincode.trim() || null,
      notes: notes.trim() || null,
    };

    setSubmitting(true);
    try {
      if (id) {
        await updateCustomer(id, input);
      } else {
        await createCustomer(input, user.id);
      }
      router.back();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save the customer.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Customer" onBack={() => router.back()} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Customer" onBack={() => router.back()} />
        <EmptyState message={loadError} actionLabel="Go back" onAction={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={isEdit ? "Edit customer" : "New customer"}
        subtitle={isEdit ? "Update this customer's details" : "Add a customer to book jobs for"}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Card style={styles.card}>
          <TextField
            label="Name"
            placeholder="Full name"
            value={name}
            onChangeText={setName}
            error={fieldErrors.name}
          />
          <TextField
            label="Phone number"
            placeholder="9876543210"
            keyboardType="phone-pad"
            autoCapitalize="none"
            autoCorrect={false}
            value={phone}
            onChangeText={setPhone}
            error={fieldErrors.phone}
          />
          <TextField
            label="Address"
            placeholder="House / flat, street, landmark"
            value={address}
            onChangeText={setAddress}
            multiline
            numberOfLines={3}
            style={styles.multiline}
          />
          <TextField label="Area" placeholder="Locality or neighbourhood" value={area} onChangeText={setArea} />
          <TextField
            label="Pincode"
            placeholder="560001"
            keyboardType="number-pad"
            value={pincode}
            onChangeText={setPincode}
            error={fieldErrors.pincode}
          />
          <TextField
            label="Notes"
            placeholder="Anything the technician should know"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            style={styles.multiline}
          />

          <Text style={styles.hint}>
            Map location is added later — this form doesn&apos;t need coordinates.
          </Text>

          {submitError ? <Text style={styles.error}>{submitError}</Text> : null}

          <Button
            label={isEdit ? "Save changes" : "Create customer"}
            onPress={handleSubmit}
            loading={submitting}
          />
          <View style={styles.cancel}>
            <Button label="Cancel" onPress={() => router.back()} variant="secondary" />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundMuted },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: { alignSelf: "center", width: "100%", maxWidth: 640 },
  centered: { paddingVertical: spacing.xxxl, alignItems: "center" },
  multiline: { minHeight: 88, paddingTop: spacing.md, textAlignVertical: "top" },
  hint: {
    marginBottom: spacing.lg,
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
  },
  error: {
    marginBottom: spacing.lg,
    fontSize: typography.bodySmall.fontSize,
    color: colors.error,
  },
  cancel: { marginTop: spacing.md },
});

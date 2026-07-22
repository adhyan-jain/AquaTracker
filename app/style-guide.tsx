// Temporary screen for sanity-checking the design foundation.
// Safe to delete once real screens exist for every component/color.
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Card, EmptyState, ScreenHeader, StatusBadge, TextField } from "../src/components";
import { colors, spacing, typography } from "../src/theme";
import type { JobStatus } from "../src/types/job";

const STATUSES: JobStatus[] = [
  "unassigned",
  "assigned",
  "en_route",
  "reached",
  "in_progress",
  "completed",
  "cancelled",
];

const SWATCHES: { label: string; color: string }[] = [
  { label: "primary", color: colors.primary },
  { label: "primaryDark", color: colors.primaryDark },
  { label: "primaryLight", color: colors.primaryLight },
  { label: "accent", color: colors.accent },
  { label: "backgroundMuted", color: colors.backgroundMuted },
  { label: "border", color: colors.border },
  { label: "textPrimary", color: colors.textPrimary },
  { label: "textSecondary", color: colors.textSecondary },
  { label: "warning", color: colors.warning },
  { label: "error", color: colors.error },
];

export default function StyleGuideScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ScreenHeader title="Style Guide" subtitle="Design foundation sanity check" />

      <Section title="Buttons">
        <View style={styles.row}>
          <Button label="Primary" onPress={() => {}} />
        </View>
        <View style={styles.row}>
          <Button label="Secondary" onPress={() => {}} variant="secondary" />
        </View>
        <View style={styles.row}>
          <Button label="Destructive" onPress={() => {}} variant="destructive" />
        </View>
        <View style={styles.row}>
          <Button label="Loading" onPress={() => {}} loading />
        </View>
        <View style={styles.row}>
          <Button label="Disabled" onPress={() => {}} disabled />
        </View>
      </Section>

      <Section title="Status Badges">
        <View style={[styles.row, styles.wrap]}>
          {STATUSES.map((status) => (
            <View key={status} style={styles.badgeSlot}>
              <StatusBadge status={status} />
            </View>
          ))}
        </View>
      </Section>

      <Section title="Cards">
        <Card style={styles.cardSpacing}>
          <Text style={styles.cardTitle}>Job #1042</Text>
          <Text style={styles.cardBody}>Ramesh Kumar — RO service due</Text>
        </Card>
        <Card>
          <Text style={styles.cardTitle}>Job #1043</Text>
          <Text style={styles.cardBody}>Priya Nair — filter replacement</Text>
        </Card>
      </Section>

      <Section title="Text Fields">
        <TextField label="Phone number" placeholder="9876543210" keyboardType="phone-pad" />
        <TextField
          label="Password"
          placeholder="••••••••"
          secureTextEntry
          error="Minimum 8 characters"
        />
      </Section>

      <Section title="Empty State">
        <Card>
          <EmptyState
            message="No technicians online right now."
            actionLabel="Refresh"
            onAction={() => {}}
          />
        </Card>
      </Section>

      <Section title="Color Palette">
        <View style={[styles.row, styles.wrap]}>
          {SWATCHES.map((swatch) => (
            <View key={swatch.label} style={styles.swatchSlot}>
              <View style={[styles.swatch, { backgroundColor: swatch.color }]} />
              <Text style={styles.swatchLabel}>{swatch.label}</Text>
            </View>
          ))}
        </View>
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xxxl,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  row: {
    marginBottom: spacing.sm,
  },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  badgeSlot: {
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  cardSpacing: {
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontSize: typography.bodyStrong.fontSize,
    fontWeight: typography.bodyStrong.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  cardBody: {
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  swatchSlot: {
    width: 96,
    marginRight: spacing.md,
    marginBottom: spacing.md,
    alignItems: "center",
  },
  swatch: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  swatchLabel: {
    marginTop: spacing.xs,
    fontSize: typography.caption.fontSize,
    color: colors.textSecondary,
    textAlign: "center",
  },
});

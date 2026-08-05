import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Card, EmptyState, ScreenHeader, StatusBadge } from "../../src/components";
import { formatDate, formatWindow } from "../../src/lib/format";
import { getJob } from "../../src/lib/jobs";
import { colors, spacing, typography } from "../../src/theme";
import { JOB_TYPE_LABELS, type JobWithRelations } from "../../src/types/job";

// Read-only for now: status updates, photos, OTP and payment land in phase 4.
export default function TechnicianJobDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [job, setJob] = useState<JobWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      setError("No job selected.");
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const row = await getJob(id);
      if (!row) {
        setError("That job isn't available.");
        return;
      }
      setJob(row);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the job.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Job" onBack={() => router.back()} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (error || !job) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Job" onBack={() => router.back()} />
        <EmptyState
          message={error ?? "That job isn't available."}
          actionLabel="Back to today"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const address = [job.customer?.address, job.customer?.area, job.customer?.pincode]
    .filter(Boolean)
    .join(", ");

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={job.customer?.name ?? "Job"}
        subtitle={JOB_TYPE_LABELS[job.job_type]}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.card}>
          <Text style={styles.window}>{formatWindow(job.window_start, job.window_end)}</Text>
          <Text style={styles.date}>{formatDate(job.scheduled_date)}</Text>
          <View style={styles.badgeRow}>
            <StatusBadge status={job.status} />
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Customer</Text>
          <Text style={styles.value}>{job.customer?.name ?? "Unknown"}</Text>
          {job.customer?.phone ? <Text style={styles.value}>{job.customer.phone}</Text> : null}
          <Text style={styles.muted}>{address || "No address on file"}</Text>
        </Card>

        {job.description ? (
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>What needs doing</Text>
            <Text style={styles.value}>{job.description}</Text>
          </Card>
        ) : null}

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Next steps</Text>
          <Text style={styles.muted}>
            Marking yourself en route, capturing photos, OTP verification and payment will appear
            here in the next update.
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundMuted },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: { marginBottom: spacing.lg },
  centered: { paddingVertical: spacing.xxxl, alignItems: "center" },
  window: {
    fontSize: typography.heading2.fontSize,
    fontWeight: typography.heading2.fontWeight,
    color: colors.primary,
  },
  date: {
    marginTop: spacing.xs,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  badgeRow: { marginTop: spacing.md },
  sectionTitle: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  value: {
    fontSize: typography.body.fontSize,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  muted: {
    marginTop: spacing.xs,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
});

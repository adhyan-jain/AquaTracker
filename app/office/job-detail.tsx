import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Card, EmptyState, ScreenHeader, StatusBadge } from "../../src/components";
import { formatDate, formatTimestamp, formatWindow } from "../../src/lib/format";
import { getJob } from "../../src/lib/jobs";
import { colors, spacing, typography } from "../../src/theme";
import { JOB_TYPE_LABELS, type JobWithRelations } from "../../src/types/job";

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function OfficeJobDetailScreen() {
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
        setError("That job no longer exists.");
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
          message={error ?? "That job no longer exists."}
          actionLabel="Back to jobs"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  // Only the stamps that have actually been recorded — the rest of the
  // lifecycle gets filled in by the technician flow in phase 4.
  const timeline = [
    { label: "Created", value: job.created_at },
    { label: "Assigned", value: job.assigned_at },
    { label: "En route", value: job.en_route_at },
    { label: "Reached", value: job.reached_at },
    { label: "Started", value: job.started_at },
    { label: "Completed", value: job.completed_at },
    { label: "Cancelled", value: job.cancelled_at },
  ].filter((entry) => Boolean(entry.value));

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
          <View style={styles.statusRow}>
            <StatusBadge status={job.status} />
            <Button
              label="Edit job"
              variant="secondary"
              onPress={() => router.push(`/office/job-form?id=${job.id}`)}
            />
          </View>

          <DetailRow label="Scheduled" value={formatDate(job.scheduled_date)} />
          <DetailRow label="Window" value={formatWindow(job.window_start, job.window_end)} />
          <DetailRow
            label="Technician"
            value={job.technician ? job.technician.name : "Not assigned yet"}
          />
          {job.description ? <DetailRow label="Description" value={job.description} /> : null}
          {job.notes ? <DetailRow label="Technician notes" value={job.notes} /> : null}
          {job.cancellation_reason ? (
            <DetailRow label="Cancellation reason" value={job.cancellation_reason} />
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Customer</Text>
          <DetailRow label="Name" value={job.customer?.name ?? "Unknown"} />
          <DetailRow label="Phone" value={job.customer?.phone ?? "—"} />
          <DetailRow label="Address" value={address || "No address on file"} />
          {job.customer ? (
            <View style={styles.cardAction}>
              <Button
                label="Open customer"
                variant="secondary"
                onPress={() => router.push(`/office/customer-form?id=${job.customer?.id}`)}
              />
            </View>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>History</Text>
          {timeline.map((entry) => (
            <DetailRow
              key={entry.label}
              label={entry.label}
              value={formatTimestamp(entry.value) ?? "—"}
            />
          ))}
          <Text style={styles.hint}>
            Further steps are stamped as the technician works the job.
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundMuted },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: { alignSelf: "center", width: "100%", maxWidth: 720, marginBottom: spacing.lg },
  centered: { paddingVertical: spacing.xxxl, alignItems: "center" },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  detailLabel: {
    width: 132,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  detailValue: {
    flex: 1,
    fontSize: typography.body.fontSize,
    color: colors.textPrimary,
  },
  cardAction: { marginTop: spacing.lg },
  hint: {
    marginTop: spacing.md,
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
  },
});

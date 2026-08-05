import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Card, EmptyState, ScreenHeader, StatusBadge } from "../../src/components";
import { useAuth } from "../../src/hooks/useAuth";
import { formatDate, formatWindow, todayIso } from "../../src/lib/format";
import { listJobsForTechnicianOnDate } from "../../src/lib/jobs";
import { colors, radius, spacing, typography } from "../../src/theme";
import { JOB_TYPE_LABELS, type JobWithRelations } from "../../src/types/job";

export default function TechnicianTodayScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [jobs, setJobs] = useState<JobWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = todayIso();

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      setJobs(await listJobsForTechnicianOnDate(user.id, today));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your jobs.");
    } finally {
      setLoading(false);
    }
  }, [user, today]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  // Deliberately large and high-contrast: this gets read at arm's length,
  // outdoors, often in a hurry.
  function renderJob(job: JobWithRelations) {
    const address = [job.customer?.address, job.customer?.area].filter(Boolean).join(", ");
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/technician/job-detail?id=${job.id}`)}
        style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
      >
        <Card style={styles.card}>
          <Text style={styles.window}>{formatWindow(job.window_start, job.window_end)}</Text>
          <Text style={styles.customer}>{job.customer?.name ?? "Unknown customer"}</Text>
          <Text style={styles.jobType}>{JOB_TYPE_LABELS[job.job_type]}</Text>
          {address ? (
            <Text style={styles.address} numberOfLines={2}>
              {address}
            </Text>
          ) : null}
          {job.customer?.phone ? <Text style={styles.phone}>{job.customer.phone}</Text> : null}
          <View style={styles.badgeRow}>
            <StatusBadge status={job.status} />
          </View>
        </Card>
      </Pressable>
    );
  }

  function body() {
    if (loading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    if (error) {
      return (
        <EmptyState
          message={`Couldn't load your jobs. ${error}`}
          actionLabel="Try again"
          onAction={() => {
            setLoading(true);
            load();
          }}
        />
      );
    }

    if (jobs.length === 0) {
      return (
        <EmptyState
          message="Nothing scheduled for you today. Check back if the office adds a job."
          actionLabel="Refresh"
          onAction={() => {
            setLoading(true);
            load();
          }}
        />
      );
    }

    return (
      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderJob(item)}
        contentContainerStyle={styles.list}
      />
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Today"
        subtitle={
          loading || error
            ? formatDate(today)
            : `${formatDate(today)} · ${jobs.length} ${jobs.length === 1 ? "job" : "jobs"}`
        }
      />
      {body()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundMuted },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  centered: { paddingVertical: spacing.xxxl, alignItems: "center" },
  row: { marginBottom: spacing.lg, borderRadius: radius.lg },
  rowPressed: { opacity: 0.85 },
  card: { paddingVertical: spacing.xl },
  window: {
    fontSize: typography.heading2.fontSize,
    fontWeight: typography.heading2.fontWeight,
    color: colors.primary,
  },
  customer: {
    marginTop: spacing.xs,
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
  },
  jobType: {
    marginTop: 2,
    fontSize: typography.body.fontSize,
    color: colors.textPrimary,
  },
  address: {
    marginTop: spacing.sm,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  phone: {
    marginTop: 2,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  badgeRow: { marginTop: spacing.md },
});

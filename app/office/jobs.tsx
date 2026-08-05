import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Button,
  Card,
  EmptyState,
  ScreenHeader,
  Select,
  StatusBadge,
  TextField,
} from "../../src/components";
import { formatDate, formatWindow, isValidIsoDate } from "../../src/lib/format";
import { listActiveTechnicians, listJobs, type JobFilters } from "../../src/lib/jobs";
import { colors, radius, spacing, typography } from "../../src/theme";
import { JOB_STATUS_LABELS, JOB_TYPE_LABELS, type JobStatus, type JobWithRelations } from "../../src/types/job";
import type { UserProfile } from "../../src/types/user";

const STATUS_OPTIONS: { value: JobStatus | "all"; label: string }[] = [
  { value: "all", label: "All statuses" },
  ...(Object.keys(JOB_STATUS_LABELS) as JobStatus[]).map((status) => ({
    value: status,
    label: JOB_STATUS_LABELS[status],
  })),
];

export default function JobsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  // Below this the table columns stop being readable, so the same data is
  // rendered as cards instead.
  const isWide = width >= 900;

  const [status, setStatus] = useState<JobStatus | "all">("all");
  const [technicianId, setTechnicianId] = useState<string>("all");
  const [date, setDate] = useState("");
  const [jobs, setJobs] = useState<JobWithRelations[]>([]);
  const [technicians, setTechnicians] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const dateIsValid = date.trim() === "" || isValidIsoDate(date.trim());

  const load = useCallback(async () => {
    setError(null);
    try {
      const filters: JobFilters = {
        status,
        technicianId,
        scheduledDate: dateIsValid && date.trim() ? date.trim() : undefined,
      };
      const [jobRows, technicianRows] = await Promise.all([
        listJobs(filters),
        listActiveTechnicians(),
      ]);
      setJobs(jobRows);
      setTechnicians(technicianRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load jobs.");
    } finally {
      setLoading(false);
    }
  }, [status, technicianId, date, dateIsValid]);

  // Refetch on focus so a job created or edited on another screen shows up
  // as soon as the user comes back to the list.
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const technicianOptions = [
    { value: "all", label: "All technicians" },
    { value: "unassigned", label: "Unassigned" },
    ...technicians.map((technician) => ({ value: technician.id, label: technician.name })),
  ];

  function openJob(job: JobWithRelations) {
    router.push(`/office/job-detail?id=${job.id}`);
  }

  function renderCard(job: JobWithRelations) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => openJob(job)}
        style={({ pressed }) => [styles.cardRow, pressed ? styles.pressed : null]}
      >
        <Card>
          <View style={styles.cardHeader}>
            <Text style={styles.customerName}>{job.customer?.name ?? "Unknown customer"}</Text>
            <StatusBadge status={job.status} />
          </View>
          <Text style={styles.jobType}>{JOB_TYPE_LABELS[job.job_type]}</Text>
          <Text style={styles.metaLine}>
            {formatDate(job.scheduled_date)} · {formatWindow(job.window_start, job.window_end)}
          </Text>
          <Text style={styles.metaLine}>
            {job.technician ? job.technician.name : "No technician assigned"}
          </Text>
          {job.customer?.area ? <Text style={styles.metaLine}>{job.customer.area}</Text> : null}
        </Card>
      </Pressable>
    );
  }

  function renderTable() {
    return (
      <ScrollView style={styles.tableScroll} contentContainerStyle={styles.tableContent}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, styles.colCustomer]}>Customer</Text>
          <Text style={[styles.th, styles.colType]}>Type</Text>
          <Text style={[styles.th, styles.colDate]}>Date</Text>
          <Text style={[styles.th, styles.colWindow]}>Window</Text>
          <Text style={[styles.th, styles.colTechnician]}>Technician</Text>
          <Text style={[styles.th, styles.colStatus]}>Status</Text>
        </View>
        {jobs.map((job) => (
          <Pressable
            key={job.id}
            accessibilityRole="button"
            onPress={() => openJob(job)}
            style={({ pressed }) => [styles.tr, pressed ? styles.trPressed : null]}
          >
            <View style={styles.colCustomer}>
              <Text style={styles.tdStrong}>{job.customer?.name ?? "Unknown customer"}</Text>
              {job.customer?.area ? <Text style={styles.tdMuted}>{job.customer.area}</Text> : null}
            </View>
            <Text style={[styles.td, styles.colType]}>{JOB_TYPE_LABELS[job.job_type]}</Text>
            <Text style={[styles.td, styles.colDate]}>{formatDate(job.scheduled_date)}</Text>
            <Text style={[styles.td, styles.colWindow]}>
              {formatWindow(job.window_start, job.window_end)}
            </Text>
            <Text style={[styles.td, styles.colTechnician]}>
              {job.technician ? job.technician.name : "—"}
            </Text>
            <View style={styles.colStatus}>
              <StatusBadge status={job.status} />
            </View>
          </Pressable>
        ))}
      </ScrollView>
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
          message={`Couldn't load jobs. ${error}`}
          actionLabel="Try again"
          onAction={() => {
            setLoading(true);
            load();
          }}
        />
      );
    }

    if (jobs.length === 0) {
      const filtered = status !== "all" || technicianId !== "all" || date.trim() !== "";
      return filtered ? (
        <EmptyState
          message="No jobs match these filters."
          actionLabel="Clear filters"
          onAction={() => {
            setStatus("all");
            setTechnicianId("all");
            setDate("");
          }}
        />
      ) : (
        <EmptyState
          message="No jobs booked yet. Create the first one to get a technician moving."
          actionLabel="Create job"
          onAction={() => router.push("/office/job-form")}
        />
      );
    }

    return isWide ? (
      renderTable()
    ) : (
      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderCard(item)}
        contentContainerStyle={styles.list}
      />
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Jobs"
        subtitle={
          loading || error
            ? "All jobs, any status"
            : `${jobs.length} ${jobs.length === 1 ? "job" : "jobs"}`
        }
      />

      <View style={[styles.filters, isWide ? styles.filtersWide : null]}>
        <View style={styles.filterField}>
          <Select
            label="Status"
            value={status}
            options={STATUS_OPTIONS}
            onChange={(value) => setStatus(value)}
          />
        </View>
        <View style={styles.filterField}>
          <Select
            label="Technician"
            value={technicianId}
            options={technicianOptions}
            onChange={(value) => setTechnicianId(value)}
          />
        </View>
        <View style={styles.filterField}>
          <TextField
            label="Date"
            placeholder="YYYY-MM-DD"
            value={date}
            onChangeText={setDate}
            autoCapitalize="none"
            autoCorrect={false}
            error={dateIsValid ? undefined : "Use YYYY-MM-DD"}
          />
        </View>
        <View style={styles.newJobButton}>
          <Button label="Create job" onPress={() => router.push("/office/job-form")} />
        </View>
      </View>

      {body()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundMuted },
  filters: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  filtersWide: { flexDirection: "row", alignItems: "flex-end" },
  filterField: { flex: 1, minWidth: 180 },
  newJobButton: { marginBottom: spacing.lg },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  centered: { paddingVertical: spacing.xxxl, alignItems: "center" },
  cardRow: { marginBottom: spacing.md, borderRadius: radius.lg },
  pressed: { opacity: 0.85 },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  customerName: {
    flex: 1,
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
  },
  jobType: {
    fontSize: typography.bodyStrong.fontSize,
    fontWeight: typography.bodyStrong.fontWeight,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  metaLine: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
    marginTop: 2,
  },

  tableScroll: { flex: 1 },
  tableContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  tableHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  th: {
    fontSize: typography.bodySmall.fontSize,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  tr: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  trPressed: { backgroundColor: colors.backgroundMuted },
  td: { fontSize: typography.body.fontSize, color: colors.textPrimary },
  tdStrong: {
    fontSize: typography.body.fontSize,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  tdMuted: { fontSize: typography.bodySmall.fontSize, color: colors.textSecondary },
  colCustomer: { flex: 2.2, paddingRight: spacing.sm },
  colType: { flex: 1.4, paddingRight: spacing.sm },
  colDate: { flex: 1.2, paddingRight: spacing.sm },
  colWindow: { flex: 1.4, paddingRight: spacing.sm },
  colTechnician: { flex: 1.4, paddingRight: spacing.sm },
  colStatus: { flex: 1.2 },
});

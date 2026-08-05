import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Card, EmptyState, ScreenHeader, Select, TextField } from "../../src/components";
import { useAuth } from "../../src/hooks/useAuth";
import { createCustomer, listCustomers } from "../../src/lib/customers";
import { isValidIsoDate, isValidTime, todayIso } from "../../src/lib/format";
import { createJob, getJob, listActiveTechnicians, updateJob } from "../../src/lib/jobs";
import { colors, spacing, typography } from "../../src/theme";
import type { Customer } from "../../src/types/customer";
import { JOB_TYPE_LABELS, type Job, type JobType } from "../../src/types/job";
import type { UserProfile } from "../../src/types/user";

const JOB_TYPE_OPTIONS = (Object.keys(JOB_TYPE_LABELS) as JobType[]).map((type) => ({
  value: type,
  label: JOB_TYPE_LABELS[type],
}));

const UNASSIGNED = "unassigned";

interface FieldErrors {
  customer?: string;
  quickAddName?: string;
  quickAddPhone?: string;
  scheduledDate?: string;
  windowStart?: string;
  windowEnd?: string;
}

export default function JobFormScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [technicians, setTechnicians] = useState<UserProfile[]>([]);
  const [existingJob, setExistingJob] = useState<Job | null>(null);

  const [customerId, setCustomerId] = useState<string | null>(null);
  const [jobType, setJobType] = useState<JobType>("repair");
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState(todayIso());
  const [windowStart, setWindowStart] = useState("");
  const [windowEnd, setWindowEnd] = useState("");
  const [technicianId, setTechnicianId] = useState<string>(UNASSIGNED);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddName, setQuickAddName] = useState("");
  const [quickAddPhone, setQuickAddPhone] = useState("");
  const [quickAddArea, setQuickAddArea] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      setLoadError(null);
      try {
        const [customerRows, technicianRows, job] = await Promise.all([
          listCustomers(),
          listActiveTechnicians(),
          id ? getJob(id) : Promise.resolve(null),
        ]);
        if (!active) return;

        setCustomers(customerRows);
        setTechnicians(technicianRows);

        if (id) {
          if (!job) {
            setLoadError("That job no longer exists.");
            return;
          }
          setExistingJob(job);
          setCustomerId(job.customer_id);
          setJobType(job.job_type);
          setDescription(job.description ?? "");
          setScheduledDate(job.scheduled_date ?? "");
          // Postgres hands back "HH:MM:SS"; the form works in "HH:MM".
          setWindowStart(job.window_start ? job.window_start.slice(0, 5) : "");
          setWindowEnd(job.window_end ? job.window_end.slice(0, 5) : "");
          setTechnicianId(job.technician_id ?? UNASSIGNED);
        }
      } catch (err) {
        if (active) setLoadError(err instanceof Error ? err.message : "Could not load the form.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  function validate(): boolean {
    const errors: FieldErrors = {};

    if (quickAddOpen) {
      if (!quickAddName.trim()) errors.quickAddName = "Enter the customer's name.";
      if (quickAddPhone.replace(/\D/g, "").length < 10) {
        errors.quickAddPhone = "Enter a full phone number.";
      }
    } else if (!customerId) {
      errors.customer = "Pick a customer, or add a new one.";
    }

    if (scheduledDate.trim() && !isValidIsoDate(scheduledDate.trim())) {
      errors.scheduledDate = "Use YYYY-MM-DD.";
    }
    if (windowStart.trim() && !isValidTime(windowStart.trim())) {
      errors.windowStart = "Use 24-hour HH:MM.";
    }
    if (windowEnd.trim() && !isValidTime(windowEnd.trim())) {
      errors.windowEnd = "Use 24-hour HH:MM.";
    }
    if (
      !errors.windowStart &&
      !errors.windowEnd &&
      windowStart.trim() &&
      windowEnd.trim() &&
      windowEnd.trim() < windowStart.trim()
    ) {
      errors.windowEnd = "The window can't end before it starts.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit() {
    setSubmitError(null);
    if (!validate() || !user) return;

    setSubmitting(true);
    try {
      let targetCustomerId = customerId;

      // Quick-add creates the customer first so the job always points at a
      // real row; a failure here surfaces before anything else is written.
      if (quickAddOpen) {
        const created = await createCustomer(
          {
            name: quickAddName.trim(),
            phone: quickAddPhone.trim(),
            address: null,
            area: quickAddArea.trim() || null,
            pincode: null,
            notes: null,
          },
          user.id,
        );
        targetCustomerId = created.id;
      }

      if (!targetCustomerId) {
        setSubmitError("Pick a customer first.");
        return;
      }

      const input = {
        customer_id: targetCustomerId,
        technician_id: technicianId === UNASSIGNED ? null : technicianId,
        job_type: jobType,
        description: description.trim() || null,
        scheduled_date: scheduledDate.trim() || null,
        window_start: windowStart.trim() || null,
        window_end: windowEnd.trim() || null,
      };

      if (id && existingJob) {
        await updateJob(id, input, existingJob, user);
      } else {
        await createJob(input, user);
      }
      router.back();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save the job.");
    } finally {
      setSubmitting(false);
    }
  }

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

  if (loadError) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Job" onBack={() => router.back()} />
        <EmptyState message={loadError} actionLabel="Go back" onAction={() => router.back()} />
      </View>
    );
  }

  const customerOptions = customers.map((customer) => ({
    value: customer.id,
    label: customer.name,
    hint: [customer.phone, customer.area].filter(Boolean).join(" · "),
  }));

  const technicianOptions = [
    { value: UNASSIGNED, label: "Leave unassigned" },
    ...technicians.map((technician) => ({
      value: technician.id,
      label: technician.name,
      hint: technician.phone,
    })),
  ];

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={isEdit ? "Edit job" : "New job"}
        subtitle={isEdit ? "Update this job's details" : "Book a visit and assign a technician"}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Customer</Text>

          {quickAddOpen ? (
            <View>
              <TextField
                label="Name"
                placeholder="Full name"
                value={quickAddName}
                onChangeText={setQuickAddName}
                error={fieldErrors.quickAddName}
              />
              <TextField
                label="Phone number"
                placeholder="9876543210"
                keyboardType="phone-pad"
                autoCapitalize="none"
                value={quickAddPhone}
                onChangeText={setQuickAddPhone}
                error={fieldErrors.quickAddPhone}
              />
              <TextField
                label="Area"
                placeholder="Locality (optional)"
                value={quickAddArea}
                onChangeText={setQuickAddArea}
              />
              <View style={styles.inlineAction}>
                <Button
                  label="Pick an existing customer instead"
                  variant="secondary"
                  onPress={() => {
                    setQuickAddOpen(false);
                    setFieldErrors({});
                  }}
                />
              </View>
            </View>
          ) : (
            <View>
              <Select
                label="Customer"
                value={customerId}
                options={customerOptions}
                onChange={setCustomerId}
                placeholder={
                  customers.length === 0 ? "No customers yet — add one" : "Search and select…"
                }
                error={fieldErrors.customer}
                disabled={customers.length === 0}
              />
              <View style={styles.inlineAction}>
                <Button
                  label="Add a new customer"
                  variant="secondary"
                  onPress={() => {
                    setQuickAddOpen(true);
                    setFieldErrors({});
                  }}
                />
              </View>
            </View>
          )}

          <Text style={styles.sectionTitle}>Work</Text>
          <Select
            label="Job type"
            value={jobType}
            options={JOB_TYPE_OPTIONS}
            onChange={(value) => setJobType(value)}
          />
          <TextField
            label="Description"
            placeholder="What needs doing?"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            style={styles.multiline}
          />

          <Text style={styles.sectionTitle}>Schedule</Text>
          <TextField
            label="Scheduled date"
            placeholder="YYYY-MM-DD"
            value={scheduledDate}
            onChangeText={setScheduledDate}
            autoCapitalize="none"
            autoCorrect={false}
            error={fieldErrors.scheduledDate}
          />
          <View style={styles.windowRow}>
            <View style={styles.windowField}>
              <TextField
                label="Window start"
                placeholder="10:00"
                value={windowStart}
                onChangeText={setWindowStart}
                autoCapitalize="none"
                error={fieldErrors.windowStart}
              />
            </View>
            <View style={styles.windowField}>
              <TextField
                label="Window end"
                placeholder="13:00"
                value={windowEnd}
                onChangeText={setWindowEnd}
                autoCapitalize="none"
                error={fieldErrors.windowEnd}
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>Assignment</Text>
          <Select
            label="Technician"
            value={technicianId}
            options={technicianOptions}
            onChange={(value) => setTechnicianId(value)}
          />
          {technicians.length === 0 ? (
            <Text style={styles.hint}>
              No active technicians yet. The job can be created unassigned and assigned later.
            </Text>
          ) : null}

          {submitError ? <Text style={styles.error}>{submitError}</Text> : null}

          <Button
            label={isEdit ? "Save changes" : "Create job"}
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
  sectionTitle: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  inlineAction: { marginBottom: spacing.xl },
  multiline: { minHeight: 88, paddingTop: spacing.md, textAlignVertical: "top" },
  windowRow: { flexDirection: "row", gap: spacing.md },
  windowField: { flex: 1 },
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

import { supabase } from "./supabase";
import type { Job, JobInput, JobStatus, JobWithRelations } from "../types/job";
import type { UserProfile } from "../types/user";

const JOB_COLUMNS = `
  id, customer_id, technician_id, job_type, status, description,
  scheduled_date, window_start, window_end,
  assigned_at, en_route_at, reached_at, started_at, completed_at,
  cancelled_at, cancellation_reason, notes,
  assigned_by, created_by, created_at, updated_at,
  customer:customers ( id, name, phone, address, area, pincode ),
  technician:users!jobs_technician_id_fkey ( id, name, phone )
`;

export interface JobFilters {
  status?: JobStatus | "all";
  technicianId?: string | "all" | "unassigned";
  scheduledDate?: string;
}

export async function listJobs(filters: JobFilters = {}): Promise<JobWithRelations[]> {
  let query = supabase.from("jobs").select(JOB_COLUMNS);

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.technicianId === "unassigned") {
    query = query.is("technician_id", null);
  } else if (filters.technicianId && filters.technicianId !== "all") {
    query = query.eq("technician_id", filters.technicianId);
  }
  if (filters.scheduledDate) {
    query = query.eq("scheduled_date", filters.scheduledDate);
  }

  // Nulls last so undated jobs don't push scheduled work down the list.
  const { data, error } = await query
    .order("scheduled_date", { ascending: true, nullsFirst: false })
    .order("window_start", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as JobWithRelations[];
}

// The technician's own day. RLS already restricts them to their own rows;
// filtering by technician_id as well keeps the query honest if an office
// user ever calls this.
export async function listJobsForTechnicianOnDate(
  technicianId: string,
  date: string,
): Promise<JobWithRelations[]> {
  const { data, error } = await supabase
    .from("jobs")
    .select(JOB_COLUMNS)
    .eq("technician_id", technicianId)
    .eq("scheduled_date", date)
    .order("window_start", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as JobWithRelations[];
}

export async function getJob(id: string): Promise<JobWithRelations | null> {
  const { data, error } = await supabase
    .from("jobs")
    .select(JOB_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as unknown as JobWithRelations) ?? null;
}

export async function listActiveTechnicians(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from("users")
    .select("id, phone, name, role, is_active, must_change_password, photo_url")
    .eq("role", "technician")
    .eq("is_active", true)
    .order("name");

  if (error) throw new Error(error.message);
  return (data ?? []) as UserProfile[];
}

async function logActivity(
  actorId: string,
  action: string,
  jobId: string,
  metadata: Record<string, unknown>,
) {
  // Activity logging must never take a successful write down with it, so a
  // failure here is reported to the console rather than thrown.
  const { error } = await supabase.from("activity_log").insert({
    actor_id: actorId,
    action,
    entity_type: "job",
    entity_id: jobId,
    metadata,
  });
  if (error) {
    console.error(`failed to log ${action} for job ${jobId}`, error.message);
  }
}

export async function createJob(input: JobInput, actor: UserProfile): Promise<Job> {
  const isAssigned = Boolean(input.technician_id);
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("jobs")
    .insert({
      ...input,
      // A job booked without a technician is genuinely unassigned; only a
      // job that has someone on it starts as 'assigned'.
      status: isAssigned ? "assigned" : "unassigned",
      assigned_at: isAssigned ? now : null,
      assigned_by: isAssigned ? actor.id : null,
      created_by: actor.id,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  const job = data as Job;
  await logActivity(actor.id, "job_created", job.id, { job_type: job.job_type });
  if (isAssigned) {
    await logActivity(actor.id, "job_assigned", job.id, { technician_id: input.technician_id });
  }
  return job;
}

export async function updateJob(
  id: string,
  input: JobInput,
  previous: Job,
  actor: UserProfile,
): Promise<Job> {
  const technicianChanged = input.technician_id !== previous.technician_id;
  const nowAssigned = Boolean(input.technician_id);
  const now = new Date().toISOString();

  const patch: Record<string, unknown> = { ...input };

  if (technicianChanged) {
    patch.assigned_at = nowAssigned ? now : null;
    patch.assigned_by = nowAssigned ? actor.id : null;
    // Only move the status for jobs that haven't started yet — reassigning a
    // job that's already en route or completed shouldn't rewind its status.
    if (previous.status === "unassigned" || previous.status === "assigned") {
      patch.status = nowAssigned ? "assigned" : "unassigned";
    }
  }

  const { data, error } = await supabase
    .from("jobs")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  const job = data as Job;
  await logActivity(actor.id, "job_updated", job.id, {});
  if (technicianChanged && nowAssigned) {
    await logActivity(actor.id, "job_assigned", job.id, { technician_id: input.technician_id });
  }
  if (technicianChanged && !nowAssigned) {
    await logActivity(actor.id, "job_unassigned", job.id, {
      previous_technician_id: previous.technician_id,
    });
  }
  return job;
}

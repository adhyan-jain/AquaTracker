export type JobStatus =
  "unassigned" | "assigned" | "en_route" | "reached" | "in_progress" | "completed" | "cancelled";

export type JobType =
  | "repair"
  | "amc_service"
  | "installation"
  | "part_replacement"
  | "inspection"
  | "other";

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  repair: "Repair",
  amc_service: "AMC Service",
  installation: "Installation",
  part_replacement: "Part Replacement",
  inspection: "Inspection",
  other: "Other",
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  unassigned: "Unassigned",
  assigned: "Assigned",
  en_route: "En Route",
  reached: "Reached",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export interface Job {
  id: string;
  customer_id: string;
  technician_id: string | null;
  job_type: JobType;
  status: JobStatus;
  description: string | null;
  scheduled_date: string | null;
  window_start: string | null;
  window_end: string | null;
  assigned_at: string | null;
  en_route_at: string | null;
  reached_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  notes: string | null;
  assigned_by: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// Shape returned by the list/detail queries, which join the customer and
// technician rows the UI needs to render a job without a second lookup.
export interface JobWithRelations extends Job {
  customer: {
    id: string;
    name: string;
    phone: string;
    address: string | null;
    area: string | null;
    pincode: string | null;
  } | null;
  technician: { id: string; name: string; phone: string } | null;
}

export interface JobInput {
  customer_id: string;
  technician_id: string | null;
  job_type: JobType;
  description: string | null;
  scheduled_date: string | null;
  window_start: string | null;
  window_end: string | null;
}

-- Enumerated types shared across the schema.

create type user_role as enum ('admin', 'office', 'technician');

create type job_type as enum (
  'repair',
  'amc_service',
  'installation',
  'part_replacement',
  'inspection',
  'other'
);

create type job_status as enum (
  'unassigned',
  'assigned',
  'en_route',
  'reached',
  'in_progress',
  'completed',
  'cancelled'
);

create type photo_type as enum (
  'work_proof',
  'completion_proof',
  'part',
  'other'
);

create type payment_method as enum ('cash', 'upi', 'card', 'other');

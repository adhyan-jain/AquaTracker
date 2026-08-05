import { supabase } from "./supabase";
import type { Customer, CustomerInput } from "../types/customer";

const CUSTOMER_COLUMNS =
  "id, name, phone, address, area, pincode, latitude, longitude, notes, created_by, created_at, updated_at";

// Postgrest's `or` filter takes a comma-separated list, so a search term
// containing a comma or parenthesis would break out of the filter syntax.
function escapeSearchTerm(term: string): string {
  return term.replace(/[,()\\]/g, " ").trim();
}

export async function listCustomers(search?: string): Promise<Customer[]> {
  let query = supabase.from("customers").select(CUSTOMER_COLUMNS).order("name");

  const term = search ? escapeSearchTerm(search) : "";
  if (term) {
    query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Customer[];
}

export async function getCustomer(id: string): Promise<Customer | null> {
  const { data, error } = await supabase
    .from("customers")
    .select(CUSTOMER_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Customer) ?? null;
}

export async function createCustomer(input: CustomerInput, actorId: string): Promise<Customer> {
  const { data, error } = await supabase
    .from("customers")
    .insert({ ...input, created_by: actorId })
    .select(CUSTOMER_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data as Customer;
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<Customer> {
  const { data, error } = await supabase
    .from("customers")
    .update(input)
    .eq("id", id)
    .select(CUSTOMER_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data as Customer;
}

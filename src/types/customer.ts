export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string | null;
  area: string | null;
  pincode: string | null;
  // Populated in phase 6 (geocoding / map pinning), null until then.
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerInput {
  name: string;
  phone: string;
  address: string | null;
  area: string | null;
  pincode: string | null;
  notes: string | null;
}

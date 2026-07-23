export type UserRole = "admin" | "office" | "technician";

export interface UserProfile {
  id: string;
  phone: string;
  name: string;
  role: UserRole;
  is_active: boolean;
  must_change_password: boolean;
  photo_url: string | null;
}

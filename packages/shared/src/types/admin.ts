/** Public view of an admin account. Never includes the password hash. */
export interface AdminProfile {
  id: string;
  name: string;
  email: string;
}

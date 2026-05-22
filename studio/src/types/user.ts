export type UserRole = "marketer" | "creator";

export type AppUser = {
  userId: string;
  email: string | null;
  role: UserRole;
  createdAt?: unknown;
};
import { UserRole } from "@prisma/client";
import { config } from "../config";

export function isAdminBootstrapEmail(
  email: string,
  adminList: string[] = config.adminEmails
): boolean {
  const normalized = email.trim().toLowerCase();
  return adminList.includes(normalized);
}

export function resolveInitialRole(
  email: string,
  adminList: string[] = config.adminEmails
): UserRole {
  return isAdminBootstrapEmail(email, adminList) ? UserRole.ADMIN : UserRole.STUDENT;
}

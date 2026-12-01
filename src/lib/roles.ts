export type AppRole =
  | "customer"
  | "merchant_owner"
  | "merchant_staff"
  | "driver"
  | "admin"
  | "super_admin";

export const ADMIN_ROLES: AppRole[] = ["admin", "super_admin"];
export const MERCHANT_ROLES: AppRole[] = ["merchant_owner", "merchant_staff", ...ADMIN_ROLES];
export const DRIVER_ROLES: AppRole[] = ["driver", ...ADMIN_ROLES];

/** Where a user lands after login (locale-less path). */
export function roleHome(roles: AppRole[]): string {
  if (roles.some((r) => ADMIN_ROLES.includes(r))) return "/admin";
  if (roles.includes("merchant_owner") || roles.includes("merchant_staff")) return "/merchant";
  if (roles.includes("driver")) return "/driver";
  return "/";
}

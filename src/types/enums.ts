/**
 * PropGrower - Core Domain Enumerations & RBAC Definitions
 */

export enum UserRole {
  /** Platform Founder / Executive Admin with unrestricted system authority */
  SUPER_ADMIN = "SUPER_ADMIN",

  /** Operations & Territory Manager handling SLAs, routing, and compliance */
  ADMIN = "ADMIN",

  /** Inbound lead dispatcher and customer support operations specialist */
  OPERATOR = "OPERATOR",

  /** Licensed Real Estate Power Broker subscribed to territory lead quotas (/leads) */
  BROKER = "BROKER",

  /** Digital marketing & paid-ads agency client (/agency) */
  CLIENT = "CLIENT",

  /** Coordinator managing exclusive ground viewings and 70/30 split (/coordinators) */
  COORDINATOR = "COORDINATOR",

  /** Room / Property Owner listing rooms for commission-based matching (/find-room) */
  PROPERTY_OWNER = "PROPERTY_OWNER",

  /** Legacy alias for Coordinator (/partners) */
  PARTNER = "PARTNER",

  /** Default registered end-user / template licensee / room seeker */
  USER = "USER",
}

export type ServiceVertical =
  | "templates"
  | "agency"
  | "leads"
  | "coordinators"
  | "find-room";

export enum AccountType {
  FREE = "FREE",
  VERIFIED = "VERIFIED",
  PRO = "PRO",
  ENTERPRISE = "ENTERPRISE",
}

export enum AccountStatus {
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  PENDING = "PENDING",
}

export enum EscrowStatus {
  PENDING = "PENDING",
  IN_ESCROW = "IN_ESCROW",
  DISBURSED = "DISBURSED",
  CANCELLED = "CANCELLED",
}

export const USER_ROLE_LABELS: Record<string, string> = {
  [UserRole.SUPER_ADMIN]: "Super Administrator",
  [UserRole.ADMIN]: "Platform Administrator",
  [UserRole.OPERATOR]: "Operations Specialist",
  [UserRole.BROKER]: "Lead Quota Partner",
  [UserRole.CLIENT]: "Agency Ads Client",
  [UserRole.COORDINATOR]: "Coordinator (70/30)",
  [UserRole.PROPERTY_OWNER]: "Property / Room Owner",
  [UserRole.PARTNER]: "Coordinator (70/30)",
  [UserRole.USER]: "Registered User",

  superadmin: "Super Administrator",
  admin: "Platform Administrator",
  operator: "Operations Specialist",
  broker: "Lead Quota Partner",
  client: "Agency Ads Client",
  coordinator: "Coordinator (70/30)",
  partner: "Coordinator (70/30)",
  property_owner: "Property / Room Owner",
  "Territory Coordinator": "Coordinator (70/30)",
  "Coordinator Partner": "Coordinator (70/30)",
  user: "Registered User",
  owner: "Super Administrator",
  "Platform Owner": "Super Administrator",
  "System Administrator": "Platform Administrator",
  "Broker Partner": "Lead Quota Partner",
  "Property Owner": "Property / Room Owner",
  User: "Registered User",
};

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  [AccountType.FREE]: "Free Prospect",
  [AccountType.VERIFIED]: "Verified Member",
  [AccountType.PRO]: "Pro Subscriber",
  [AccountType.ENTERPRISE]: "Enterprise Fleet",

  free: "Free Prospect",
  verified: "Verified Member",
  pro: "Pro Subscriber",
  vip: "VIP Member",
  enterprise: "Enterprise Fleet",
  "Free Prospect": "Free Prospect",
  "Verified Client": "Verified Member",
  "Enterprise Fleet": "Enterprise Fleet",
};

export function isStaffRole(role?: string | null): boolean {
  if (!role || typeof role !== "string") return false;
  const normalized = role.trim().toUpperCase();
  return (
    normalized === UserRole.SUPER_ADMIN ||
    normalized === UserRole.ADMIN ||
    normalized === UserRole.OPERATOR ||
    normalized === "SUPERADMIN" ||
    normalized === "OWNER" ||
    role === "Platform Owner" ||
    role === "System Administrator"
  );
}

export function isElevatedAdminRole(role?: string | null): boolean {
  if (!role || typeof role !== "string") return false;
  const normalized = role.trim().toUpperCase();
  return (
    normalized === UserRole.SUPER_ADMIN ||
    normalized === UserRole.ADMIN ||
    normalized === "SUPERADMIN" ||
    normalized === "OWNER" ||
    role === "Platform Owner" ||
    role === "System Administrator"
  );
}

export function isSuperAdminRole(role?: string | null): boolean {
  if (!role || typeof role !== "string") return false;
  const normalized = role.trim().toUpperCase();
  return (
    normalized === UserRole.SUPER_ADMIN ||
    normalized === "SUPERADMIN" ||
    normalized === "OWNER" ||
    role === "Platform Owner"
  );
}

export function formatUserRole(role?: string | null): string {
  if (!role) return "Registered User";
  return USER_ROLE_LABELS[role] || USER_ROLE_LABELS[role.toUpperCase()] || role;
}

export function formatAccountType(type?: string | null): string {
  if (!type) return "Free Prospect";
  return ACCOUNT_TYPE_LABELS[type] || ACCOUNT_TYPE_LABELS[type.toUpperCase()] || type;
}

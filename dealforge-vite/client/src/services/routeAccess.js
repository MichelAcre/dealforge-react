export const ROUTE_ROLES = Object.freeze({
  profile: Object.freeze(["user", "partner"]),
  userOnly: Object.freeze(["user"]),
  adminOrPartner: Object.freeze(["admin", "partner"]),
  adminOnly: Object.freeze(["admin"]),
  partnerOnly: Object.freeze(["partner"]),
});

export const isRoleAllowed = (role, allowedRoles = []) =>
  typeof role === "string" &&
  Array.isArray(allowedRoles) &&
  allowedRoles.includes(role);

export const getProfilePathForRole = (role) =>
  role === "admin" ? "/admin/profile" : "/profile";

export const getSettingsPathForRole = (role) =>
  role === "admin" || role === "partner" ? "/admin/settings" : "/settings";

export const getDefaultPathForRole = (role) =>
  role === "admin" || role === "partner" ? "/admin" : "/";

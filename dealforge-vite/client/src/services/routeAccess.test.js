import assert from "node:assert/strict";
import test from "node:test";
import {
  ROUTE_ROLES,
  getDefaultPathForRole,
  getProfilePathForRole,
  getSettingsPathForRole,
  isRoleAllowed,
} from "./routeAccess.js";

test("cada rota aceita somente os papéis esperados", () => {
  assert.equal(isRoleAllowed("user", ROUTE_ROLES.profile), true);
  assert.equal(isRoleAllowed("partner", ROUTE_ROLES.profile), true);
  assert.equal(isRoleAllowed("admin", ROUTE_ROLES.profile), false);

  assert.equal(isRoleAllowed("user", ROUTE_ROLES.userOnly), true);
  assert.equal(isRoleAllowed("partner", ROUTE_ROLES.userOnly), false);
  assert.equal(isRoleAllowed("admin", ROUTE_ROLES.userOnly), false);

  assert.equal(isRoleAllowed("admin", ROUTE_ROLES.adminOrPartner), true);
  assert.equal(isRoleAllowed("partner", ROUTE_ROLES.adminOrPartner), true);
  assert.equal(isRoleAllowed("user", ROUTE_ROLES.adminOrPartner), false);

  assert.equal(isRoleAllowed("admin", ROUTE_ROLES.adminOnly), true);
  assert.equal(isRoleAllowed("partner", ROUTE_ROLES.adminOnly), false);
  assert.equal(isRoleAllowed("user", ROUTE_ROLES.adminOnly), false);

  assert.equal(isRoleAllowed("partner", ROUTE_ROLES.partnerOnly), true);
  assert.equal(isRoleAllowed("admin", ROUTE_ROLES.partnerOnly), false);
  assert.equal(isRoleAllowed("user", ROUTE_ROLES.partnerOnly), false);
});

test("papel ausente ou inválido não recebe acesso", () => {
  assert.equal(isRoleAllowed(null, ROUTE_ROLES.userOnly), false);
  assert.equal(isRoleAllowed(undefined, ROUTE_ROLES.adminOnly), false);
  assert.equal(isRoleAllowed(42, ROUTE_ROLES.profile), false);
  assert.equal(isRoleAllowed("user", []), false);
});

test("atalhos de perfil e configurações respeitam o painel do papel", () => {
  assert.equal(getProfilePathForRole("user"), "/profile");
  assert.equal(getProfilePathForRole("partner"), "/profile");
  assert.equal(getProfilePathForRole("admin"), "/admin/profile");

  assert.equal(getSettingsPathForRole("user"), "/settings");
  assert.equal(getSettingsPathForRole("partner"), "/admin/settings");
  assert.equal(getSettingsPathForRole("admin"), "/admin/settings");

  assert.equal(getDefaultPathForRole("user"), "/");
  assert.equal(getDefaultPathForRole("partner"), "/admin");
  assert.equal(getDefaultPathForRole("admin"), "/admin");
});

export const ROLE_LABELS = {
  user: "Usuário",
  partner: "Parceiro",
  admin: "Administrador",
};

export const ROLE_OPTIONS = [
  { value: "user", label: ROLE_LABELS.user },
  { value: "partner", label: ROLE_LABELS.partner },
  { value: "admin", label: ROLE_LABELS.admin },
];

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export const getUserDisplayName = (user) => {
  const name = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || "Conta sem perfil";
};

export const getUserInitials = (user) => {
  const initials = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .map((part) => part.trim().charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return initials || "?";
};

export const formatUserDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
};

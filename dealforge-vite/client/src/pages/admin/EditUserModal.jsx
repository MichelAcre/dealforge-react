import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNotification } from "../../context/NotificationContext";
import { adminUsersService } from "../../services/adminUsers";
import AdminModal from "./AdminModal";
import { ROLE_OPTIONS, getUserDisplayName } from "./adminUserUtils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EditUserModal({ user, onClose, onSaved }) {
  const { user: currentUser, refreshProfile } = useAuth();
  const { showSuccess, showWarning } = useNotification();
  const isSelf = user.id === currentUser?.id;
  const originalEmail = String(user.email || "").trim();

  const [form, setForm] = useState({
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    email: originalEmail,
    role: ROLE_OPTIONS.some((option) => option.value === user.role)
      ? user.role
      : "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const validate = () => {
    const firstName = form.first_name.trim();
    const lastName = form.last_name.trim();
    const email = form.email.trim();

    if (!firstName) {
      return "Informe o nome.";
    }

    if (firstName.length > 120) {
      return "O nome deve ter no máximo 120 caracteres.";
    }

    if (lastName.length > 120) {
      return "O sobrenome deve ter no máximo 120 caracteres.";
    }

    if (
      (originalEmail || email) &&
      (!email || email.length > 254 || !EMAIL_PATTERN.test(email))
    ) {
      return "Informe um e-mail válido.";
    }

    if (!ROLE_OPTIONS.some((option) => option.value === form.role)) {
      return "Selecione um papel válido.";
    }

    return "";
  };

  const refreshOwnProfile = async () => {
    if (!isSelf) return true;

    try {
      await refreshProfile(currentUser.id);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");
    setWarning("");

    let completed = false;

    try {
      const email = form.email.trim();
      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        role: form.role,
      };

      if (email) {
        payload.email = email;
      }

      const result = await adminUsersService.update(user.id, payload);

      const profileRefreshed = await refreshOwnProfile();

      if (!profileRefreshed) {
        showWarning(
          "Os dados foram salvos, mas sua sessão não pôde ser atualizada. Recarregue a página.",
        );
      } else if (result?.email_update === "requested") {
        if (result.email_confirmation_required) {
          showWarning(
            "Perfil atualizado. O novo e-mail foi solicitado e só será efetivado após a confirmação.",
          );
        } else {
          showSuccess("Perfil e e-mail atualizados com sucesso.");
        }
      } else {
        showSuccess("Perfil atualizado com sucesso.");
      }

      completed = true;
    } catch (requestError) {
      if (requestError?.payload?.partial) {
        setWarning(
          `${requestError.message} Os demais dados do perfil já foram salvos; recarregue a lista antes de tentar novamente.`,
        );
        await refreshOwnProfile();
        onSaved();
      } else {
        setError(requestError?.message || "Não foi possível atualizar a conta.");
      }
    } finally {
      setSubmitting(false);
    }

    if (completed) {
      onSaved();
      onClose();
    }
  };

  return (
    <AdminModal
      title="Editar usuário"
      description={getUserDisplayName(user)}
      onClose={onClose}
      busy={submitting}
    >
      <form onSubmit={handleSubmit} noValidate>
        {error && (
          <div
            role="alert"
            style={{
              background: "rgba(255,68,68,0.12)",
              border: "1px solid rgba(255,68,68,0.4)",
              color: "#ff9b9b",
              borderRadius: "10px",
              padding: "0.75rem 0.9rem",
              fontSize: "0.85rem",
              marginBottom: "1rem",
            }}
          >
            <i className="bi bi-exclamation-circle me-2" />
            {error}
          </div>
        )}

        {warning && (
          <div
            role="status"
            style={{
              background: "rgba(255,193,7,0.12)",
              border: "1px solid rgba(255,193,7,0.4)",
              color: "#ffd76a",
              borderRadius: "10px",
              padding: "0.75rem 0.9rem",
              fontSize: "0.85rem",
              marginBottom: "1rem",
            }}
          >
            <i className="bi bi-exclamation-triangle me-2" />
            {warning}
          </div>
        )}

        <div className="row g-3">
          <div className="col-12 col-sm-6">
            <label htmlFor="admin-user-first-name" className="form-label text-white">
              Nome
            </label>
            <input
              id="admin-user-first-name"
              name="first_name"
              type="text"
              className="form-control"
              value={form.first_name}
              onChange={handleChange}
              maxLength={120}
              autoFocus
              disabled={submitting}
              required
            />
          </div>

          <div className="col-12 col-sm-6">
            <label htmlFor="admin-user-last-name" className="form-label text-white">
              Sobrenome
            </label>
            <input
              id="admin-user-last-name"
              name="last_name"
              type="text"
              className="form-control"
              value={form.last_name}
              onChange={handleChange}
              maxLength={120}
              disabled={submitting}
            />
          </div>

          <div className="col-12">
            <label htmlFor="admin-user-email" className="form-label text-white">
              E-mail
            </label>
            <input
              id="admin-user-email"
              name="email"
              type="email"
              className="form-control"
              value={form.email}
              onChange={handleChange}
              maxLength={254}
              disabled={submitting}
              required={Boolean(originalEmail)}
            />
            <small style={{ color: "var(--df-text-muted)" }}>
              {originalEmail
                ? "Se o projeto exigir confirmação, o novo e-mail só passa a valer após a confirmação da conta."
                : "Esta conta não possui e-mail cadastrado. Preencha apenas se quiser definir um."}
            </small>
          </div>

          <div className="col-12">
            <label htmlFor="admin-user-role" className="form-label text-white">
              Papel
            </label>
            <select
              id="admin-user-role"
              name="role"
              className="form-select"
              value={form.role}
              onChange={handleChange}
              disabled={submitting || isSelf}
              required
            >
              {!form.role && (
                <option value="" disabled>
                  Selecione um papel
                </option>
              )}
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {isSelf && (
              <small style={{ color: "var(--df-text-muted)" }}>
                Você não pode rebaixar o próprio papel.
              </small>
            )}
          </div>
        </div>

        <div className="d-flex justify-content-end gap-2 mt-4">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancelar
          </button>

          <button type="submit" className="btn-df-primary" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm" />
                Salvando...
              </>
            ) : (
              <>
                <i className="bi bi-check-lg" />
                Salvar alterações
              </>
            )}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

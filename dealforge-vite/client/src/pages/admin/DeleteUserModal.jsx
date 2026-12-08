import { useState } from "react";
import { adminUsersService } from "../../services/adminUsers";
import AdminModal from "./AdminModal";
import { getUserDisplayName } from "./adminUserUtils";

export default function DeleteUserModal({ user, onClose, onDeleted }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    if (submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const result = await adminUsersService.remove(user.id);
      onDeleted(result);
    } catch (requestError) {
      setError(
        requestError?.message || "Não foi possível excluir a conta.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      title="Excluir conta permanentemente"
      description="Esta ação não pode ser desfeita."
      onClose={onClose}
      busy={submitting}
      maxWidth="520px"
    >
      <div
        style={{
          background: "rgba(255,68,68,0.08)",
          border: "1px solid rgba(255,68,68,0.35)",
          borderRadius: "12px",
          padding: "1rem",
          marginBottom: "1rem",
        }}
      >
        <p className="mb-2" style={{ color: "white", fontWeight: 600 }}>
          {getUserDisplayName(user)}
        </p>
        <p
          className="mb-0"
          style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}
        >
          {user.email || "E-mail indisponível"}
        </p>
      </div>

      <p style={{ color: "var(--df-text-secondary)", fontSize: "0.9rem" }}>
        A conta será removida do Supabase Auth. Dados vinculados ao perfil, como
        mensagens de suporte, podem impedir a exclusão ou permanecer no banco
        conforme as regras de exclusão configuradas.
      </p>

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

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={onClose}
          disabled={submitting}
        >
          Cancelar
        </button>

        <button
          type="button"
          className="btn btn-danger"
          onClick={handleDelete}
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" />
              Excluindo...
            </>
          ) : (
            <>
              <i className="bi bi-trash me-1" />
              Excluir conta
            </>
          )}
        </button>
      </div>
    </AdminModal>
  );
}

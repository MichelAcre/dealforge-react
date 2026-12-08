import { useEffect } from "react";

export default function PromoDeleteDialog({ promo, busy = false, onCancel, onConfirm }) {
  useEffect(() => {
    if (!promo) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [promo, busy, onCancel]);

  if (!promo) return null;

  return (
    <div
      onClick={() => {
        if (!busy) onCancel();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "var(--df-overlay)",
        display: "grid",
        placeItems: "center",
        padding: "1rem",
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="promo-delete-title"
        aria-describedby="promo-delete-description"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "var(--df-bg-card)",
          color: "var(--df-text-primary)",
          border: "1px solid var(--df-border)",
          borderRadius: "16px",
          padding: "1.5rem",
          boxShadow: "var(--df-shadow-soft)",
        }}
      >
        <h3 id="promo-delete-title" className="df-title" style={{ fontSize: "1.2rem" }}>
          Excluir cupom
        </h3>
        <p id="promo-delete-description" style={{ color: "var(--df-text-secondary)" }}>
          Tem certeza de que deseja excluir o cupom{" "}
          <strong style={{ color: "var(--df-orange)" }}>{promo.code}</strong>?
          Os vínculos com lojas e plataformas também serão removidos. Esta ação
          não pode ser desfeita.
        </p>

        <div className="d-flex justify-content-end gap-2 mt-4 flex-wrap">
          <button
            type="button"
            className="btn-df-ghost"
            onClick={onCancel}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn-df-primary"
            onClick={onConfirm}
            disabled={busy}
            style={{ background: "var(--df-danger)" }}
          >
            {busy ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Excluindo...
              </>
            ) : (
              <>
                <i className="bi bi-trash me-1" /> Excluir
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

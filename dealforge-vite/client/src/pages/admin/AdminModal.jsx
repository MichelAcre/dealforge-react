import { useEffect } from "react";

export default function AdminModal({
  title,
  description,
  onClose,
  busy = false,
  maxWidth = "560px",
  children,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [busy, onClose]);

  const handleBackdrop = (event) => {
    if (event.target === event.currentTarget && !busy) {
      onClose();
    }
  };

  return (
    <div
      onMouseDown={handleBackdrop}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.75)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        style={{
          width: "100%",
          maxWidth,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#171717",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "16px",
          padding: "1.5rem",
          boxShadow: "0 20px 80px rgba(0,0,0,0.5)",
        }}
      >
        <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
          <div>
            <h2
              id="admin-modal-title"
              className="df-title mb-1"
              style={{ fontSize: "1.3rem" }}
            >
              {title}
            </h2>
            {description && (
              <p
                className="mb-0"
                style={{
                  color: "var(--df-text-muted)",
                  fontSize: "0.85rem",
                }}
              >
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn"
            aria-label="Fechar"
            style={{
              color: "white",
              fontSize: "1.3rem",
              padding: "0 0.4rem",
              border: "none",
            }}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

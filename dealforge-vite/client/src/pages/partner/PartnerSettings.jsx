export default function PartnerSettings() {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "3rem",
        color: "var(--df-text-muted)",
      }}
    >
      <i
        className="bi bi-gear"
        style={{ fontSize: "3rem", display: "block", marginBottom: "1rem" }}
      />
      <div
        style={{
          fontFamily: "var(--df-font-display)",
          fontWeight: 700,
          fontSize: "1.1rem",
          marginBottom: "0.5rem",
        }}
      >
        Configurações do Parceiro
      </div>
      <div style={{ fontSize: "0.85rem" }}>
        Preferências da conta de parceiro em desenvolvimento.
      </div>
    </div>
  );
}
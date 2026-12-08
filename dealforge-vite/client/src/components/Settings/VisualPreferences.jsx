import { useTheme } from "../../context/ThemeContext";

const themeOptions = [
  {
    value: "dark",
    label: "Escuro",
    icon: "bi-moon-stars-fill",
    description: "Fundo escuro com destaque laranja.",
  },
  {
    value: "light",
    label: "Claro",
    icon: "bi-sun-fill",
    description: "Fundo claro para ambientes iluminados.",
  },
];

const densityOptions = [
  {
    value: "normal",
    label: "Normal",
    icon: "bi-arrows-angle-expand",
    description: "Espaçamento padrão das páginas.",
  },
  {
    value: "compact",
    label: "Compacta",
    icon: "bi-arrows-angle-contract",
    description: "Menos espaçamento para exibir mais conteúdo.",
  },
];

function PreferenceButton({ active, option, onClick }) {
  return (
    <button
      type="button"
      className={active ? "btn-df-primary" : "btn-df-ghost"}
      onClick={onClick}
      aria-pressed={active}
      style={{
        flex: 1,
        minWidth: 150,
        textAlign: "left",
        display: "flex",
        alignItems: "center",
        gap: "0.65rem",
      }}
    >
      <i className={`bi ${option.icon}`} aria-hidden="true" />
      <span>
        <span style={{ display: "block", fontWeight: 700 }}>
          {option.label}
        </span>
        <span style={{ display: "block", fontSize: "0.72rem", opacity: 0.8 }}>
          {option.description}
        </span>
      </span>
    </button>
  );
}

export default function VisualPreferences() {
  const { theme, setTheme, density, setDensity } = useTheme();

  return (
    <section
      className="df-stat-card"
      style={{ padding: "1.5rem" }}
      aria-labelledby="visual-preferences-title"
    >
      <h2
        id="visual-preferences-title"
        style={{
          fontFamily: "var(--df-font-display)",
          fontWeight: 800,
          fontSize: "1.05rem",
          color: "white",
          marginBottom: "0.35rem",
        }}
      >
        Aparência
      </h2>
      <p
        style={{
          color: "var(--df-text-muted)",
          fontSize: "0.82rem",
          marginBottom: "1.25rem",
        }}
      >
        As escolhas são aplicadas imediatamente e salvas neste navegador para a
        conta atual. Elas não são sincronizadas entre dispositivos.
      </p>

      <div className="row g-4">
        <div className="col-lg-6">
          <div
            style={{
              color: "var(--df-text-secondary)",
              fontSize: "0.8rem",
              fontWeight: 700,
              marginBottom: "0.5rem",
            }}
          >
            Tema
          </div>
          <div className="d-flex flex-wrap gap-2">
            {themeOptions.map((option) => (
              <PreferenceButton
                key={option.value}
                option={option}
                active={theme === option.value}
                onClick={() => setTheme(option.value)}
              />
            ))}
          </div>
        </div>

        <div className="col-lg-6">
          <div
            style={{
              color: "var(--df-text-secondary)",
              fontSize: "0.8rem",
              fontWeight: 700,
              marginBottom: "0.5rem",
            }}
          >
            Densidade da interface
          </div>
          <div className="d-flex flex-wrap gap-2">
            {densityOptions.map((option) => (
              <PreferenceButton
                key={option.value}
                option={option}
                active={density === option.value}
                onClick={() => setDensity(option.value)}
              />
            ))}
          </div>
        </div>
      </div>

      <div
        className="mt-3 pt-3"
        style={{
          borderTop: "1px solid var(--df-border)",
          color: "var(--df-text-muted)",
          fontSize: "0.78rem",
        }}
      >
        Preferência atual: tema{" "}
        <strong style={{ color: "var(--df-text-secondary)" }}>
          {theme === "dark" ? "escuro" : "claro"}
        </strong>{" "}
        e densidade{" "}
        <strong style={{ color: "var(--df-text-secondary)" }}>
          {density === "compact" ? "compacta" : "normal"}
        </strong>
        .
      </div>
    </section>
  );
}

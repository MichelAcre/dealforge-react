import { Link } from "react-router-dom";
import VisualPreferences from "../../components/Settings/VisualPreferences";

const RESOURCES = [
  {
    icon: "bi-keyboard",
    title: "Navegação por teclado",
    description:
      "Links, botões e campos usam elementos nativos do navegador. Use Tab e Shift+Tab para percorrer, Enter ou Espaço para ativar e Esc para fechar o menu do perfil.",
  },
  {
    icon: "bi-badge-cc",
    title: "Preferências de leitura",
    description:
      "O tema claro ou escuro e a densidade da interface são aplicados imediatamente e ficam salvos neste navegador para a conta atual.",
  },
  {
    icon: "bi-info-circle",
    title: "Mensagens de estado",
    description:
      "As telas informam carregamento, erro, sucesso e listas vazias em texto, além dos avisos exibidos no canto da tela.",
  },
  {
    icon: "bi-image",
    title: "Imagens com alternativa",
    description:
      "Capas e logos possuem texto alternativo ou um espaço reservado quando a imagem não carrega.",
  },
];

export default function UserAccessibility() {
  return (
    <div>
      <div className="mb-4">
        <h1 className="df-title" style={{ fontSize: "1.6rem", marginBottom: 8 }}>
          Acessibilidade
        </h1>
        <p style={{ color: "var(--df-text-muted)", margin: 0 }}>
          Ajuste a aparência da interface e consulte os recursos de navegação
          disponíveis nesta versão.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <VisualPreferences />
        </div>

        <div className="col-lg-5">
          <section
            className="df-stat-card h-100"
            style={{ padding: "1.5rem" }}
            aria-labelledby="accessibility-help-title"
          >
            <h2
              id="accessibility-help-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "0.5rem",
              }}
            >
              Precisa de ajuda?
            </h2>
            <p
              style={{
                color: "var(--df-text-muted)",
                fontSize: "0.85rem",
                marginBottom: "1rem",
              }}
            >
              Se você encontrar uma barreira de acesso, relate pelo chat de
              suporte disponível na página inicial ou pelo e-mail de contato
              exibido na tela de login.
            </p>
            <Link to="/" className="btn-df-ghost">
              <i className="bi bi-house me-1" /> Voltar à página inicial
            </Link>
          </section>
        </div>

        <div className="col-12">
          <section
            className="df-stat-card"
            style={{ padding: "1.5rem" }}
            aria-labelledby="accessibility-resources-title"
          >
            <h2
              id="accessibility-resources-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "1rem",
              }}
            >
              Recursos disponíveis
            </h2>

            <div className="row g-3">
              {RESOURCES.map((resource) => (
                <div className="col-md-6" key={resource.title}>
                  <div
                    className="d-flex align-items-start gap-3"
                    style={{
                      padding: "1rem",
                      borderRadius: "var(--df-radius-sm)",
                      background: "var(--df-surface)",
                      height: "100%",
                    }}
                  >
                    <i
                      className={`bi ${resource.icon}`}
                      aria-hidden="true"
                      style={{
                        color: "var(--df-orange)",
                        fontSize: "1.2rem",
                        marginTop: 2,
                      }}
                    />
                    <div>
                      <div
                        style={{
                          fontFamily: "var(--df-font-display)",
                          fontWeight: 700,
                          color: "white",
                        }}
                      >
                        {resource.title}
                      </div>
                      <p
                        style={{
                          color: "var(--df-text-muted)",
                          fontSize: "0.82rem",
                          margin: "0.35rem 0 0",
                        }}
                      >
                        {resource.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p
              className="mb-0 mt-3"
              style={{ color: "var(--df-text-muted)", fontSize: "0.75rem" }}
            >
              Esta página descreve os recursos implementados e não representa
              uma declaração de conformidade com a WCAG. Uma auditoria formal
              de acessibilidade ainda precisa ser realizada.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

/* global __APP_VERSION__ */

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import VisualPreferences from "../../components/Settings/VisualPreferences";
import { formatDateTime } from "../../services/formatting";
import {
  getClientEnvironment,
  getServiceHealth,
} from "../../services/serviceHealth";

const MODE_LABELS = {
  development: "Desenvolvimento",
  production: "Produção",
  test: "Teste",
};

const SHORTCUTS = [
  {
    to: "/admin/games",
    icon: "bi-controller",
    label: "Jogos",
    description: "Cadastrar e editar o catálogo.",
  },
  {
    to: "/admin/users",
    icon: "bi-people",
    label: "Usuários",
    description: "Gerenciar contas e papéis.",
  },
  {
    to: "/admin/partners",
    icon: "bi-shop",
    label: "Lojas",
    description: "Gerenciar as lojas cadastradas.",
  },
  {
    to: "/admin/support",
    icon: "bi-tools",
    label: "Suporte",
    description: "Atender as conversas de suporte.",
  },
  {
    to: "/admin/codes",
    icon: "bi-ticket-perforated",
    label: "Códigos promo",
    description: "Consultar os cupons cadastrados.",
  },
  {
    to: "/admin/reports",
    icon: "bi-bar-chart",
    label: "Relatórios",
    description: "Exportar dados reais em CSV.",
  },
];

const HEALTH_LABELS = {
  loading: "Verificando...",
  ok: "Operacional",
  error: "Indisponível",
  unconfigured: "Não configurado",
};

const HEALTH_COLORS = {
  loading: "var(--df-text-muted)",
  ok: "#52d952",
  error: "#ff6b6b",
  unconfigured: "var(--df-text-muted)",
};

export default function AdminSettings() {
  const [health, setHealth] = useState({
    status: "loading",
    message: "Consultando o serviço auxiliar...",
    checkedAt: null,
  });

  const clientEnvironment = getClientEnvironment();
  const appVersion =
    typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "Não informada";

  const checkHealth = useCallback(async () => {
    setHealth({
      status: "loading",
      message: "Consultando o serviço auxiliar...",
      checkedAt: null,
    });

    const result = await getServiceHealth();
    setHealth(result);
  }, []);

  useEffect(() => {
    let active = true;

    getServiceHealth().then((result) => {
      if (active) setHealth(result);
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="mb-4">
        <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
          Configurações do Painel
        </h1>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.85rem",
            margin: 0,
          }}
        >
          Preferências visuais e informações reais do ambiente administrativo.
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
            aria-labelledby="environment-title"
          >
            <h2
              id="environment-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "1rem",
              }}
            >
              Ambiente e serviços
            </h2>

            <dl
              style={{
                display: "grid",
                gridTemplateColumns: "auto 1fr",
                gap: "0.55rem 1rem",
                margin: 0,
                fontSize: "0.82rem",
              }}
            >
              <dt style={{ color: "var(--df-text-muted)" }}>Versão</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {appVersion}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>Modo</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {MODE_LABELS[clientEnvironment.mode] ??
                  clientEnvironment.mode}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>Build</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {clientEnvironment.production
                  ? "Produção"
                  : "Desenvolvimento"}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>Supabase</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {clientEnvironment.supabaseUrlConfigured &&
                clientEnvironment.supabaseAnonKeyConfigured
                  ? "Cliente configurado"
                  : "Configuração ausente"}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>
                Serviço auxiliar
              </dt>
              <dd style={{ margin: 0 }}>
                <span
                  style={{
                    color: HEALTH_COLORS[health.status],
                    fontWeight: 700,
                  }}
                >
                  {HEALTH_LABELS[health.status] ?? "Indefinido"}
                </span>
                <span
                  style={{
                    display: "block",
                    color: "var(--df-text-muted)",
                    fontSize: "0.75rem",
                    marginTop: 2,
                  }}
                >
                  {health.message}
                </span>
                {health.checkedAt && (
                  <span
                    style={{
                      display: "block",
                      color: "var(--df-text-muted)",
                      fontSize: "0.75rem",
                      marginTop: 2,
                    }}
                  >
                    Verificado em {formatDateTime(health.checkedAt)}
                  </span>
                )}
              </dd>
            </dl>

            <button
              type="button"
              className="btn-df-ghost mt-4"
              onClick={checkHealth}
              disabled={health.status === "loading"}
              style={{ width: "100%" }}
            >
              <i className="bi bi-arrow-clockwise me-1" />
              {health.status === "loading"
                ? "Verificando..."
                : "Verificar novamente"}
            </button>

            <p
              style={{
                color: "var(--df-text-muted)",
                fontSize: "0.75rem",
                marginTop: "0.9rem",
                marginBottom: 0,
              }}
            >
              Nenhuma chave, URL privada ou configuração de banco é exibida ou
              alterada nesta página.
            </p>
          </section>
        </div>

        <div className="col-12">
          <section
            className="df-stat-card"
            style={{ padding: "1.5rem" }}
            aria-labelledby="admin-shortcuts-title"
          >
            <h2
              id="admin-shortcuts-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "1rem",
              }}
            >
              Atalhos administrativos
            </h2>

            <div className="row g-3">
              {SHORTCUTS.map((shortcut) => (
                <div className="col-md-6 col-xl-4" key={shortcut.to}>
                  <Link
                    to={shortcut.to}
                    className="btn-df-ghost"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      height: "100%",
                      textAlign: "left",
                      textDecoration: "none",
                    }}
                  >
                    <i
                      className={`bi ${shortcut.icon}`}
                      aria-hidden="true"
                      style={{ fontSize: "1.1rem", marginTop: 2 }}
                    />
                    <span>
                      <span style={{ display: "block", fontWeight: 700 }}>
                        {shortcut.label}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.75rem",
                          opacity: 0.8,
                        }}
                      >
                        {shortcut.description}
                      </span>
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

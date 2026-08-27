import { useState, useEffect } from "react";
import { api } from "../../services/api";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("Todos");

  useEffect(() => {
    api.getUsers().then(setUsers);
  }, []);

  const filtered = users.filter((u) => {
    const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim();
    const matchSearch =
      fullName.toLowerCase().includes(search.toLowerCase()) ||
      String(u.id).toLowerCase().includes(search.toLowerCase());
    const matchRole =
      filterRole === "Todos" || u.role === filterRole.toLowerCase();
    return matchSearch && matchRole;
  });

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
            Usuários
          </h1>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Gerencie todos os usuários da plataforma
          </p>
        </div>
        <button className="btn-df-primary" style={{ fontSize: "0.85rem" }}>
          <i className="bi bi-person-plus" /> Novo Usuário
        </button>
      </div>

      {/* Filters */}
      <div className="d-flex gap-3 flex-wrap mb-3">
        <div className="position-relative" style={{ flex: 1, minWidth: 200 }}>
          <input
            className="df-form-control"
            placeholder="Buscar usuário..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: "2.25rem" }}
          />
          <i
            className="bi bi-search position-absolute"
            style={{
              left: "0.75rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--df-text-muted)",
            }}
          />
        </div>
        <div className="df-filter-pill">
          {["Todos", "Admin", "Partner", "User"].map((r) => (
            <button
              key={r}
              className={`df-pill ${filterRole === r ? "active" : ""}`}
              onClick={() => setFilterRole(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="df-table">
        <table>
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Perfil</th>
              <th className="d-none d-sm-table-cell">Status</th>
              <th className="d-none d-lg-table-cell">Pontos</th>
              <th className="d-none d-lg-table-cell">Cadastro</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "var(--df-wine)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--df-font-display)",
                        fontWeight: 900,
                        fontSize: "0.7rem",
                        color: "white",
                        flexShrink: 0,
                      }}
                    >
                      {`${u.first_name || ""} ${u.last_name || ""}`
                        .trim()
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <span style={{ fontWeight: 600 }}>
                      {`${u.first_name || ""} ${u.last_name || ""}`.trim() ||
                        u.id}
                    </span>
                  </div>
                </td>
                <td>
                  <span className={`df-badge badge-${u.role}`}>{u.role}</span>
                </td>
                <td className="d-none d-sm-table-cell">
                  <span
                    style={{
                      color: "var(--df-text-muted)",
                      fontSize: "0.8rem",
                    }}
                  >
                    Perfil Supabase
                  </span>
                </td>
                <td
                  className="d-none d-lg-table-cell"
                  style={{
                    color: "var(--df-orange)",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                  }}
                >
                  {u.points?.toLocaleString()} pts
                </td>
                <td
                  className="d-none d-lg-table-cell"
                  style={{ color: "var(--df-text-muted)", fontSize: "0.82rem" }}
                >
                  {u.created_at}
                </td>
                <td>
                  <div className="d-flex gap-1">
                    <button
                      className="btn-df-ghost"
                      style={{ padding: "0.3rem 0.5rem" }}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className="btn-df-ghost"
                      style={{ padding: "0.3rem 0.5rem", color: "#ff4444" }}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div
            className="text-center py-4"
            style={{ color: "var(--df-text-muted)" }}
          >
            Nenhum usuário encontrado.
          </div>
        )}
      </div>
    </div>
  );
}

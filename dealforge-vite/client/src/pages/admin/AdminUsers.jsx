import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNotification } from "../../context/NotificationContext";
import { adminUsersService } from "../../services/adminUsers";
import DeleteUserModal from "./DeleteUserModal";
import EditUserModal from "./EditUserModal";
import {
  ROLE_LABELS,
  formatUserDate,
  getUserDisplayName,
  getUserInitials,
} from "./adminUserUtils";

const ROLE_FILTERS = [
  { value: "", label: "Todos" },
  { value: "user", label: "Usuários" },
  { value: "partner", label: "Parceiros" },
  { value: "admin", label: "Administradores" },
];

const PER_PAGE_OPTIONS = [10, 20, 50];
const SEARCH_DEBOUNCE_MS = 400;

function UserAvatar({ user }) {
  const [broken, setBroken] = useState(false);
  const imageUrl = user.profile_image_url;

  const baseStyle = {
    width: 36,
    height: 36,
    borderRadius: "50%",
    flexShrink: 0,
    objectFit: "cover",
  };

  if (imageUrl && !broken) {
    return (
      <img
        src={imageUrl}
        alt=""
        onError={() => setBroken(true)}
        style={baseStyle}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{
        ...baseStyle,
        background: "var(--df-wine)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--df-font-display)",
        fontWeight: 900,
        fontSize: "0.75rem",
        color: "white",
      }}
    >
      {user.has_profile ? (
        getUserInitials(user)
      ) : (
        <i className="bi bi-person-exclamation" />
      )}
    </div>
  );
}

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { showSuccess, showWarning } = useNotification();

  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(PER_PAGE_OPTIONS[0]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [pagination, setPagination] = useState({
    page: 1,
    perPage: PER_PAGE_OPTIONS[0],
    total: null,
    lastPage: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);

  const committedSearch = useRef("");

  useEffect(() => {
    const nextSearch = searchInput.trim();

    const timeout = setTimeout(() => {
      if (nextSearch === committedSearch.current) return;

      committedSearch.current = nextSearch;
      setError("");
      setLoading(true);
      setPage(1);
      setSearch(nextSearch);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let redirectToPage = null;

    adminUsersService
      .list({
        page,
        perPage,
        search,
        role: roleFilter,
        signal: controller.signal,
      })
      .then((data) => {
        if (!active) return;

        const receivedUsers = Array.isArray(data?.users) ? data.users : [];
        const rawTotal = data?.pagination?.total;
        const total = Number.isFinite(rawTotal) ? rawTotal : null;
        const rawLastPage = Number(data?.pagination?.lastPage);
        const computedLastPage =
          total !== null ? Math.ceil(total / perPage) : page;
        const lastPage = Math.max(
          1,
          Number.isFinite(rawLastPage) ? rawLastPage : computedLastPage,
        );

        setUsers(receivedUsers);
        setPagination({ page, perPage, total, lastPage });

        if (page > lastPage) {
          redirectToPage = lastPage;
        }
      })
      .catch((requestError) => {
        if (!active || requestError?.name === "AbortError") return;

        setUsers([]);
        setPagination({ page, perPage, total: 0, lastPage: 1 });
        setError(
          requestError?.message || "Não foi possível carregar os usuários.",
        );
      })
      .finally(() => {
        if (!active) return;

        if (redirectToPage !== null) {
          setLoading(true);
          setPage(redirectToPage);
          return;
        }

        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, perPage, search, roleFilter, refreshKey]);

  const reload = useCallback(() => {
    setError("");
    setLoading(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const handleRoleFilter = (role) => {
    if (role === roleFilter) return;

    setRoleFilter(role);
    setError("");
    setLoading(true);
    setPage(1);
  };

  const handlePerPageChange = (event) => {
    const nextPerPage = Number(event.target.value);

    if (!PER_PAGE_OPTIONS.includes(nextPerPage) || nextPerPage === perPage) {
      return;
    }

    setPerPage(nextPerPage);
    setPage(1);
    setError("");
    setLoading(true);
  };

  const goToPage = (nextPage) => {
    if (nextPage < 1 || nextPage === page) return;

    setPage(nextPage);
    setError("");
    setLoading(true);
  };

  const closeEdit = useCallback(() => setEditingUser(null), []);
  const closeDelete = useCallback(() => setDeletingUser(null), []);

  const handleSaved = useCallback(() => {
    setError("");
    setLoading(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const handleDeleted = (result) => {
    setDeletingUser(null);

    if (result?.warning) {
      showWarning(result.warning);
    } else {
      showSuccess("Conta excluída do Supabase Auth.");
    }

    if (users.length === 1 && page > 1) {
      setError("");
      setLoading(true);
      setPage(page - 1);
      return;
    }

    reload();
  };

  const paginationTotal = pagination.total;
  const paginationLastPage = Math.max(1, pagination.lastPage || 1);
  const firstItem =
    paginationTotal === 0 ? 0 : (pagination.page - 1) * perPage + 1;
  const lastItem =
    paginationTotal === null
      ? users.length
      : Math.min(pagination.page * perPage, paginationTotal);
  const hasFilters = Boolean(searchInput.trim()) || Boolean(roleFilter);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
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
            Contas do Supabase Auth combinadas com os perfis da plataforma.
          </p>
        </div>

        <button
          type="button"
          className="btn-df-ghost"
          onClick={reload}
          disabled={loading}
          style={{ padding: "0.5rem 1rem" }}
        >
          {loading ? (
            <span className="spinner-border spinner-border-sm me-2" />
          ) : (
            <i className="bi bi-arrow-clockwise me-1" />
          )}
          Atualizar
        </button>
      </div>

      <div className="d-flex gap-3 flex-wrap mb-3">
        <div className="position-relative" style={{ flex: 1, minWidth: 220 }}>
          <input
            className="df-form-control"
            placeholder="Buscar por nome, e-mail ou UUID..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            style={{ paddingLeft: "2.25rem" }}
            aria-label="Buscar usuários"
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

        <div className="df-filter-pill" role="group" aria-label="Filtrar por papel">
          {ROLE_FILTERS.map((role) => (
            <button
              key={role.value || "all"}
              type="button"
              className={`df-pill ${roleFilter === role.value ? "active" : ""}`}
              onClick={() => handleRoleFilter(role.value)}
              disabled={loading}
            >
              {role.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3"
          style={{
            background: "rgba(255,68,68,0.12)",
            border: "1px solid rgba(255,68,68,0.4)",
            color: "#ff9b9b",
            borderRadius: "10px",
            padding: "0.75rem 0.9rem",
            fontSize: "0.85rem",
          }}
        >
          <span>
            <i className="bi bi-exclamation-circle me-2" />
            {error}
          </span>
          <button
            type="button"
            className="btn-df-ghost"
            onClick={reload}
            disabled={loading}
            style={{ padding: "0.25rem 0.75rem" }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="df-table">
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Usuário</th>
                <th>Papel</th>
                <th className="d-none d-md-table-cell">Cadastro</th>
                <th style={{ width: 110 }}>Ações</th>
              </tr>
            </thead>
            <tbody style={{ opacity: loading ? 0.55 : 1 }}>
              {loading && users.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-4">
                    <span className="spinner-border spinner-border-sm me-2" />
                    Carregando contas...
                  </td>
                </tr>
              )}

              {!loading && users.length === 0 && !error && (
                <tr>
                  <td
                    colSpan={4}
                    className="text-center py-4"
                    style={{ color: "var(--df-text-muted)" }}
                  >
                    <i className="bi bi-people me-2" />
                    {hasFilters
                      ? "Nenhuma conta encontrada para os filtros atuais."
                      : "Nenhuma conta cadastrada no Supabase Auth."}
                  </td>
                </tr>
              )}

              {users.map((user) => {
                const isSelf = user.id === currentUser?.id;
                const roleLabel = ROLE_LABELS[user.role] || "Sem papel";

                return (
                  <tr key={user.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <UserAvatar user={user} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600 }}>
                            {getUserDisplayName(user)}
                          </div>
                          <div
                            style={{
                              color: "var(--df-text-muted)",
                              fontSize: "0.78rem",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              maxWidth: 260,
                            }}
                            title={user.email || ""}
                          >
                            {user.email || "E-mail indisponível"}
                          </div>
                          {!user.has_profile && (
                            <span
                              style={{
                                color: "#ffd76a",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                              }}
                            >
                              <i className="bi bi-exclamation-triangle me-1" />
                              Perfil ausente — edição e exclusão bloqueadas
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>
                      {user.has_profile ? (
                        <span
                          className={`df-badge badge-${user.role || "user"}`}
                        >
                          {roleLabel}
                        </span>
                      ) : (
                        <span
                          className="df-badge"
                          style={{
                            background: "rgba(255,193,7,0.12)",
                            border: "1px solid rgba(255,193,7,0.4)",
                            color: "#ffd76a",
                          }}
                        >
                          Sem perfil
                        </span>
                      )}
                    </td>

                    <td
                      className="d-none d-md-table-cell"
                      style={{ color: "var(--df-text-muted)", fontSize: "0.82rem" }}
                    >
                      {formatUserDate(user.auth_created_at || user.created_at)}
                    </td>

                    <td>
                      <div className="d-flex gap-1">
                        <button
                          type="button"
                          className="btn-df-ghost"
                          style={{ padding: "0.3rem 0.5rem" }}
                          onClick={() => setEditingUser(user)}
                          disabled={loading || !user.has_profile}
                          title={
                            user.has_profile
                              ? "Editar usuário"
                              : "A conta não possui perfil correspondente."
                          }
                          aria-label={`Editar ${getUserDisplayName(user)}`}
                        >
                          <i className="bi bi-pencil" />
                        </button>

                        <button
                          type="button"
                          className="btn-df-ghost"
                          style={{ padding: "0.3rem 0.5rem", color: "#ff4444" }}
                          onClick={() => setDeletingUser(user)}
                          disabled={loading || !user.has_profile || isSelf}
                          title={
                            isSelf
                              ? "Você não pode excluir a própria conta."
                              : user.has_profile
                                ? "Excluir conta"
                                : "A conta não possui perfil correspondente."
                          }
                          aria-label={`Excluir ${getUserDisplayName(user)}`}
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-3">
        <div style={{ color: "var(--df-text-muted)", fontSize: "0.82rem" }}>
          {paginationTotal === null
            ? `Página ${pagination.page} de ${paginationLastPage}`
            : `Mostrando ${firstItem}–${lastItem} de ${paginationTotal} conta(s)`}
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <label
            htmlFor="admin-users-per-page"
            style={{ color: "var(--df-text-muted)", fontSize: "0.82rem", margin: 0 }}
          >
            Por página
          </label>
          <select
            id="admin-users-per-page"
            className="form-select form-select-sm"
            value={perPage}
            onChange={handlePerPageChange}
            disabled={loading}
            style={{ width: 80 }}
          >
            {PER_PAGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn-df-ghost"
            onClick={() => goToPage(pagination.page - 1)}
            disabled={loading || pagination.page <= 1}
            style={{ padding: "0.3rem 0.8rem" }}
          >
            <i className="bi bi-chevron-left" /> Anterior
          </button>

          <span style={{ color: "var(--df-text-secondary)", fontSize: "0.82rem" }}>
            Página {pagination.page} de {paginationLastPage}
          </span>

          <button
            type="button"
            className="btn-df-ghost"
            onClick={() => goToPage(pagination.page + 1)}
            disabled={loading || pagination.page >= paginationLastPage}
            style={{ padding: "0.3rem 0.8rem" }}
          >
            Próxima <i className="bi bi-chevron-right" />
          </button>
        </div>
      </div>

      <p
        style={{
          color: "var(--df-text-muted)",
          fontSize: "0.78rem",
          marginTop: "0.75rem",
        }}
      >
        <i className="bi bi-info-circle me-1" />
        A listagem usa o Supabase Auth. Perfis sem conta de autenticação não
        aparecem nesta tela.
      </p>

      {editingUser && (
        <EditUserModal
          key={editingUser.id}
          user={editingUser}
          onClose={closeEdit}
          onSaved={handleSaved}
        />
      )}

      {deletingUser && (
        <DeleteUserModal
          key={deletingUser.id}
          user={deletingUser}
          onClose={closeDelete}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}

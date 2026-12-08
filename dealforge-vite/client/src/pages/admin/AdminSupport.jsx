import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import Chat from "../../components/Chat/Chat";
import { createSupportSocket } from "../../services/supportSocket";
import {
  conversationFromMessage,
  mergeConversationRows,
  upsertConversationMessage,
  validConversation,
} from "./supportConversationUtils";
import styles from "./AdminSupport.module.css";

const PAGE_SIZE = 50;

const formatTime = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString("pt-BR");
};

export default function AdminSupport() {
  const { user, role, loading: authLoading } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [error, setError] = useState("");
  const socketRef = useRef(null);
  const appliedSearchRef = useRef("");
  const currentUserId = user?.id;

  const requestConversationPage = useCallback((targetSocket, {
    cursor = null,
    append = false,
    searchTerm = appliedSearchRef.current,
  } = {}) => {
    if (!targetSocket?.connected) {
      setError("Aguardando conexão com o servidor de suporte.");
      setLoadingList(false);
      setLoadingMore(false);
      return;
    }

    if (append) setLoadingMore(true);
    else setLoadingList(true);

    targetSocket.emit("list_conversations", {
      limit: PAGE_SIZE,
      cursor,
      search: searchTerm,
    }, (result) => {
      if (!result?.ok) {
        setError(result?.error || "Não foi possível carregar as conversas.");
        setLoadingList(false);
        setLoadingMore(false);
        return;
      }

      const page = (result.conversations || []).filter(validConversation);
      setConversations((current) => mergeConversationRows(current, page));
      setHasMore(Boolean(result.hasMore));
      setNextCursor(result.nextCursor ?? null);
      setError("");
      setLoadingList(false);
      setLoadingMore(false);
    });
  }, []);

  useEffect(() => {
    if (authLoading || !currentUserId || role !== "admin") return undefined;

    const instance = createSupportSocket();
    socketRef.current = instance;

    const handleConnect = () => {
      setSocket(instance);
      setConnected(true);
      setError("");
      requestConversationPage(instance, { searchTerm: appliedSearchRef.current });
    };
    const handleDisconnect = () => setConnected(false);
    const handleConnectError = (connectionError) => {
      setConnected(false);
      setError(connectionError?.message || "Não foi possível conectar ao servidor de suporte.");
      setLoadingList(false);
    };
    const handleNewMessage = (message) => {
      if (!message?.userId) return;
      setConversations((current) =>
        upsertConversationMessage(current, message, appliedSearchRef.current),
      );
      setSelected((current) => {
        if (!current || current.userId !== message.userId) return current;
        return conversationFromMessage(message, current);
      });
    };
    const handleError = (data) => {
      setError(data?.message || "Erro no atendimento.");
    };

    instance.on("connect", handleConnect);
    instance.on("disconnect", handleDisconnect);
    instance.on("connect_error", handleConnectError);
    instance.on("admin_room_message", handleNewMessage);
    instance.on("message_error", handleError);
    if (instance.connected) handleConnect();

    return () => {
      instance.off("connect", handleConnect);
      instance.off("disconnect", handleDisconnect);
      instance.off("connect_error", handleConnectError);
      instance.off("admin_room_message", handleNewMessage);
      instance.off("message_error", handleError);
      instance.disconnect();
      if (socketRef.current === instance) socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [authLoading, currentUserId, role, requestConversationPage]);

  const filteredConversations = useMemo(() => {
    const query = appliedSearch.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) =>
      `${conversation.author ?? ""} ${conversation.lastMessage ?? ""}`.toLowerCase().includes(query),
    );
  }, [conversations, appliedSearch]);

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    appliedSearchRef.current = query;
    setAppliedSearch(query);
    setConversations([]);
    setNextCursor(null);
    setHasMore(false);
    setSelected(null);
    requestConversationPage(socketRef.current, { searchTerm: query });
  };

  const handleRetry = () => {
    const activeSocket = socketRef.current;
    if (activeSocket && !activeSocket.connected) activeSocket.connect();
    else requestConversationPage(activeSocket, { searchTerm: appliedSearchRef.current });
  };

  const handleLoadMore = () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    requestConversationPage(socketRef.current, {
      cursor: nextCursor,
      append: true,
      searchTerm: appliedSearchRef.current,
    });
  };

  if (authLoading) return <div style={{ minHeight: "200px" }} role="status">Validando acesso...</div>;

  if (role !== "admin") {
    return (
      <div className="df-table">
        <div className="text-center py-4" style={{ color: "var(--df-text-muted)" }}>
          Acesso restrito a administradores.
        </div>
      </div>
    );
  }

  const selectedIsValid = validConversation(selected);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>Suporte</h1>
          <p style={{ color: "var(--df-text-muted)", fontSize: "0.85rem", margin: 0 }}>
            Conversas com usuários. O histórico é carregado por páginas.
          </p>
        </div>
        <span className={connected ? styles.connected : styles.disconnected} role="status">
          <span />{connected ? "Conectado" : "Reconectando..."}
        </span>
      </div>

      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center gap-3" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-outline-light" onClick={handleRetry}>Tentar novamente</button>
        </div>
      )}

      <div className={styles.supportLayout}>
        <section className={`${styles.conversationPanel} ${selectedIsValid ? styles.mobileHidden : ""}`} aria-label="Lista de conversas">
          <form className="d-flex gap-2 mb-3" onSubmit={handleSearch}>
            <input
              className="df-form-control"
              placeholder="Buscar por nome ou última mensagem..."
              value={search}
              maxLength={200}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar conversas"
            />
            <button type="submit" className="btn-df-primary" disabled={!connected}>Buscar</button>
          </form>

          {loadingList && conversations.length === 0 ? (
            <div className="text-center p-4" role="status">Carregando conversas...</div>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center p-4" style={{ color: "var(--df-text-muted)" }}>
              {appliedSearch ? "Nenhuma conversa corresponde à busca." : "Nenhuma conversa encontrada."}
            </div>
          ) : (
            <div className={styles.conversationList}>
              {filteredConversations.map((conversation) => {
                const isSelected = selected?.userId === conversation.userId;
                return (
                  <button
                    type="button"
                    key={conversation.userId}
                    className={`${styles.conversationRow} ${isSelected ? styles.selectedConversation : ""}`}
                    onClick={() => setSelected(conversation)}
                    aria-current={isSelected ? "true" : undefined}
                  >
                    <span className={styles.avatar} aria-hidden="true">
                      {conversation.author?.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "??"}
                    </span>
                    <span className={styles.conversationDetails}>
                      <span className={styles.conversationHeading}>
                        <strong>{conversation.author || "Conta removida"}</strong>
                        <time dateTime={conversation.lastMessageAt}>{formatTime(conversation.lastMessageAt)}</time>
                      </span>
                      <span className={styles.lastMessage}>{conversation.lastMessage}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {hasMore && (
            <button type="button" className="btn-df-ghost w-100 mt-2" onClick={handleLoadMore} disabled={loadingMore || !connected}>
              {loadingMore ? "Carregando..." : "Carregar conversas anteriores"}
            </button>
          )}
        </section>

        <section className={`${styles.chatPanel} ${!selectedIsValid ? styles.mobileHidden : ""}`} aria-label="Conversa selecionada">
          {selectedIsValid ? (
            <>
              <div className={styles.chatHeading}>
                <button type="button" className={`${styles.mobileBack} btn-df-ghost`} onClick={() => setSelected(null)}>
                  <i className="bi bi-arrow-left me-1" />Conversas
                </button>
                <div>
                  <strong>{selected.author || "Conta removida"}</strong>
                  {selected.role && <small>{selected.role}</small>}
                </div>
                <time dateTime={selected.lastMessageAt}>{formatTime(selected.lastMessageAt)}</time>
              </div>
              {socket ? (
                <Chat
                  key={selected.userId}
                  socket={socket}
                  roomId={selected.roomId}
                  currentUserId={user.id}
                  embedded
                />
              ) : (
                <div className="text-center p-4" role="status">Conectando ao suporte...</div>
              )}
            </>
          ) : (
            <div className={styles.emptySelection}>Selecione uma conversa para abrir o histórico.</div>
          )}
        </section>
      </div>
    </div>
  );
}

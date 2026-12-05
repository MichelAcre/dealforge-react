import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import Chat from "../../components/Chat/Chat";
import { createSupportSocket } from "../../services/supportSocket";

export default function AdminSupport() {
  const { user, role, loading: authLoading } = useAuth();
  const [socket, setSocket] = useState(null);
  const [search, setSearch] = useState("");
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading || !user || role !== "admin") return;

    const instance = createSupportSocket();

    const handleConnect = () => {
      setSocket(instance);
      loadConversations();
    };

    const handleDisconnect = () => setSocket(null);

    const loadConversations = () => {
      instance.emit("list_conversations", (result) => {
        if (!result?.ok) {
          setError(result?.error || "Não foi possível carregar as conversas.");
          return;
        }
        setConversations(result.conversations || []);
        setError("");
      });
    };

    const handleNewMessage = (message) => {
      if (!message?.userId) return;

      setConversations((current) => {
        const entry = {
          userId: message.userId,
          roomId: message.roomId,
          author: message.author,
          lastMessage: message.text,
          lastMessageAt: message.receivedAt,
          lastSenderId: message.senderId,
          role: message.role || "user",
        };
        const index = current.findIndex((item) => item.userId === message.userId);
        const next = [...current];

        if (index === -1) {
          next.unshift(entry);
        } else {
          next[index] = { ...next[index], ...entry };
        }

        return next.sort(
          (left, right) =>
            new Date(right.lastMessageAt).getTime() -
            new Date(left.lastMessageAt).getTime(),
        );
      });
    };

    const handleError = (data) => {
      setError(data?.message || "Erro no atendimento.");
    };

    instance.on("connect", handleConnect);
    instance.on("disconnect", handleDisconnect);
    instance.on("admin_room_message", handleNewMessage);
    instance.on("message_error", handleError);

    return () => {
      instance.off("connect", handleConnect);
      instance.off("disconnect", handleDisconnect);
      instance.off("admin_room_message", handleNewMessage);
      instance.off("message_error", handleError);
      instance.disconnect();
    };
  }, [user, role, authLoading]);

  if (authLoading) {
    return <div style={{ minHeight: "200px" }} />;
  }

  if (role !== "admin") {
    return (
      <div className="df-table">
        <div className="text-center py-4" style={{ color: "var(--df-text-muted)" }}>
          Acesso restrito a administradores.
        </div>
      </div>
    );
  }

  const filteredConversations = conversations.filter((conversation) => {
    const query = search.trim().toLowerCase();
    return (
      !query ||
      conversation.author?.toLowerCase().includes(query) ||
      conversation.lastMessage?.toLowerCase().includes(query)
    );
  });

  const handleSelectRoom = (conversation) => {
    setSelected(conversation);
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
            Suporte
          </h1>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Responda as dúvidas e resolva o problema dos usuários.
          </p>
        </div>
      </div>

      {socket && selected && (
        <div className="col-12 mb-4">
          <Chat
            socket={socket}
            roomId={selected.roomId}
            currentUserId={user.id}
          />
        </div>
      )}
      {selected && (
        <div style={{ marginBottom: "1rem", fontSize: "0.95rem" }}>
          Conversa privada com <strong>{selected.author}</strong> (room{" "}
          <code>{selected.roomId}</code>)
        </div>
      )}

      <div className="d-flex gap-3 flex-wrap mb-3">
        <div className="position-relative" style={{ flex: 1, minWidth: 200 }}>
          <input
            className="df-form-control"
            placeholder="Buscar conversa..."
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
      </div>

      {error && (
        <div className="mb-3" style={{ color: "#ffb4a2", fontSize: "0.85rem" }}>
          {error}
        </div>
      )}

      <div className="df-table">
        <table>
          <thead>
            <tr>
              <th>Consumidor</th>
              <th>Última mensagem</th>
              <th>Data</th>
            </tr>
          </thead>
          <tbody>
            {filteredConversations.map((conversation) => (
              <tr
                key={conversation.userId}
                onClick={() => handleSelectRoom(conversation)}
                style={{ cursor: "pointer" }}
              >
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
                      {conversation.author
                        ?.split(" ")
                        .map((name) => name[0])
                        .join("")
                        .slice(0, 2) || "??"}
                    </div>
                    <span style={{ fontWeight: 600 }}>
                      {conversation.author || "Conta removida"}
                    </span>
                  </div>
                </td>
                <td>{conversation.lastMessage}</td>
                <td>
                  {conversation.lastMessageAt
                    ? new Date(conversation.lastMessageAt).toLocaleString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredConversations.length === 0 && (
          <div
            className="text-center py-4"
            style={{ color: "var(--df-text-muted)" }}
          >
            Nenhuma conversa encontrada.
          </div>
        )}
      </div>
    </div>
  );
}

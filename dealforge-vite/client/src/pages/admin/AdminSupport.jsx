import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import Chat from "../../components/Chat/Chat";
import io from "socket.io-client";

export default function AdminUsers() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [selectedAuthor, setSelectedAuthor] = useState("");
  const socketRef = useRef(null);

  useEffect(() => {
    socketRef.current = io("http://192.168.1.171:3001/");

    const handleAdminMessage = (data) => {
      const message = {
        ...data,
        receivedAt: data.receivedAt || new Date().toISOString(),
      };
      setMessages((current) => [...current, message]);
    };

    socketRef.current.on("connect", () => {
      socketRef.current.emit("set_username", "Suporte");
    });

    socketRef.current.on("admin_room_message", handleAdminMessage);
    socketRef.current.on("receive_message", handleAdminMessage);

    return () => {
      if (socketRef.current) {
        socketRef.current.off("connect");
        socketRef.current.off("admin_room_message", handleAdminMessage);
        socketRef.current.off("receive_message", handleAdminMessage);
        socketRef.current.disconnect();
      }
    };
  }, []);

  const filteredMessages = messages.filter((message) => {
    const query = search.toLowerCase();
    return (
      message.author !== "Suporte" &&
      (message.author?.toLowerCase().includes(query) ||
        message.text?.toLowerCase().includes(query))
    );
  });

  const handleSelectRoom = (message) => {
    setSelectedRoomId(message.roomId);
    setSelectedAuthor(message.author || "Anônimo");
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

      {socketRef.current && selectedRoomId && (
        <div className="col-12 mb-4">
          <Chat socket={socketRef.current} roomId={selectedRoomId} />
        </div>
      )}
      {selectedRoomId && (
        <div style={{ marginBottom: "1rem", fontSize: "0.95rem" }}>
          Conversa privada com <strong>{selectedAuthor}</strong> (room{" "}
          <code>{selectedRoomId}</code>)
        </div>
      )}

      <div className="d-flex gap-3 flex-wrap mb-3">
        <div className="position-relative" style={{ flex: 1, minWidth: 200 }}>
          <input
            className="df-form-control"
            placeholder="Buscar mensagem..."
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

      <div className="df-table">
        <table>
          <thead>
            <tr>
              <th>Autor</th>
              <th>Mensagem</th>
              <th>Data</th>
            </tr>
          </thead>
          <tbody>
            {filteredMessages.map((message, index) => (
              <tr
                key={index}
                onClick={() => handleSelectRoom(message)}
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
                      {message.author
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2) || "??"}
                    </div>
                    <span style={{ fontWeight: 600 }}>
                      {message.author || "Anônimo"}
                    </span>
                  </div>
                </td>
                <td>{message.text}</td>
                <td>{new Date(message.receivedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredMessages.length === 0 && (
          <div
            className="text-center py-4"
            style={{ color: "var(--df-text-muted)" }}
          >
            Nenhuma mensagem encontrada.
          </div>
        )}
      </div>
    </div>
  );
}

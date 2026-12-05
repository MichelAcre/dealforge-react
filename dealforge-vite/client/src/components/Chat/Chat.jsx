import { useEffect, useRef, useState } from "react";
import { Input } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import VisibilityIcon from "@mui/icons-material/Visibility";
import style from "./Chat.module.css";
import { useNotification } from "../../context/NotificationContext";

const sortMessages = (messages) =>
  [...messages].sort((left, right) => {
    const leftDate = new Date(left.createdAt || left.receivedAt).getTime();
    const rightDate = new Date(right.createdAt || right.receivedAt).getTime();
    return leftDate - rightDate || Number(left.id) - Number(right.id);
  });

const mergeMessages = (current, incoming) => {
  const byId = new Map();
  for (const message of current) byId.set(String(message.id), message);
  for (const message of incoming) byId.set(String(message.id), message);
  return sortMessages([...byId.values()]);
};

const Chat = ({ socket, roomId, currentUserId }) => {
  const [messageList, setMessageList] = useState([]);
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const messageRef = useRef(null);
  const bottomRef = useRef(null);
  const { showNotification } = useNotification();

  useEffect(() => {
    if (!socket || !roomId) return;

    let active = true;

    const handleReceive = (message) => {
      if (message.roomId && message.roomId !== roomId) return;
      setMessageList((current) => mergeMessages(current, [message]));
    };

    const handleError = (data) => {
      if (active) setError(data?.message || "Não foi possível enviar a mensagem.");
    };

    const handleConnectError = (err) => {
      if (active) setError(err?.message || "Não foi possível conectar ao suporte.");
    };

    const loadHistory = () => {
      socket.emit("join_room", roomId, (result) => {
        if (!active) return;
        if (!result?.ok) {
          setError(result?.error || "Não foi possível abrir a conversa.");
          return;
        }

        socket.emit("get_history", { roomId }, (history) => {
          if (!active) return;
          if (!history?.ok) {
            setError(history?.error || "Não foi possível carregar o histórico.");
            return;
          }

          const messages = (history.messages || []).filter(
            (message) => message.roomId === roomId,
          );
          setMessageList((current) => mergeMessages(current, messages));
        });
      });
    };

    socket.on("receive_message", handleReceive);
    socket.on("message_error", handleError);
    socket.on("connect_error", handleConnectError);
    socket.on("connect", loadHistory);

    if (socket.connected) loadHistory();

    return () => {
      active = false;
      socket.off("receive_message", handleReceive);
      socket.off("message_error", handleError);
      socket.off("connect_error", handleConnectError);
      socket.off("connect", loadHistory);
      socket.emit("leave_room", roomId);
    };
  }, [socket, roomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messageList]);

  const handleSubmit = () => {
    const message = messageRef.current?.value ?? "";

    if (!message.trim() || !socket?.connected || !roomId) return;

    setError("");
    socket.emit("send_message", { roomId, text: message }, (result) => {
      if (!result?.ok) {
        const text = result?.error || "Não foi possível enviar a mensagem.";
        setError(text);
        showNotification({ message: text, type: "error" });
        return;
      }

      if (messageRef.current) {
        messageRef.current.value = "";
        messageRef.current.focus();
      }
      if (result.message) {
        setMessageList((current) => mergeMessages(current, [result.message]));
      }
    });
  };

  const handleAppear = () => {
    setIsOpen((open) => !open);
  };

  return (
    <div>
      <div className={style.fixar_direita}>
        <div
          className={
            isOpen ? style.chat_container_aberto : style.chat_container_fechado
          }
        >
          <div className={style.chat_suporte} onClick={handleAppear} style={{ cursor: "pointer" }}>
            <AccountCircleIcon fontSize="large" sx={{ mx: 2 }} />
            <h2 className={style.zero_margem}>Suporte</h2>
            <div className={style.visibilidade_btn}>
              {isOpen ? (
                <VisibilityOffIcon fontSize="large" sx={{ mx: 2, cursor: "pointer" }} />
              ) : (
                <VisibilityIcon fontSize="large" sx={{ mx: 2, cursor: "pointer" }} />
              )}
            </div>
          </div>

          <div className={style.chat_container}>
            <div className={style.chat_body}>
              {messageList
                .filter((message) => !roomId || message.roomId === roomId)
                .map((message) => (
                  <div
                    className={`${style.message_container} ${
                      (message.senderId || message.sender_id) === currentUserId
                        ? style.message_mine
                        : ""
                    }`}
                    key={message.id}
                  >
                    <div className={style.message_author}>
                      <strong>{message.author || "Conta removida"}</strong>
                    </div>
                    <div className={style.message_text}>{message.text}</div>
                  </div>
                ))}
              {error && (
                <div className={style.message_container} style={{ color: "#ffb4a2" }}>
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className={style.chat_footer}>
              <Input
                inputRef={messageRef}
                placeholder="Mensagem"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                }}
                fullWidth
                inputProps={{
                  className: style.meu_input_texto,
                  maxLength: 2000,
                }}
              />

              <SendIcon
                sx={{ m: 1, cursor: "pointer" }}
                style={{ color: "#FFE4BA" }}
                onClick={handleSubmit}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;

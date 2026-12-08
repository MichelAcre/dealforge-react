import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Input } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import VisibilityIcon from "@mui/icons-material/Visibility";
import style from "./Chat.module.css";
import { useNotification } from "../../context/NotificationContext";
import { cursorForMessage, mergeMessages } from "./messageUtils";

const PAGE_SIZE = 50;

const Chat = ({ socket, roomId, currentUserId, embedded = false }) => {
  const [messageList, setMessageList] = useState([]);
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const messageRef = useRef(null);
  const bodyRef = useRef(null);
  const cursorRef = useRef(null);
  const hasMoreRef = useRef(false);
  const messageListRef = useRef([]);
  const pendingScrollRestoreRef = useRef(null);
  const shouldScrollBottomRef = useRef(false);
  const { showNotification } = useNotification();

  useEffect(() => {
    messageListRef.current = messageList;
    hasMoreRef.current = hasMore;
  }, [messageList, hasMore]);

  useEffect(() => {
    if (!socket || !roomId) return undefined;

    let active = true;
    cursorRef.current = null;

    const loadLatestHistory = () => {
      setLoadingHistory(true);
      setLoadingOlder(false);
      pendingScrollRestoreRef.current = null;
      setError("");
      socket.emit("join_room", roomId, (joinResult) => {
        if (!active) return;
        if (!joinResult?.ok) {
          setError(joinResult?.error || "Não foi possível abrir a conversa.");
          setLoadingHistory(false);
          return;
        }

        socket.emit("get_history", { roomId, limit: PAGE_SIZE }, (history) => {
          if (!active) return;
          if (!history?.ok) {
            setError(history?.error || "Não foi possível carregar o histórico.");
            setLoadingHistory(false);
            return;
          }

          const messages = (history.messages || []).filter(
            (message) => message.roomId === roomId,
          );
          if (messageListRef.current.length === 0) {
            shouldScrollBottomRef.current = true;
          }
          setMessageList((current) => mergeMessages(current, messages));
          if (!cursorRef.current) cursorRef.current = history.nextCursor ?? cursorForMessage(messages[0]);
          setHasMore(Boolean(history.hasMore) || hasMoreRef.current);
          setError("");
          setLoadingHistory(false);
        });
      });
    };

    const handleReceive = (message) => {
      if (!message?.id || (message.roomId && message.roomId !== roomId)) return;
      const container = bodyRef.current;
      shouldScrollBottomRef.current = !container ||
        container.scrollHeight - container.scrollTop - container.clientHeight < 100;
      setMessageList((current) => mergeMessages(current, [message]));
    };

    const handleError = (data) => {
      if (active) setError(data?.message || "Não foi possível enviar a mensagem.");
    };

    const handleConnectError = (connectionError) => {
      if (active) setError(connectionError?.message || "Não foi possível conectar ao suporte.");
    };

    socket.on("receive_message", handleReceive);
    socket.on("message_error", handleError);
    socket.on("connect_error", handleConnectError);
    socket.on("connect", loadLatestHistory);

    if (socket.connected) loadLatestHistory();

    return () => {
      active = false;
      socket.off("receive_message", handleReceive);
      socket.off("message_error", handleError);
      socket.off("connect_error", handleConnectError);
      socket.off("connect", loadLatestHistory);
      socket.emit("leave_room", roomId);
    };
  }, [socket, roomId]);

  useLayoutEffect(() => {
    const container = bodyRef.current;
    if (!container) return;

    const restore = pendingScrollRestoreRef.current;
    if (restore) {
      container.scrollTop = restore.scrollTop + (container.scrollHeight - restore.scrollHeight);
      pendingScrollRestoreRef.current = null;
      return;
    }

    if (shouldScrollBottomRef.current) {
      container.scrollTop = container.scrollHeight;
      shouldScrollBottomRef.current = false;
    }
  }, [messageList]);

  const loadOlderMessages = () => {
    const cursor = cursorRef.current;
    if (!hasMoreRef.current || !cursor || loadingOlder || !socket?.connected) return;

    setLoadingOlder(true);
    setError("");

    socket.emit("get_history", { roomId, limit: PAGE_SIZE, cursor }, (history) => {
      if (!history?.ok) {
        pendingScrollRestoreRef.current = null;
        setError(history?.error || "Não foi possível carregar mensagens anteriores.");
        setLoadingOlder(false);
        return;
      }

      const messages = (history.messages || []).filter((message) => message.roomId === roomId);
      const container = bodyRef.current;
      pendingScrollRestoreRef.current = container
        ? { scrollTop: container.scrollTop, scrollHeight: container.scrollHeight }
        : null;
      setMessageList((current) => mergeMessages(messages, current));
      cursorRef.current = history.nextCursor ?? (messages.length ? cursorForMessage(messages[0]) : cursor);
      setHasMore(Boolean(history.hasMore));
      setLoadingOlder(false);
    });
  };

  const handleSubmit = () => {
    const text = messageRef.current?.value ?? "";
    if (!text.trim() || !roomId) return;
    if (!socket?.connected) {
      setError("Aguardando reconexão para enviar a mensagem.");
      return;
    }

    setError("");
    socket.emit("send_message", { roomId, text }, (result) => {
      if (!result?.ok) {
        const message = result?.error || "Não foi possível enviar a mensagem.";
        setError(message);
        showNotification({ message, type: "error" });
        return;
      }

      if (messageRef.current) {
        messageRef.current.value = "";
        messageRef.current.focus();
      }
      if (result.message) {
        const container = bodyRef.current;
        shouldScrollBottomRef.current = !container ||
          container.scrollHeight - container.scrollTop - container.clientHeight < 100;
        setMessageList((current) => mergeMessages(current, [result.message]));
      }
    });
  };

  const handleAppear = () => setIsOpen((open) => !open);
  const shellClass = embedded
    ? style.chat_embedded_open
    : isOpen
      ? style.chat_container_aberto
      : style.chat_container_fechado;

  return (
    <div className={embedded ? style.chat_embedded : style.fixar_direita}>
      <div className={shellClass}>
        <div
          className={`${style.chat_suporte} ${embedded ? style.chat_suporte_embedded : ""}`}
          onClick={embedded ? undefined : handleAppear}
          style={{ cursor: embedded ? "default" : "pointer" }}
        >
          <AccountCircleIcon fontSize="large" sx={{ mx: 2 }} />
          <h2 className={style.zero_margem}>{embedded ? "Conversa" : "Suporte"}</h2>
          {!embedded && (
            <button
              type="button"
              className={style.visibilidade_btn}
              aria-label={isOpen ? "Minimizar chat" : "Abrir chat"}
              onClick={(event) => {
                event.stopPropagation();
                handleAppear();
              }}
            >
              {isOpen ? <VisibilityOffIcon fontSize="large" /> : <VisibilityIcon fontSize="large" />}
            </button>
          )}
        </div>

        <div className={`${style.chat_container} ${embedded ? style.chat_embedded_content : ""}`}>
          <div className={style.chat_body} ref={bodyRef} aria-live="polite">
            {hasMore && (
              <button
                type="button"
                className={style.loadOlderButton}
                disabled={loadingOlder || !socket?.connected}
                onClick={loadOlderMessages}
              >
                {loadingOlder ? "Carregando mensagens..." : "Carregar mensagens anteriores"}
              </button>
            )}
            {loadingHistory && messageList.length === 0 && <div className={style.historyState}>Carregando histórico...</div>}
            {messageList
              .filter((message) => message.roomId === roomId)
              .map((message) => (
                <div
                  className={`${style.message_container} ${(message.senderId || message.sender_id) === currentUserId ? style.message_mine : ""}`}
                  key={String(message.id)}
                >
                  <div className={style.message_author}><strong>{message.author || "Conta removida"}</strong></div>
                  <div className={style.message_text}>{message.text}</div>
                  <time className={style.message_time} dateTime={message.createdAt || message.receivedAt}>
                    {message.createdAt || message.receivedAt
                      ? new Date(message.createdAt || message.receivedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
                      : ""}
                  </time>
                </div>
              ))}
            {error && <div className={style.historyState} role="status">{error}</div>}
          </div>

          <div className={style.chat_footer}>
            <Input
              inputRef={messageRef}
              placeholder={socket?.connected ? "Mensagem" : "Reconectando..."}
              disabled={!socket?.connected}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmit();
                }
              }}
              fullWidth
              inputProps={{ className: style.meu_input_texto, maxLength: 2000, "aria-label": "Mensagem" }}
            />
            <button
              type="button"
              className={style.sendButton}
              aria-label="Enviar mensagem"
              disabled={!socket?.connected}
              onClick={handleSubmit}
            >
              <SendIcon />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;

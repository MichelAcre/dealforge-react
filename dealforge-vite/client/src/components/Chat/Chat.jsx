import style from "./Chat.module.css";

import { Input } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import { useEffect, useRef, useState } from "react";
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import VisibilityIcon from "@mui/icons-material/Visibility";

const Chat = (props) => {
  const [messageList, setMessageList] = useState([]);
  const joinedRoom = useRef(null);

  const messageRef = useRef();

  useEffect(() => {
    if (!props.socket) return;

    props.socket.on("receive_message", (data) => {
      setMessageList((current) => [...current, data]);
    });

    props.socket.on("connect", () => {
      if (props.roomId) {
        props.socket.emit("join_room", props.roomId);
        joinedRoom.current = props.roomId;
      }
    });

    messageRef.current?.focus();

    return () => {
      props.socket.off("receive_message");
      props.socket.off("connect");
      if (joinedRoom.current) {
        props.socket.emit("leave_room", joinedRoom.current);
      }
    };
  }, [props.socket]);

  useEffect(() => {
    if (!props.socket || !props.roomId) return;
    if (joinedRoom.current && joinedRoom.current !== props.roomId) {
      props.socket.emit("leave_room", joinedRoom.current);
    }
    props.socket.emit("join_room", props.roomId);
    joinedRoom.current = props.roomId;
  }, [props.socket, props.roomId]);

  const handleSubmit = () => {
    const message = messageRef.current.value;

    if (!message.trim()) return;

    if (props.roomId) {
      props.socket.emit("send_message", {
        roomId: props.roomId,
        text: message,
      });
    } else {
      props.socket.emit("message", message);
    }

    messageRef.current.value = "";
    messageRef.current.focus();
  };

  const getEnterKey = (e) => {
    if (e.key === "Enter") handleSubmit();
  };

  const [isOpen, setIsOpen] = useState(false);

  const handleAppear = () => {
    setIsOpen(!isOpen); // Alterna entre true e false
  };

  return (
    <div>
      <div className={style.fixar_direita}>
      <div className={isOpen ? style.chat_container_aberto : style.chat_container_fechado}>
      <div className={style.chat_suporte} onClick={handleAppear} style={{ cursor: "pointer" }} >
      <AccountCircleIcon fontSize= "large" sx={{ mx: 2}} />
      <h2 className={style.zero_margem}>Suporte</h2>
      <div className={style.visibilidade_btn}>
        {isOpen ? <VisibilityOffIcon fontSize="large" sx={{ mx: 2, cursor: "pointer"}} /> : <VisibilityIcon fontSize="large" sx={{ mx: 2, cursor: "pointer"}} />}
      </div>
      </div>

      <div className={style.chat_container}>
        <div className={style.chat_body}>
          {messageList
            .filter((message) => !props.roomId || message.roomId === props.roomId)
            .map((message, index) => (
              <div
                className={`${style.message_container} ${message.authorId === props.socket.id && style.message_mine}`}
                key={index}
              >
                <div className={style.message_author}>
                  <strong>{message.author}</strong>
                </div>
                <div className={style.message_text}>{message.text}</div>
              </div>
            ))}
        </div>

        <div className={style.chat_footer}>
          <Input
            inputRef={messageRef}
            placeholder="Mensagem"
            onKeyDown={(e) => getEnterKey(e)}
            fullWidth
            inputProps={{ 
              className: style.meu_input_texto 
            }}
          />

          <SendIcon
            sx={{ m: 1, cursor: "pointer" }}
            style={{ color: "#FFE4BA" }}
            onClick={() => handleSubmit()}
          />
        </div>
      </div>

    </div>
  </div>
</div>
  );
};

export default Chat;


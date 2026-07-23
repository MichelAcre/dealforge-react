import React, { useState, useEffect } from "react";
import style from "./Notification.module.css";
import { useNotification } from "../../context/NotificationContext";

const Notification = () => {
  const { showError } = useNotification();  
  const { notification, hideNotification } = useNotification();
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!notification) return;

    setIsClosing(false);

    const exitTimer = setTimeout(
      () => {
        setIsClosing(true);
      },
      Math.max(notification.duration - 300, 0),
    );

    return () => {
      clearTimeout(exitTimer);
    };
  }, [notification]);

  const handleAnimationEnd = () => {
    if (isClosing) {
      hideNotification();
      setIsClosing(false);
    }
  };

  if (!notification) return null;

  return (
    <div
      className={`${style.notification} ${
        isClosing ? style.notificationClosing : ""
      }`}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className={`${style.notiBody} ${style[notification.type]}`}>
        <p>{notification.message}</p>
        <div
          className={`${style.progress} ${style[`${notification.type}Progress`]}`}
          style={{
            animationDuration: `${notification.duration}ms`,
          }}
        ></div>
      </div>
    </div>
  );
};

export default Notification;

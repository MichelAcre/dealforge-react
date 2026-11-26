import React, { useState, useEffect } from "react";
import style from "./Notification.module.css";
import { useNotification } from "../../context/NotificationContext";

const Notification = () => {
  const { notification, showError, hideNotification } = useNotification();
  const [isClosing, setIsClosing] = useState(false);
  const currentNotification = notification[0];

  useEffect(() => {
    if (!currentNotification) return;

    setIsClosing(false);

    const exitTimer = setTimeout(
      () => {
        setIsClosing(true);
      },
      Math.max(currentNotification.duration - 50, 0),
    );

    return () => {
      clearTimeout(exitTimer);
    };
  }, [currentNotification]);

  

  const handleAnimationEnd = () => {
    if (isClosing) {
      hideNotification();
      setIsClosing(false);
    }
  };

  if (notification.length === 0) return null;

  return (
    <div
      className={`${style.notification} ${
        isClosing ? style.notificationClosing : ""
      }`}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className={`${style.notiBody} ${style[currentNotification.type]}`}>
        <p>{currentNotification.message}</p>
        <div
          className={`${style.progress} ${style[`${currentNotification.type}Progress`]}`}
          style={{
            animationDuration: `${currentNotification.duration}ms`,
          }}
        ></div>
      </div>
    </div>
  );
};

export default Notification;

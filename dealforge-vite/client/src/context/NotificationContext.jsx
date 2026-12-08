import { getAuthErrorMessage } from "../utils/authErrors";
import { createContext, useState, useContext } from "react";

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState([]);

  const showNotification = ({ message, type = "info", duration = 5000 }) => {
    setNotification((current) => {
      return [
        {
          id: Date.now(),
          message,
          type,
          duration,
        }, ...current,
      ];
    });
  };

  const showError = (error) => {
    const message = getAuthErrorMessage(error);

    showNotification({
      message,
      type: "error",
      duration: 5000,
    });
  };

  const showSuccess = (message, duration = 3000) => {
    showNotification({
      message,
      type: "success",
      duration,
    });
  };

  const showWarning = (message, duration = 5000) => {
    showNotification({
      message,
      type: "warning",
      duration,
    });
  };

  const showInfo = (message, duration = 3000) => {
    showNotification({
      message,
      type: "info",
      duration,
    });
  };

  const hideNotification = () => {
    setNotification([]);
  };

  return (
    <NotificationContext.Provider
      value={{
        notification,
        showNotification,
        showError,
        showSuccess,
        showWarning,
        showInfo,
        hideNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

// O hook e o provider compartilham o mesmo contexto; separá-los não melhora
// o fast refresh desta aplicação.
// eslint-disable-next-line react-refresh/only-export-components
export const useNotification = () => {
  return useContext(NotificationContext);
};

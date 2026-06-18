import React from "react";
import ReactDOM from "react-dom/client";
// import { BrowserRouter } from 'react-router';
import { AuthProvider } from "./context/AuthContext";
import { WishlistProvider } from "./context/WishlistContext";
import { CartProvider } from "./context/CartContext";
import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext"
import App from "./App";
import "./index.css";
import { Provider } from "./components/ui/provider";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* <BrowserRouter> */}
    {/* <BrowserRouter> */}
    <AuthProvider>
      <WishlistProvider>
        <CartProvider>
          <ThemeProvider>
            <NotificationProvider>
              <Provider>
                <App />
              </Provider>
            </NotificationProvider>
          </ThemeProvider>
        </CartProvider>
      </WishlistProvider>
    </AuthProvider>
    {/* </BrowserRouter> */}
  </React.StrictMode>,
);

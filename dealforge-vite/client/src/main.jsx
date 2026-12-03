import React from "react";
import ReactDOM from "react-dom/client";
// import { BrowserRouter } from 'react-router';
import { AuthProvider } from "./context/AuthContext";
import { WishlistProvider } from "./context/WishlistContext";
import { FavoritesProvider } from "./context/FavoritesContext";
import { CartProvider } from "./context/CartContext";
import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext";
import { BadgesProvider } from "./context/BadgesContext";
import App from "./App";
import "./index.css";
import { Provider } from "./components/ui/provider";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* <BrowserRouter> */}
    {/* <BrowserRouter> */}
    <NotificationProvider>
      <AuthProvider>
        <WishlistProvider>
          <FavoritesProvider>
            <CartProvider>
              <ThemeProvider>
                <BadgesProvider>
                  <Provider>
                    <App />
                  </Provider>
                </BadgesProvider>
              </ThemeProvider>
            </CartProvider>
          </FavoritesProvider>
        </WishlistProvider>
      </AuthProvider>
    </NotificationProvider>
    {/* </BrowserRouter> */}
  </React.StrictMode>,
);

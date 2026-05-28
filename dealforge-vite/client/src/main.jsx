import React from "react";
import ReactDOM from "react-dom/client";
// import { BrowserRouter } from 'react-router';
import { AuthProvider } from "./context/AuthContext";
import { WishlistProvider } from "./context/WishlistContext" 
import App from "./App";
import "./index.css";
import { Provider } from "./components/ui/provider";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* <BrowserRouter> */}
    <AuthProvider>
      <WishlistProvider>
        <Provider>
          <App />
        </Provider>
      </WishlistProvider>
    </AuthProvider>
    {/* </BrowserRouter> */}
  </React.StrictMode>,
);

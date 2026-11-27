import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Usuario from "@mui/icons-material/Person";
import Email from "@mui/icons-material/Mail";
import Senha from "@mui/icons-material/Lock";
import Google from "@mui/icons-material/Google";
import Facebook from "@mui/icons-material/Facebook";
import Apple from "@mui/icons-material/Apple";
import { useNotification } from "../context/NotificationContext";

export default function LoginPage({ onClose }) {
  const [mode, setMode] = useState("register");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { login, signUp } = useAuth();
  const { showError, showSuccess, showWarning, showNotification } =
    useNotification();

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);

    const { error } = await login(email, password);

    setLoading(false);

    if (error) {
      showError(error);
      return;
    }

    onClose?.();
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      showWarning("As senhas não coincidem.");
      return;
    }

    setLoading(true);

    const { error } = await signUp(email, password, username);

    setLoading(false);

    if (error) {
      showError(error);
      return;
    }

    showSuccess("Conta criada com sucesso! Verifique seu e-mail.", 4000);

    setMode("login");
  };

  return (
    <div className="df-login-page p-2 p-lg-3" style={{ minHeight: "100vh" }}>
      <div className="img-login d-none d-md-flex"></div>
      <div className="login-input px-lg-5 pt-lg-3 p-2">
        <h2
          style={{
            fontFamily: "Kelvinized, sans-serif",
            fontWeight: 900,
            fontSize: "clamp(2rem, 4vw, 3rem)",
            margin: 0,
            lineHeight: 1,
            textAlign: "center",
          }}
        >
          DEALFORGE
        </h2>
        <p
          className="text-center"
          style={{
            fontFamily: "Host-Grotesk, sans serif",
            fontWeight: 900,
            fontSize: "clamp(1.5rem, 2vw, 2.5rem)",
            marginTop: "1rem",
            marginBottom: "0.5rem",
            lineHeight: 1,
          }}
        >
          {mode === "login" ? "Login de conta" : "Crie Sua Conta"}
        </p>
        <p
          className="text-center"
          style={{
            fontFamily: "Host-Grotesk, sans serif",
            fontWeight: 50,
            fontSize: "clamp(0.75rem, 1.2vw, 1rem)",
            marginTop: "1rem",
            marginBottom: "0.5rem",
            lineHeight: 1,
          }}
        >
          Compare ofertas, economize e vá direto ao que realmente importa:{" "}
          <br />{" "}
          <span style={{ textDecoration: "underline", fontWeight: 200 }}>
            jogar mais pagando menos.
          </span>
        </p>

        <div className="login-socials">
          <div className="btn-socials p-2 pe-lg-3">
            <div className="icon-socials">
              <Google />
            </div>
            <span className="d-none d-lg-block">Google</span>
          </div>
          <div className="btn-socials p-2 pe-lg-3">
            <div className="icon-socials">
              <Facebook />
            </div>
            <span className="d-none d-lg-block">Facebook</span>
          </div>
          <div className="btn-socials p-2 pe-lg-3">
            <div className="icon-socials">
              <Apple />
            </div>
            <span className="d-none d-lg-block">Apple</span>
          </div>
        </div>

        <div
          className="text-center mt-3"
          style={{ fontSize: "0.85rem", color: "var(--df-text-muted)" }}
        >
          {mode === "login" ? (
            <>
              Não possui uma conta?{" "}
              <button
                onClick={() => setMode("register")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--df-orange)",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "var(--df-font-display)",
                }}
              >
                Cadastre-se
              </button>
            </>
          ) : (
            <>
              Já possui uma conta?{" "}
              <button
                onClick={() => setMode("login")}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--df-orange)",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "var(--df-font-display)",
                }}
              >
                Faça Login
              </button>
            </>
          )}
        </div>

        <hr style={{ color: "black", margin: "5px 0", opacity: 0.5 }} />
        <hr style={{ color: "black", margin: "5px 0", opacity: 0.5 }} />
        <hr style={{ color: "black", margin: "5px 0", opacity: 0.5 }} />

        <div>
          <div className="d-flex row mb-3">
            {mode === "register" && (
              <div className={`${mode === "register" ? "col-6" : "col-12"}`}>
                <label
                  className="df-form-label"
                  style={{ fontFamily: "Host-Grotesk, sans serif" }}
                >
                  NOME DE USUÁRIO
                </label>
                <input
                  className="df-form-control"
                  placeholder="Seu nome..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            )}

            <div className={`${mode === "register" ? "col-6" : "col-12"}`}>
              <label
                className="df-form-label"
                style={{ fontFamily: "Host-Grotesk, sans serif" }}
              >
                E-MAIL
              </label>
              <input
                className="df-form-control"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="d-flex row">
            <div className={`${mode === "register" ? "col-6" : "col-12"} mb-3`}>
              <label
                className="df-form-label"
                style={{ fontFamily: "Host-Grotesk, sans serif" }}
              >
                SENHA
              </label>
              <input
                className="df-form-control"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {mode === "register" && (
              <>
                <div className="mb-3 col-6">
                  <label
                    className="df-form-label"
                    style={{ fontFamily: "Host-Grotesk, sans serif" }}
                  >
                    CONFIMAR SENHA
                  </label>
                  <input
                    className="df-form-control"
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="btnlogin d-flex align-items-center flex-md-row flex-column">
          <button
            className="btn-df-primary w-100 justify-content-center d-flex"
            style={{ borderRadius: "var(--df-radius)" }}
            onClick={mode === "login" ? handleLogin : handleRegister}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                {mode === "login" ? "Entrando..." : "Criando conta..."}
              </>
            ) : mode === "login" ? (
              "Entrar"
            ) : (
              "Cadastrar-se"
            )}
          </button>
          <div className="dividerlogin d-none d-lg-block"></div>
          <hr
            className="d-lg-none d-block"
            style={{ color: "black", margin: "5px 0", opacity: 0.5 }}
          />
          <div>
            <p className="contactlogin fw-bolder ">
              Para informações de contato, dúvidas ou feedbacks, envie um e-mail
              para o nosso time em: <span>dealforge@contato.com</span> <br />
              Quer se tornar um parceiro DealForge? Envie um e-mail para:{" "}
              <span>dealforge@empresarial.com</span> para receber sua chave de
              acesso via login empresarial. Venha fazer parte do nosso
              time!{" "}
            </p>
            <h4 className="stafffooter">DealForge staff</h4>
          </div>
        </div>

        {/* Footer branco no fundo do card */}
        <div
          className="text-center bg-white w-100"
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            boxSizing: "border-box",
            padding: "0.5rem 2rem",
            borderBottomLeftRadius: "var(--df-radius-lg)",
            borderBottomRightRadius: "var(--df-radius-lg)",
            zIndex: 2,
          }}
        ></div>
      </div>
    </div>
  );
}

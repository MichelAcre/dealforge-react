import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { supabase } from "../lib/supabaseClient";
const AuthContext = createContext(null);

const PROFILE_FIELDS =
  "id, first_name, last_name, profile_image_url, created_at, updated_at, role, selected_badge_id, description";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const authTimerRef = useRef(null);

  const refreshProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }

    const { data, error: profileError } = await supabase
      .from("profiles")
      .select(PROFILE_FIELDS)
      .eq("id", userId)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    setProfile(data ?? null);
    return data ?? null;
  }, []);

  // 🔐 CARREGA SESSÃO AO INICIAR APP
  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      setLoading(true);
      setError(null);

      try {
        const { data, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        const sessionUser = data.session?.user ?? null;

        if (!mounted) return;

        setUser(sessionUser);

        if (sessionUser) {
          await refreshProfile(sessionUser.id);
        } else {
          setProfile(null);
        }
      } catch (err) {
        if (mounted) {
          setUser(null);
          setProfile(null);
          setError(err);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadSession();

    // 👂 escuta mudanças de login/logout
    // TOKEN_REFRESHED é disparado quando o navegador volta a ficar ativo e o
    // Supabase renova a sessão. Não alternamos o estado global de loading nesse
    // evento: isso remontava toda a árvore de rotas e parecia um recarregamento
    // completo da página. INITIAL_SESSION é ignorado porque loadSession acima
    // já trata a sessão inicial.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;

      if (event === "TOKEN_REFRESHED") {
        setUser(session?.user ?? null);
        return;
      }

      if (authTimerRef.current) {
        clearTimeout(authTimerRef.current);
      }

      authTimerRef.current = setTimeout(async () => {
        if (!mounted) return;

        try {
          const sessionUser = session?.user ?? null;

          setUser(sessionUser);

          if (sessionUser) {
            await refreshProfile(sessionUser.id);
          } else {
            setProfile(null);
          }
        } catch (err) {
          setError(err);
          setProfile(null);
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      }, 0);
    });

    return () => {
      mounted = false;
      if (authTimerRef.current) {
        clearTimeout(authTimerRef.current);
      }
      subscription.unsubscribe();
    };
  }, [refreshProfile]);

  // 🔑 LOGIN
  const signIn = async (email, password) => {
    const { data, error: signInError } = await supabase.auth.signInWithPassword(
      {
        email,
        password,
      },
    );

    return { data, error: signInError };
  };

  // 🆕 SIGNUP + CRIA PROFILE

  const signUp = async (email, password, name) => {
    const names = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const first_name = names[0] ?? "";
    const last_name = names.length > 1 ? names.slice(1).join(" ") : "";

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name,
          last_name,
        },
      },
    });

    if (signUpError) {
      return { error: signUpError };
    }

    const createdUser = data.user || data.session?.user;

    if (!createdUser) {
      return {
        data,
        error: new Error(
          "Usuário criado, mas não retornado corretamente pelo Supabase",
        ),
      };
    }

    // Só consulta o perfil se houver uma sessão ativa.
    // Com confirmação de e-mail ativada, normalmente não haverá sessão ainda.
    if (data.session) {
      try {
        await refreshProfile(createdUser.id);
      } catch (profileError) {
        return { data, error: profileError };
      }
    }

    return { data, error: null };
  };

  // 🚪 LOGOUT
  const logout = async () => {
    const { error: signOutError } = await supabase.auth.signOut();

    setUser(null);
    setProfile(null);

    return { error: signOutError };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,

        role: profile?.role ?? null,

        fullName:
          `${profile?.first_name || ""} ${profile?.last_name || ""}`.trim(),

        loading,
        error,

        signIn,
        signUp,
        logout,

        refreshProfile,

        login: signIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
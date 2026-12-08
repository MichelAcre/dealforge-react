import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { supabase } from "../lib/supabaseClient";
import { useNotification } from "../context/NotificationContext";
const AuthContext = createContext(null);

const PROFILE_FIELDS =
  "id, first_name, last_name, profile_image_url, created_at, updated_at, role, selected_badge_id, description";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showError } = useNotification();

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
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, session) => {
      setTimeout(async () => {
        setLoading(true);
        setError(null);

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

  // 🆕 SIGNUP + CRIA OU ATUALIZA PROFILE COMO USER
  const signUp = async (email, password, name) => {
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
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

    const names = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const first_name = names[0] ?? "";
    const last_name = names.length > 1 ? names.slice(1).join(" ") : "";

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: createdUser.id,
          first_name,
          last_name,
          role: "user",
          profile_image_url: null,
        },
        {
          onConflict: "id",
        },
      );

    console.log("PROFILE ERROR:", profileError);

    if (profileError) {
      return { error: profileError };
    }

    await refreshProfile(createdUser.id);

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
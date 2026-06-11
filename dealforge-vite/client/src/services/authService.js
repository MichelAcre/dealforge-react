import { supabase } from "../lib/supabaseClient";

export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  return { data, error };
}

export async function logout() {
  return await supabase.auth.signOut();
}
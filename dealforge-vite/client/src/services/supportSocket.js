import { io } from "socket.io-client";
import { supabase } from "../lib/supabaseClient";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:3001";

const getAccessToken = async () => {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch (error) {
    console.error("Erro ao obter token da sessão:", error);
    return null;
  }
};

export const supportRoomFor = (userId) => `support:${userId}`;

export const createSupportSocket = () =>
  io(SOCKET_URL, {
    auth: async (callback) => {
      const token = await getAccessToken();
      callback({ token });
    },
  });

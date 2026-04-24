import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const login = (role) => {
    const profiles = {
      admin: { id: 1, name: 'João Silva', email: 'joao@dealforge.com', role: 'admin', points: 4500, avatar: 'JS' },
      user: { id: 2, name: 'Maria Santos', email: 'maria@email.com', role: 'user', points: 820, avatar: 'MS' },
      partner: { id: 3, name: 'Pedro Costa', email: 'pedro@steam.com', role: 'partner', points: 12000, avatar: 'PC', company: 'Steam' },
    };
    setUser(profiles[role]);
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

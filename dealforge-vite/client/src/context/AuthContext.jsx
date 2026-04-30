import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState(null);

  const login = (role, username = 'Usuário', email = 'Convidado') => {
    const initials = username
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const profiles = {
      admin: { id: 1, name: username, email: email, role: 'admin', points: 4500, avatar: initials },
      user: { id: 2, name: username, email: email, role: 'user', points: 820, avatar: initials },
      partner: { id: 3, name: username, email: email, role: 'partner', points: 12000, avatar: initials, company: 'Steam' },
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

import { mockGames, mockPromoCodes, mockUsers, mockPartners, mockStats } from '../data/mockData';

// Simula chamadas C# API assíncronas com delay artificial   
const delay = (ms = 300) => new Promise(r => setTimeout(r, ms));

export const api = {
  // Games
  getGames: async (filters = {}) => {
    await delay();
    let games = [...mockGames];
    if (filters.search) {
      const q = filters.search.toLowerCase();
      games = games.filter(g => g.title.toLowerCase().includes(q) || g.developer.toLowerCase().includes(q));
    }
    if (filters.platform) {
      games = games.filter(g => Object.keys(g.platforms).includes(filters.platform));
    }
    if (filters.onSale) {
      games = games.filter(g => g.isOnSale);
    }
    if (filters.genre) {
      games = games.filter(g => g.genre.some(genre => genre.toLowerCase().includes(filters.genre.toLowerCase())));
    }
    return { data: games, total: games.length };
  },

  getGameById: async (id) => {
    await delay();
    const game = mockGames.find(g => g.id === Number(id));
    if (!game) throw new Error('Game not found');
    return game;
  },

  getFeaturedGames: async () => {
    await delay();
    return mockGames.filter(g => g.isFeatured);
  },

  // Promo Codes
  getPromoCodes: async () => {
    await delay();
    return mockPromoCodes;
  },

  createPromoCode: async (data) => {
    await delay(500);
    return { ...data, id: Date.now(), uses: 0, isActive: true };
  },

  // Users
  getUsers: async () => {
    await delay();
    return mockUsers;
  },

  // Partners
  getPartners: async () => {
    await delay();
    return mockPartners;
  },

  // Stats
  getStats: async () => {
    await delay();
    return mockStats;
  },

  // Auth
  login: async (email, password) => {
    await delay(600);
    if (email && password) {
      return { success: true, token: 'mock-jwt-token', user: mockUsers[0] };
    }
    throw new Error('Credenciais inválidas');
  },

  register: async (data) => {
    await delay(800);
    return { success: true, message: 'Conta criada com sucesso!' };
  },
};

// Mock data simulating C# API responses

export const mockGames = [
  {
    id: 1,
    title: "Minecraft",
    developer: "Mojang",
    genre: ["Sandbox", "Survival", "Aventura"],
    coverImage: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1672970/capsule_616x353.jpg",
    rating: 4.8,
    platforms: {
      steam: { price: 89.99, originalPrice: 89.99, discount: 0, url: "#" },
      xbox: { price: 79.99, originalPrice: 89.99, discount: 11, url: "#" },
      nintendo: { price: 67.99, originalPrice: 89.99, discount: 24, url: "#" },
    },
    bestPrice: { platform: "Nintendo", value: 67.99, discount: 24 },
    description: "Minecraft é um jogo sandbox de sobrevivência e construção, onde jogadores exploram mundos infinitos feitos de blocos, mineram recursos, criam ferramentas e constroem estruturas.",
    sysReqs: { os: "Windows 10/11", cpu: "Intel Core i5-4690", ram: "8 GB", gpu: "NVIDIA GeForce GTX 970", storage: "4 GB" },
    tags: ["Multiplayer", "Criativo", "Família"],
    isFeatured: true, isOnSale: true,
  },
  {
    id: 2,
    title: "Elden Ring",
    developer: "FromSoftware",
    genre: ["RPG", "Ação", "Soulslike"],
    coverImage: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/capsule_616x353.jpg",
    rating: 4.9,
    platforms: {
      steam: { price: 149.99, originalPrice: 249.99, discount: 40, url: "#" },
      playstation: { price: 199.99, originalPrice: 249.99, discount: 20, url: "#" },
      xbox: { price: 174.99, originalPrice: 249.99, discount: 30, url: "#" },
    },
    bestPrice: { platform: "Steam", value: 149.99, discount: 40 },
    description: "Um RPG de ação épico com mundo aberto, criado em colaboração com George R.R. Martin. Explore as Terras Intermédias.",
    sysReqs: { os: "Windows 10/11", cpu: "Intel Core i7-8700K", ram: "12 GB", gpu: "NVIDIA GeForce GTX 1070 8GB", storage: "60 GB" },
    tags: ["Difícil", "Open World", "Cooperativo"],
    isFeatured: true, isOnSale: true,
  },
  {
    id: 3,
    title: "Cyberpunk 2077",
    developer: "CD Projekt RED",
    genre: ["RPG", "Ação", "Sci-Fi"],
    coverImage: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/capsule_616x353.jpg",
    rating: 4.5,
    platforms: {
      steam: { price: 99.99, originalPrice: 199.99, discount: 50, url: "#" },
      gog: { price: 89.99, originalPrice: 199.99, discount: 55, url: "#" },
      playstation: { price: 149.99, originalPrice: 199.99, discount: 25, url: "#" },
    },
    bestPrice: { platform: "GOG", value: 89.99, discount: 55 },
    description: "Jogo de RPG em mundo aberto que se passa em Night City, uma megalópole obcecada por poder, glamour e modificações corporais.",
    sysReqs: { os: "Windows 10 64-bit", cpu: "Intel Core i7-6700K", ram: "12 GB", gpu: "NVIDIA GTX 1060 6GB", storage: "70 GB" },
    tags: ["Story Rich", "Open World", "Sci-Fi"],
    isFeatured: false, isOnSale: true,
  },
  {
    id: 4,
    title: "The Witcher 3",
    developer: "CD Projekt RED",
    genre: ["RPG", "Aventura", "Fantasia"],
    coverImage: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/capsule_616x353.jpg",
    rating: 4.9,
    platforms: {
      steam: { price: 29.99, originalPrice: 99.99, discount: 70, url: "#" },
      gog: { price: 24.99, originalPrice: 99.99, discount: 75, url: "#" },
      nintendo: { price: 49.99, originalPrice: 99.99, discount: 50, url: "#" },
    },
    bestPrice: { platform: "GOG", value: 24.99, discount: 75 },
    description: "Jogo de RPG de mundo aberto com narrativa rica, onde você interpreta Geralt de Rívia em sua busca pela filha adotiva.",
    sysReqs: { os: "Windows 7/8/10 64-bit", cpu: "Intel CPU Core i5-2500K", ram: "6 GB", gpu: "NVIDIA GPU GeForce GTX 660", storage: "35 GB" },
    tags: ["Story Rich", "Open World", "Fantasia"],
    isFeatured: false, isOnSale: true,
  },
  {
    id: 5,
    title: "God of War",
    developer: "Santa Monica Studio",
    genre: ["Ação", "Aventura", "Mitologia"],
    coverImage: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/capsule_616x353.jpg",
    rating: 4.9,
    platforms: {
      steam: { price: 149.99, originalPrice: 199.99, discount: 25, url: "#" },
      playstation: { price: 99.99, originalPrice: 199.99, discount: 50, url: "#" },
    },
    bestPrice: { platform: "PlayStation", value: 99.99, discount: 50 },
    description: "Kratos e seu filho Atreus embarcam em uma jornada épica pelo Nórdico, enfrentando deuses e monstros da mitologia.",
    sysReqs: { os: "Windows 10 64-bit", cpu: "Intel Core i5-6600K", ram: "8 GB", gpu: "NVIDIA GeForce GTX 1060", storage: "70 GB" },
    tags: ["Ação", "Narrativo", "Mitologia"],
    isFeatured: true, isOnSale: true,
  },
  {
    id: 6,
    title: "Hollow Knight",
    developer: "Team Cherry",
    genre: ["Metroidvania", "Ação", "Plataforma"],
    coverImage: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/capsule_616x353.jpg",
    rating: 4.8,
    platforms: {
      steam: { price: 29.99, originalPrice: 29.99, discount: 0, url: "#" },
      nintendo: { price: 25.99, originalPrice: 29.99, discount: 13, url: "#" },
      xbox: { price: 19.99, originalPrice: 29.99, discount: 33, url: "#" },
    },
    bestPrice: { platform: "Xbox", value: 19.99, discount: 33 },
    description: "Uma aventura de ação e exploração belamente criada que acontece em um vasto reino subterrâneo arruinado de insetos.",
    sysReqs: { os: "Windows 7", cpu: "Intel Core 2 Duo E8400", ram: "4 GB", gpu: "GeForce 9800GTX+", storage: "9 GB" },
    tags: ["Indie", "Difícil", "Exploração"],
    isFeatured: false, isOnSale: false,
  },
];

export const mockPromoCodes = [
  { id: 1, code: "FORGE20", discount: "20% OFF", description: "20% desconto em qualquer jogo", platform: "Todas", expiry: "2025-04-30", uses: 1240, maxUses: 5000, isActive: true, partnerId: null },
  { id: 2, code: "STEAM15", discount: "15% OFF", description: "15% off em jogos Steam", platform: "Steam", expiry: "2025-03-31", uses: 890, maxUses: 2000, isActive: true, partnerId: 1 },
  { id: 3, code: "XBOXPASS", discount: "R$30 OFF", description: "R$30 de desconto Xbox", platform: "Xbox", expiry: "2025-05-15", uses: 320, maxUses: 1000, isActive: true, partnerId: 2 },
  { id: 4, code: "NINTENDO10", discount: "10% OFF", description: "10% off Nintendo eShop", platform: "Nintendo", expiry: "2025-03-20", uses: 1999, maxUses: 2000, isActive: false, partnerId: 3 },
  { id: 5, code: "SUMMER50", discount: "50% OFF", description: "Promoção de verão - selecionados", platform: "Steam", expiry: "2025-06-30", uses: 455, maxUses: 3000, isActive: true, partnerId: null },
];

export const mockUsers = [
  { id: 1, name: "João Silva", email: "joao@email.com", role: "admin", createdAt: "2024-01-10", status: "active", points: 4500 },
  { id: 2, name: "Maria Santos", email: "maria@email.com", role: "user", createdAt: "2024-02-14", status: "active", points: 820 },
  { id: 3, name: "Pedro Costa", email: "pedro@email.com", role: "partner", createdAt: "2024-01-28", status: "active", points: 12000 },
  { id: 4, name: "Ana Lima", email: "ana@email.com", role: "user", createdAt: "2024-03-05", status: "inactive", points: 200 },
  { id: 5, name: "Carlos Mendes", email: "carlos@email.com", role: "user", createdAt: "2024-03-12", status: "active", points: 1540 },
  { id: 6, name: "Fernanda Rocha", email: "fern@email.com", role: "partner", createdAt: "2024-02-01", status: "active", points: 8700 },
];

export const mockPartners = [
  { id: 1, name: "Steam", category: "PC Digital", logo: "S", color: "#1b2838", logoColor: "#66c0f4", discount: "Até 75% OFF", activeDeals: 234, commissionRate: 8, status: "active", joinedAt: "2024-01-05" },
  { id: 2, name: "Xbox", category: "Console", logo: "X", color: "#107c10", logoColor: "#52b043", discount: "Até 60% OFF", activeDeals: 156, commissionRate: 6, status: "active", joinedAt: "2024-01-12" },
  { id: 3, name: "Nintendo", category: "Console / Portátil", logo: "N", color: "#e4000f", logoColor: "white", discount: "Até 50% OFF", activeDeals: 89, commissionRate: 7, status: "active", joinedAt: "2024-02-03" },
  { id: 4, name: "PlayStation", category: "Console", logo: "P", color: "#003087", logoColor: "#00439c", discount: "Até 70% OFF", activeDeals: 198, commissionRate: 7.5, status: "active", joinedAt: "2024-01-20" },
  { id: 5, name: "GOG", category: "PC DRM-Free", logo: "G", color: "#5d1fc4", logoColor: "#c36ffa", discount: "Até 85% OFF", activeDeals: 112, commissionRate: 9, status: "active", joinedAt: "2024-02-15" },
  { id: 6, name: "Epic Games", category: "PC Digital", logo: "E", color: "#2d2d2d", logoColor: "white", discount: "Jogos gratuitos semanais", activeDeals: 67, commissionRate: 5, status: "active", joinedAt: "2024-03-01" },
];

export const mockStats = {
  totalGames: 1248,
  activePromotions: 87,
  totalUsers: 45892,
  totalPartners: 6,
  monthlyRevenue: 142500,
  topPlatform: "Steam",
  avgDiscount: 38,
  codesGenerated: 324,
};

export const mockWishlist = [1, 5];

export const platformIcons = {
  steam: { icon: "bi-pc-display", color: "#1b2838", label: "Steam" },
  xbox: { icon: "bi-xbox", color: "#107c10", label: "Xbox" },
  playstation: { icon: "bi-playstation", color: "#003791", label: "PlayStation" },
  nintendo: { icon: "bi-nintendo-switch", color: "#e4000f", label: "Nintendo" },
  gog: { icon: "bi-joystick", color: "#5d1fc4", label: "GOG" },
  epic: { icon: "bi-grid-3x2-gap", color: "#2d2d2d", label: "Epic Games" },
};

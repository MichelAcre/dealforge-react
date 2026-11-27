// ====================================
// SERVIDOR DE CHAT EM TEMPO REAL
// ====================================
// Este servidor gerencia as conexões de usuários e distribui mensagens
// Tecnologias:
// - Express: Framework web para HTTP
// - Socket.io: Comunicação bidirecional em tempo real via WebSocket

const app = require("express")(); // Importa a biblioteca Express
const server = require("http").createServer(app); // Importa módulo HTTP nativo do Node.js (necessário para o Socket.io)
const io = require("socket.io")(server, {
  // Importa Socket.io e configura para o servidor HTTP
  // CORS (Cross-Origin Resource Sharing): permite que clientes de outros domínios/IPs se conectem
  // Altere o IP para o IP da máquina onde o servidor está rodando
  cors: { origin: "*" },
  // Exemplo: "http://localhost:5173" para desenvolvimento local
  // Exemplo: "http://seu.ip.aqui:5173" para rede
});

const PORT = 3001; // Porta na qual o servidor irá escutar conexões

// =============================================
// EVENT LISTENER: Quando um cliente se conecta
// =============================================
io.on("connection", (socket) => {
    socket.data.username = "Anônimo";
  // "socket" representa a conexão de um único cliente
  // Cada cliente que se conecta recebe um novo objeto "socket"
  // socket.id: ID único do c liente (gerado automaticamente)
  // socket.data: Objeto para armazenar dados do cliente (username, etc)

  // ==================================
  // EVENTO: Usuário define seu nome
  // ==================================
  socket.on("set_username", (username) => {
    // Armazena o nome de usuário no objeto socket para uso posterior
    socket.data.username = username || "Anônimo";
    // Registra no console que um usuário conectou
    userName(username, socket.id, socket.data.email || "Convidado");
  });

    socket.on("set_email", (email) => {
    // Armazena o email de usuário no objeto socket para uso posterior
    socket.data.email = email || "Convidado";
    // Registra no console que um usuário conectou
    userName(socket.data.username || "Anônimo", socket.id, email);
  });

  // ==================================
  // EVENTO: Usuário desconecta
  // ==================================
  socket.on("disconnect", (reason) => {
    // Registra informação sobre desconexão
    console.log(
      `Usuário ${socket.data.username} desconetado! Sua id era ${socket.id}`,
    );
    // Motivo da desconexão. Motivos comuns: "client namespace disconnect", "client left", etc
    console.log(`Motivo: ${reason}`);
  });

  // ==================================
  // EVENTO: Usuário entra em uma room privada
  // ==================================

  socket.on("join_room", (roomId) => {
    if (!roomId) return;
    socket.join(roomId);
    socket.data.roomId = roomId;
  });

  socket.on("leave_room", (roomId) => {
    if (!roomId) return;
    socket.leave(roomId);
    if (socket.data.roomId === roomId) {
      socket.data.roomId = null;
    }
  });

  // ==================================
  // EVENTO: Servidor recebe mensagem privada
  // ==================================

  socket.on("send_message", ({ roomId, text }) => {
    if (!roomId || !text) return;

    const message = {
      roomId,
      text,
      authorId: socket.id,
      author: socket.data.username,
      receivedAt: new Date().toISOString(),
    };

    io.to(roomId).emit("receive_message", message);
    io.emit("admin_room_message", message);
    console.log(`Mensagem privada enviada para room ${roomId} por ${socket.data.username}`);
  });

  socket.on("message", (text) => {
    io.emit("receive_message", {
      text,
      authorId: socket.id,
      author: socket.data.username,
      receivedAt: new Date().toISOString(),
    });
    console.log(`Usuário ${socket.data.username} enviou uma mensagem pública!`);
  });
});

// Registra no console quando um novo usuário se conecta
const userName = (username, id, email) => {
  console.log(`Usuário ${username} (${email}) conectado com o seguinte id: ${id}`);
};

// ==================================
// INICIAR O SERVIDOR
// ==================================
server.listen(PORT, () => {
  console.log(`Servidor está rodando na porta ${PORT}...`);
  console.log(`Cliente deve conectar em http://seu-ip:${PORT}`);
});
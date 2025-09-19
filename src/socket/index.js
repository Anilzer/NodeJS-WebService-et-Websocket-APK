const jwt = require("jsonwebtoken");
const fs = require("fs");
const publicKey = fs.readFileSync("./src/auth/jwtRS256.key.pub");

let io;
const messages = {}; // stocke les messages par monument

function init(server) {
  const { Server } = require("socket.io");
  io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  // Middleware JWT
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Token manquant"));

    jwt.verify(token, publicKey, { algorithms: ["RS256"] }, (err, decoded) => {
      if (err) return next(new Error("Token invalide"));
      socket.user = decoded;
      next();
    });
  });

  io.on("connection", (socket) => {
    console.log(
      `Utilisateur connecté : ${socket.user.userName} (${socket.id})`
    );

    // S'abonner aux notifications d'un monument
    socket.on("subscribeToMonument", (monumentId) => {
      socket.join(`monument_${monumentId}`);
      console.log(`${socket.user.userName} s'abonne au monument ${monumentId}`);

      // Envoyer l'historique des messages
      if (!messages[monumentId]) messages[monumentId] = [];
      socket.emit("chatHistory", messages[monumentId]);
    });

    // Envoyer un message dans la salle du monument
    socket.on("sendMessage", ({ monumentId, message }) => {
      const msg = {
        user: socket.user.userName,
        message,
        date: new Date(),
      };
      if (!messages[monumentId]) messages[monumentId] = [];
      messages[monumentId].push(msg);

      // Diffuser à tous les abonnés du monument
      io.to(`monument_${monumentId}`).emit("newMessage", msg);
    });

    // Notifications génériques
    socket.on("sendNotification", ({ event, data, monumentId }) => {
      if (monumentId) {
        io.to(`monument_${monumentId}`).emit("notification", { event, data });
      } else {
        io.emit("notification", { event, data });
      }
    });

    socket.on("disconnect", () => {
      console.log(
        `Utilisateur déconnecté : ${socket.user.userName} (${socket.id})`
      );
    });
  });
}

// Fonction générique pour envoyer une notification côté serveur
function sendNotification(event, data, monumentId = null) {
  if (!io) return;
  if (monumentId) {
    io.to(`monument_${monumentId}`).emit("notification", { event, data });
  } else {
    io.emit("notification", { event, data });
  }
}

// Notification spécifique pour un nouveau monument
function notifyNewMonument(monument) {
  sendNotification("newMonument", monument);
}

module.exports = { init, sendNotification, notifyNewMonument };

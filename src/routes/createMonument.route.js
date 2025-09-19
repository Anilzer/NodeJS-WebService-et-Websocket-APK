const { MonumentModel } = require("../db/sequelize");
const { handleError } = require("../../helper");
const { notifyNewMonument } = require("../socket"); // <-- importer la fonction WS

module.exports = (app) => {
  app.post("/api/monuments", async (req, res) => {
    const { monument } = req.body;

    try {
      const createdMonument = await MonumentModel.create(monument);

      // Lancer la notification WebSocket automatiquement
      notifyNewMonument(createdMonument);

      const message = `Le monument ${createdMonument.title} a bien été créé.`;
      res.status(201).json({ message, data: createdMonument });
    } catch (error) {
      const message =
        "Le monument n'a pas pu être créé. Réessayez dans quelques instants.";
      return handleError(res, error, message);
    }
  });
};

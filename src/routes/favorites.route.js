const { handleError } = require("../../helper");
const { FavoriteModel, MonumentModel } = require("../db/sequelize");
const auth = require("../auth/auth");
const { UserModel } = require("../db/sequelize");

module.exports = (app) => {
  // Ajouter un monument aux favoris
  app.post("/api/favorites/:monumentId", auth, async (req, res) => {
    const userId = req.user.id;
    const monumentId = parseInt(req.params.monumentId);

    if (isNaN(monumentId)) {
      return res
        .status(400)
        .json({ message: "ID du monument invalide", data: null });
    }

    try {
      // Vérifier si le monument existe
      const monument = await MonumentModel.findByPk(monumentId);
      if (!monument) {
        return res
          .status(404)
          .json({ message: "Monument introuvable", data: null });
      }

      // Vérifier si le favori existe déjà
      const exists = await FavoriteModel.findOne({
        where: { userId, monumentId },
      });
      if (exists) {
        return res.status(400).json({ message: "Déjà en favoris", data: null });
      }

      const fav = await FavoriteModel.create({ userId, monumentId });
      return res.status(201).json({ message: "Favori ajouté", data: fav });
    } catch (error) {
    
        console.error(error);
      const message =
        "Le favori n'a pas pu être ajouté. Réessayez dans quelques instants.";
      return handleError(res, error, message);
    }
  });

  // Supprimer un favori
  app.delete("/api/favorites/:monumentId", auth, async (req, res) => {
    const userId = req.user.id;
    const monumentId = parseInt(req.params.monumentId);

    if (isNaN(monumentId)) {
      return res
        .status(400)
        .json({ message: "ID du monument invalide", data: null });
    }

    try {
      const fav = await FavoriteModel.findOne({
        where: { userId, monumentId },
      });

      if (!fav) {
        return res
          .status(404)
          .json({
            message: `Le favori pour le monument ID ${monumentId} n'existe pas.`,
            data: null,
          });
      }

      await FavoriteModel.destroy({ where: { userId, monumentId } });
      return res.json({
        message: `Le favori pour le monument ID ${monumentId} a été supprimé.`,
        data: fav,
      });
    } catch (error) {
      const message =
        "Le favori n'a pas pu être supprimé. Réessayez dans quelques instants.";
      return handleError(res, error, message);
    }
  });

  // Liste des favoris
 app.get("/api/favorites", auth, async (req, res) => {
  const userId = req.user.id;

  try {
    // On récupère directement les monuments de l'utilisateur via les associations
    const userWithFavorites = await UserModel.findByPk(userId, {
      include: [
        {
          model: MonumentModel,
          through: { attributes: [] },
        },
      ],
    });

    if (!userWithFavorites) {
      return res.status(404).json({ message: "Utilisateur introuvable", data: null });
    }

    return res.json({
      message: "Liste des favoris récupérée",
      data: userWithFavorites.Monuments, // la liste des monuments favoris
    });
  } catch (error) {
    console.error(error);
    const message =
      "Impossible de récupérer les favoris. Réessayez dans quelques instants.";
    return handleError(res, error, message);
  }
});
};

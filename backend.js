require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// 🔹 Middleware
app.use(cors());
app.use(express.json());

// 🔹 Connexion à MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connectée"))
  .catch((err) => {
    console.error("❌ Erreur MongoDB :", err.message);
  });

// 🔹 Modèle Mongoose
const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  age: { type: Number, required: true },
}, {
  timestamps: true // Ajoute createdAt et updatedAt automatiquement
});

const User = mongoose.model("User", userSchema);

// 🔹 Route POST pour créer un nouvel utilisateur
app.post("/api/formulaire", async (req, res) => {
  try {
    const { username, email, password, age } = req.body;
    if (!username || !email || !password || age === undefined || age === null) {
      return res.status(400).json({ message: "Tous les champs sont obligatoires." });
    }
    
    if (isNaN(age)) {
      return res.status(400).json({ message: "L'âge doit être un nombre." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "Cet email est déjà utilisé." });
    }

    const newUser = new User({ username, email, password, age });
    await newUser.save();
    res.status(201).json({ message: "Utilisateur enregistré avec succès !", user: newUser });
  } catch (err) {
    console.error("❌ Erreur serveur lors de la création :", err);
    res.status(500).json({ message: "Erreur serveur lors de la création de l'utilisateur. Réessayez plus tard." });
  }
});

// 🔹 Route GET pour récupérer tous les utilisateurs
app.get("/api/users", async (req, res) => {
  try {
    const users = await User.find({});
    // Ne pas inclure le mot de passe dans la réponse pour des raisons de sécurité
    const usersWithoutPassword = users.map(user => {
      const { password, ...rest } = user.toObject();
      return rest;
    });
    res.status(200).json(usersWithoutPassword);
  } catch (err) {
    console.error("❌ Erreur lors de la récupération des utilisateurs :", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des utilisateurs." });
  }
});

// 🔹 Route PUT pour modifier un utilisateur par ID
app.put("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, password, age } = req.body;
    const updateData = {};
    if (username !== undefined) updateData.username = username;
    if (email !== undefined) updateData.email = email;
    if (password !== undefined) updateData.password = password;
    if (age !== undefined) {
      if (isNaN(age)) {
        return res.status(400).json({ message: "L'âge doit être un nombre." });
      }
      updateData.age = age;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: "Aucune donnée à mettre à jour fournie." });
    }
    
    if (updateData.email) {
      const existingUser = await User.findOne({ email: updateData.email });
      if (existingUser && existingUser._id.toString() !== id) {
        return res.status(409).json({ message: "Cet email est déjà utilisé par un autre utilisateur." });
      }
    }
    
    const updatedUser = await User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
    if (!updatedUser) {
      return res.status(404).json({ message: "Utilisateur non trouvé." });
    }
    const { password: updatedPassword, ...userWithoutPassword } = updatedUser.toObject();
    res.status(200).json({ message: "Utilisateur mis à jour avec succès !", user: userWithoutPassword });
  } catch (err) {
    console.error("❌ Erreur serveur lors de la modification :", err);
    if (err.name === 'CastError') {
      return res.status(400).json({ message: "ID utilisateur invalide." });
    }
    res.status(500).json({ message: "Erreur serveur lors de la modification de l'utilisateur. Réessayez plus tard." });
  }
});

// 🔹 Route DELETE pour supprimer un utilisateur par ID
app.delete("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const deletedUser = await User.findByIdAndDelete(id);
    if (!deletedUser) {
      return res.status(404).json({ message: "Utilisateur non trouvé." });
    }
    res.status(200).json({ message: "Utilisateur supprimé avec succès !", user: deletedUser });
  } catch (err) {
    console.error("❌ Erreur serveur lors de la suppression :", err);
    if (err.name === 'CastError') {
      return res.status(400).json({ message: "ID utilisateur invalide." });
    }
    res.status(500).json({ message: "Erreur serveur lors de la suppression de l'utilisateur. Réessayez plus tard." });
  }
});

// 🔹 Lancement serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Serveur démarré sur le port ${PORT}`));
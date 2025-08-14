import React, { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import '../App.css'; 

// URL du backend
const API_BASE_URL = 'http://localhost:5000/api';

// Validation avec Yup
const schema = Yup.object({
  username: Yup.string()
    .required("Le nom d'utilisateur est obligatoire")
    .min(2, "Minimum 2 caractères"),
  email: Yup.string()
    .required("L'email est obligatoire")
    .email("Email invalide"),
  password: Yup.string()
    .required("Le mot de passe est obligatoire")
    .min(6, "Minimum 6 caractères"),
  age: Yup.number()
    .typeError("L'âge doit être un nombre")
    .required("L'âge est obligatoire")
    .min(0, "L'âge ne peut pas être négatif"),
});

// Modal générique et améliorée
const Modal = ({ show, title, message, type = "success", onClose, children }) => {
  if (!show) return null;
  
  return (
    <div className="modal-overlay">
      <div className={`modal-content ${type}`}>
        <div className="modal-header">
          <span className="modal-icon">{type === "success" ? "✅" : "❌"}</span>
          <h3 className="modal-title">{title}</h3>
        </div>
        {message && <p className="modal-message">{message}</p>}
        {children} {/* Espace pour le contenu dynamique */}
        <button
          onClick={onClose}
          className="modal-close-btn"
        >
          Fermer
        </button>
      </div>
    </div>
  );
};

function FormulaireComplet() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null); // Nouvel état pour l'utilisateur à voir

  const [modal, setModal] = useState({ show: false, title: "", message: "", type: "success" });
  
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
  });

  const displayModal = (title, message, type = "success") => {
    setModal({ show: true, title, message, type });
  };

  const closeModal = () => {
    setModal(prev => ({ ...prev, show: false }));
    setSelectedUser(null); // Réinitialise l'utilisateur sélectionné
  }

  // Récupération des utilisateurs
  const fetchAllUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/users`);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || `Erreur HTTP: ${res.status}`);
      }
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error("❌ Erreur récupération utilisateurs :", err);
      displayModal("Erreur de récupération", err.message, "error");
    } finally {
      setLoading(false);
    }
  }, []);

  // Soumission du formulaire (création ou modification)
  const onSubmit = async (data) => {
    setLoading(true);
    try {
      let res;
      if (editingUser) {
        res = await fetch(`${API_BASE_URL}/users/${editingUser._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      } else {
        res = await fetch(`${API_BASE_URL}/formulaire`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      }

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.message || "Erreur lors de l'envoi des données.");
      }

      displayModal("Succès !", result.message, "success");
      reset();
      setEditingUser(null); 
      await fetchAllUsers();
    } catch (error) {
      console.error("❌ Erreur fetch (création/modification) :", error);
      displayModal("Erreur", error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Pré-remplir le formulaire pour la modification
  const handleEdit = (user) => {
    setEditingUser(user);
    setValue("username", user.username);
    setValue("email", user.email);
    setValue("password", ""); 
    setValue("age", user.age);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Gérer la suppression d'un utilisateur
  const handleDelete = async (userId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.")) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: "DELETE",
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.message || "Erreur lors de la suppression de l'utilisateur.");
      }
      displayModal("Succès !", result.message, "success");
      await fetchAllUsers();
      if (editingUser && editingUser._id === userId) {
        reset();
        setEditingUser(null);
      }
    } catch (error) {
      console.error("❌ Erreur de suppression :", error);
      displayModal("Erreur", error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Nouvelle fonction pour afficher les détails de l'utilisateur dans une modal
  const handleSeeMore = (user) => {
    setSelectedUser(user);
    setModal({
      show: true,
      title: `Détails de ${user.username}`,
      message: null,
      type: "info" // Ajout d'un type 'info' pour un style différent si souhaité
    });
  };
  
  // Charger utilisateurs au démarrage
  useEffect(() => {
    fetchAllUsers();
  }, [fetchAllUsers]);

  return (
    <div className="formulaire-container">
      <h1 className="titre-principal">Gérez vos utilisateurs</h1>
      <div className="main-content">
        <div className="section-container">
          <h2 className="section-title">
            {editingUser ? "Modifier l'utilisateur" : "Créer un Utilisateur"}
          </h2>
          <form onSubmit={handleSubmit(onSubmit)} className="form-group">
            {["username", "email", "password", "age"].map((field) => (
              <div key={field} className="form-group-item">
                <label className="form-label">
                  {field === "username" ? "Nom d'utilisateur" :
                    field === "email" ? "Email" :
                      field === "password" ? "Mot de passe" : "Âge"}
                </label>
                <input
                  type={field === "email" ? "email" : field === "password" ? "password" : field === "age" ? "number" : "text"}
                  {...register(field)}
                  className="form-input"
                />
                {errors[field] && (
                  <p className="error-message">{errors[field].message}</p>
                )}
              </div>
            ))}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-submit"
            >
              {loading ? "Envoi en cours..." : (editingUser ? "Sauvegarder les modifications" : "Enregistrer")}
            </button>
            {editingUser && (
              <button
                type="button"
                onClick={() => {
                  reset();
                  setEditingUser(null);
                }}
                className="btn btn-cancel"
              >
                Annuler
              </button>
            )}
          </form>
        </div>

        <div className="section-container">
          <h2 className="section-title">Liste des Utilisateurs</h2>
          <button
            onClick={fetchAllUsers}
            disabled={loading}
            className="btn btn-refresh"
          >
            {loading ? "Chargement..." : "Rafraîchir la liste"}
          </button>
          {users.length === 0 && !loading && <p className="no-users">Aucun utilisateur trouvé.</p>}
          <ul className="user-list">
            {users.map((u) => (
              <li key={u._id} className="user-item">
                <div className="user-info">
                  <p className="user-name">{u.username}</p>
                  <p className="user-details">Email: {u.email}</p>
                  <p className="user-details">Âge: {u.age}</p>
                </div>
                <div className="user-actions">
                   <button
                    onClick={() => handleSeeMore(u)} // Nouvelle action "Voir plus"
                    className="btn btn-see-more"
                  >
                    Voir plus
                  </button>
                  <button
                    onClick={() => handleEdit(u)}
                    className="btn btn-edit"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(u._id)}
                    className="btn btn-delete"
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Modal pour les messages d'erreur/succès OU pour les détails utilisateur */}
      <Modal {...modal} onClose={closeModal}>
        {selectedUser && (
          <div>
            <p><strong>Nom d'utilisateur :</strong> {selectedUser.username}</p>
            <p><strong>Email :</strong> {selectedUser.email}</p>
            <p><strong>Âge :</strong> {selectedUser.age}</p>
            <p><strong>ID :</strong> {selectedUser._id}</p>
            <p><strong>Date de création :</strong> {new Date(selectedUser.createdAt).toLocaleDateString()}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default FormulaireComplet;
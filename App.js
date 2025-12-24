import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  StatusBar,
  Platform,
  TextInput,
} from "react-native";

// 📦 Import des modules externes
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Clé pour le stockage local
const FAVORITES_KEY = "@my_favorites_ids";

export default function App() {
  // --- ÉTATS (STATE) ---
  const [users, setUsers] = useState([]); 
  const [favorites, setFavorites] = useState([]); 
  const [isLoading, setIsLoading] = useState(true); 

  // États pour les défis
  const [showFavsOnly, setShowFavsOnly] = useState(false);
  
  // --- NOUVEAU : On gère le Nom ET l'Email ---
  const [newName, setNewName] = useState(""); 
  const [newEmail, setNewEmail] = useState(""); 

  // --- CYCLE DE VIE ---
  useEffect(() => {
    loadData();
  }, []);

  // --- LOGIQUE MÉTIER ---

  // 1. Charger les données
  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get("https://jsonplaceholder.typicode.com/users");
      setUsers(response.data);

      const storedFavs = await AsyncStorage.getItem(FAVORITES_KEY);
      if (storedFavs) {
        setFavorites(JSON.parse(storedFavs));
      }
    } catch (error) {
      Alert.alert("Erreur", "Impossible de charger les données");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Gestion des Favoris
  const toggleFavorite = async (userId) => {
    try {
      let newFavorites;
      if (favorites.includes(userId)) {
        newFavorites = favorites.filter((id) => id !== userId);
      } else {
        newFavorites = [...favorites, userId];
      }
      setFavorites(newFavorites);
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(newFavorites));
    } catch (error) {
      console.error("Erreur de sauvegarde", error);
    }
  };

  // 3. Défi : Ajouter un utilisateur (Nom + Email)
  const addUser = async () => {
    // Validation : On vérifie que les deux champs sont remplis
    if (!newName.trim() || !newEmail.trim()) {
      Alert.alert("Attention", "Veuillez entrer un nom et un email.");
      return;
    }

    setIsLoading(true);
    try {
      // Simulation appel API avec les deux infos
      const response = await axios.post("https://jsonplaceholder.typicode.com/users",
        {
          name: newName,
          email: newEmail, // On envoie l'email saisi
        }
      );

      // Création manuelle de l'objet pour l'affichage local
      const fakeId = Math.floor(Math.random() * 10000) + 11;
      
      const newUser = { 
        ...response.data, 
        id: fakeId, 
        name: newName, 
        email: newEmail // On s'assure que l'email est bien dans l'objet
      };

      setUsers([newUser, ...users]); // Ajout en haut de la liste
      
      // Reset des champs
      setNewName(""); 
      setNewEmail(""); 
      
      Alert.alert("Succès", "Utilisateur ajouté !");
    } catch (error) {
      Alert.alert("Erreur", "Impossible d'ajouter");
    } finally {
      setIsLoading(false);
    }
  };

 // 4. Défi : Tout effacer (Reset Total - Version Corrigée)
  const clearAllData = () => {
    Alert.alert(
      "Réinitialisation",
      "Cela va effacer vos favoris et revenir à la liste par défaut.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Effacer tout",
          style: "destructive",
          onPress: async () => {
            // 1. On lance le chargement
            setIsLoading(true);

            try {
              // 2. On attend PROPREMENT que le stockage soit vidé
              await AsyncStorage.clear();

              // 3. On remet les états locaux à zéro
              setFavorites([]);
              setNewName("");
              setNewEmail("");
              setShowFavsOnly(false);
              
              // 4. On recharge les données de l'API (état initial)
              // Comme loadData est async, on l'attend aussi
              await loadData(); 

              Alert.alert("Terminé", "L'application a été remise à zéro.");

            } catch (e) {
              console.error(e);
              setIsLoading(false); // On arrête le chargement seulement s'il y a une erreur
              Alert.alert("Erreur", "Le nettoyage a échoué.");
            }
          },
        },
      ]
    );
  };

  // --- RENDU ---

  const displayedUsers = showFavsOnly
    ? users.filter((u) => favorites.includes(u.id))
    : users;

  const renderItem = ({ item }) => {
    const isFav = favorites.includes(item.id);
    return (
      <View style={styles.card}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.email}>{item.email}</Text>
        </View>
        <TouchableOpacity
          onPress={() => toggleFavorite(item.id)}
          style={[styles.favButton, isFav ? styles.favActive : styles.favInactive]}
        >
          <Text style={styles.favText}>{isFav ? "★" : "☆"}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />

      <Text style={styles.header}>CryptoWatch Users</Text>

      {/* ZONE ACTIONS */}
      <View style={styles.actionsContainer}>
        
        <View style={styles.formContainer}>
          <TextInput
            style={styles.input}
            placeholder="Nom du contact..."
            value={newName}
            onChangeText={setNewName}
          />
          <TextInput
            style={[styles.input, { marginTop: 8 }]} 
            placeholder="Email du contact..."
            value={newEmail}
            onChangeText={setNewEmail}
            keyboardType="email-address" 
            autoCapitalize="none"
          />
          
          <TouchableOpacity style={styles.addButton} onPress={addUser}>
            <Text style={styles.btnText}>Ajouter Contact</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: showFavsOnly ? "#2ecc71" : "#3498db" }]}
            onPress={() => setShowFavsOnly(!showFavsOnly)}
          >
            <Text style={styles.btnText}>
              {showFavsOnly ? "Voir Tout" : "Voir Favoris"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#e74c3c" }]}
            onPress={clearAllData}
          >
            <Text style={styles.btnText}>Reset Storage</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* LISTE */}
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#3498db" />
          <Text style={{ marginTop: 10 }}>Chargement...</Text>
        </View>
      ) : (
        <FlatList
          data={displayedUsers}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Aucun utilisateur trouvé.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  header: {
    fontSize: 26,
    fontWeight: "bold",
    textAlign: "center",
    marginVertical: 15,
    color: "#2c3e50",
  },
  actionsContainer: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  // Nouveau style pour le bloc formulaire
  formContainer: {
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee'
  },
  input: {
    backgroundColor: "#f9f9f9",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  addButton: {
    backgroundColor: "#2c3e50",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 8
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  btnText: {
    color: "white",
    fontWeight: "bold",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  name: { fontSize: 17, fontWeight: "bold", color: "#333" },
  email: { fontSize: 14, color: "#7f8c8d", marginTop: 4 },
  favButton: {
    padding: 8,
    borderRadius: 20,
    width: 45,
    height: 45,
    justifyContent: "center",
    alignItems: "center",
  },
  favActive: { backgroundColor: "#fff3cd" },
  favInactive: { backgroundColor: "#f0f0f0" },
  favText: { fontSize: 22, color: "#f1c40f" },
  emptyText: {
    textAlign: "center",
    marginTop: 30,
    color: "#888",
    fontStyle: "italic",
  },
});
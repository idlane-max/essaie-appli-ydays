import React, { useState } from 'react';
import { auth, db } from '../firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc} from "firebase/firestore";

function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(''); // Nouveau champ
  const [isRegistering, setIsRegistering] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      if (isRegistering) {
        if (!username.trim()) return alert("Le nom d'utilisateur est requis");

        // 1. Créer le compte Auth
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        
        // 2. Sauvegarder le profil avec le username
        await setDoc(doc(db, "users", cred.user.uid), {
          uid: cred.user.uid,
          email: email,
          username: username.trim(), // On sauvegarde le nom !
          username_lower: username.trim().toLowerCase(), // Pour la recherche insensible à la casse
          isOnline: false
        });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '50px' }}>
      <form onSubmit={handleAuth} style={{ padding: '30px', border: '1px solid #ccc', borderRadius: '8px', maxWidth: '400px', width: '100%' }}>
        <h2 style={{textAlign: 'center'}}>{isRegistering ? "Créer un compte" : "Connexion"}</h2>
        
        {/* Champ Username (Visible seulement en inscription) */}
        {isRegistering && (
            <input 
            type="text" placeholder="Nom d'utilisateur (ex: PaulDu75)" 
            value={username} onChange={(e) => setUsername(e.target.value)} 
            style={{ display: 'block', margin: '10px 0', padding: '10px', width: '100%' }} 
            />
        )}

        <input 
          type="email" placeholder="Email" value={email} 
          onChange={(e) => setEmail(e.target.value)} required 
          style={{ display: 'block', margin: '10px 0', padding: '10px', width: '100%' }} 
        />
        <input 
          type="password" placeholder="Mot de passe" value={password} 
          onChange={(e) => setPassword(e.target.value)} required 
          style={{ display: 'block', margin: '10px 0', padding: '10px', width: '100%' }} 
        />
        
        <button type="submit" style={{ width: '100%', padding: '12px', cursor: 'pointer', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }}>
            {isRegistering ? "S'inscrire" : "Se connecter"}
        </button>
        
        <p onClick={() => setIsRegistering(!isRegistering)} style={{ color: '#007bff', cursor: 'pointer', textAlign: 'center', marginTop: '15px' }}>
          {isRegistering ? "J'ai déjà un compte" : "Créer un compte"}
        </p>
      </form>
    </div>
  );
}

export default Auth;
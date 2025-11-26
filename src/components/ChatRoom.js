import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { 
  collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, where, getDocs 
} from "firebase/firestore";

function ChatRoom({ user, onStartCall }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  
  // Gestion de la recherche
  const [searchTerm, setSearchTerm] = useState(""); // Ce que l'utilisateur tape
  const [chatPartner, setChatPartner] = useState(null); // L'utilisateur trouvé (objet complet)
  const [errorMsg, setErrorMsg] = useState("");

  const dummy = useRef();

  // ID du chat généré seulement si on a trouvé un partenaire
  const chatId = chatPartner ? [user.uid, chatPartner.uid].sort().join('_') : null;

  // 1. Fonction de Recherche (Pour éviter le plantage)
  const handleSearch = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setChatPartner(null); // Reset
    setMessages([]);

    if (!searchTerm.trim()) return;

    // On cherche dans Firestore par username
    const usersRef = collection(db, "users");
    // On cherche le username exact (ou insensible à la casse si vous avez stocké username_lower)
    const q = query(usersRef, where("username", "==", searchTerm.trim()));

    try {
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            setErrorMsg("Utilisateur introuvable. Vérifiez l'orthographe.");
        } else {
            // On prend le premier résultat
            const friendDoc = querySnapshot.docs[0];
            const friendData = friendDoc.data();
            
            if (friendData.uid === user.uid) {
                setErrorMsg("Vous ne pouvez pas discuter avec vous-même.");
            } else {
                setChatPartner(friendData); // On a trouvé l'ami !
            }
        }
    } catch (err) {
        console.error(err);
        setErrorMsg("Erreur lors de la recherche.");
    }
  };

  // 2. Charger les messages (seulement si chatPartner existe)
  useEffect(() => {
    if (!chatId) return;

    const messagesRef = collection(db, "chats", chatId, "messages");
    const q = query(messagesRef, orderBy("timestamp", "asc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      dummy.current?.scrollIntoView({ behavior: 'smooth' });
    });

    return () => unsubscribe();
  }, [chatId]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if(!inputText.trim() || !chatId) return;

    await addDoc(collection(db, "chats", chatId, "messages"), {
      text: inputText,
      senderId: user.uid,
      timestamp: serverTimestamp()
    });
    setInputText("");
  };

  return (
    <div className="chat-container" style={{ marginTop: '20px', border: '1px solid #ddd', borderRadius: '8px', overflow: 'hidden' }}>
      
      {/* --- BARRE DE RECHERCHE --- */}
      <div style={{ background: '#f0f2f5', padding: '15px', borderBottom: '1px solid #ddd' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px' }}>
            <input 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)} 
                placeholder="Chercher un ami par son pseudo..."
                style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
            <button type="submit" style={{ padding: '8px 15px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                🔍 Rechercher
            </button>
        </form>
        {errorMsg && <p style={{ color: 'red', fontSize: '0.9em', marginTop: '5px' }}>{errorMsg}</p>}
      </div>

      {/* --- ZONE D'ACTIONS (Si ami trouvé) --- */}
      {chatPartner && (
          <div style={{ padding: '10px', background: '#e7f3ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Discussion avec : {chatPartner.username}</strong>
              <div style={{ display: 'flex', gap: '10px' }}>
                  {/* Boutons d'appel */} 
                  <button 
                    onClick={() => onStartCall({ isOutgoing: true, targetId: chatPartner.Id, video: false })} 
                    style={{ background: '#28a745', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}>
                    📞 Audio
                  </button>
                  <button 
                    onClick={() => onStartCall({ isOutgoing: true, targetId: chatPartner.Id, video: true })} 
                    style={{ background: '#17a2b8', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}>
                    📹 Vidéo
                  </button>
              </div>
          </div>
      )}
      
      {/* --- ZONE DE MESSAGES --- */}
      <div style={{ padding: '20px', height: '400px', overflowY: 'auto', background: '#fff' }}>
         {!chatPartner && <p style={{textAlign: 'center', color: '#999', marginTop: '50px'}}>Cherchez un utilisateur pour commencer.</p>}
         
         {messages.map(msg => (
             <div key={msg.id} style={{ 
                 textAlign: msg.senderId === user.uid ? 'right' : 'left',
                 marginBottom: '10px'
             }}>
               <div style={{ 
                   background: msg.senderId === user.uid ? '#007bff' : '#eee',
                   color: msg.senderId === user.uid ? 'white' : 'black',
                   padding: '8px 15px',
                   borderRadius: '15px',
                   display: 'inline-block',
                   maxWidth: '70%',
                   wordWrap: 'break-word'
               }}>
                 {msg.text}
               </div>
             </div>
         ))}
         <div ref={dummy}></div>
      </div>

      {/* --- INPUT MESSAGE --- */}
      {chatPartner && (
        <form onSubmit={sendMessage} style={{ padding: '15px', borderTop: '1px solid #ddd', display: 'flex', gap: '10px' }}>
            <input 
                value={inputText} 
                onChange={e => setInputText(e.target.value)} 
                placeholder="Écrivez votre message..."
                style={{ flex: 1, padding: '10px', borderRadius: '20px', border: '1px solid #ccc' }}
            />
            <button type="submit" style={{ padding: '10px 20px', borderRadius: '20px', border: 'none', background: '#007bff', color: 'white', cursor: 'pointer' }}>
                Envoyer
            </button>
        </form>
      )}
    </div>
  );
}

export default ChatRoom;
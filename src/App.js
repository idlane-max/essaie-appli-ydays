import React, { useState, useEffect, useRef } from 'react'; // Ajout de useRef
import Peer from 'peerjs';
import { auth, db } from './firebase'; 
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";

import Auth from './components/Auth';
import ChatRoom from './components/ChatRoom';
import CallInterface from './components/CallInterface';

function App() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [outgoingData, setOutgoingData] = useState(null);
  
  // Utilisation d'une Ref pour stocker l'instance Peer sans déclencher de re-render
  const peerInstance = useRef(null); 

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const docSnap = await getDoc(doc(db, "users", u.uid));
        if (docSnap.exists()) setUserData(docSnap.data());
        
        // CORRECTION CRITIQUE : On ne lance initPeer que si peerInstance est vide
        if (!peerInstance.current) {
            initPeer(u.uid);
        }
      } else {
        // Déconnexion
        setUser(null);
        setUserData(null);
        if (peerInstance.current) {
            peerInstance.current.destroy();
            peerInstance.current = null;
        }
      }
    });
    return () => unsub();
  }, []); // Le tableau de dépendances est vide pour éviter la boucle

  const initPeer = (uid) => {
    // 1. On laisse undefined pour que PeerJS génère un ID unique et évite les conflits
    const peer = new Peer(undefined, {
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    peer.on('open', async (id) => {
      console.log('✅ Connecté PeerJS ! Mon PeerID est :', id);
      
      // On sauvegarde ce PeerID unique dans Firestore pour que les autres puissent nous trouver
      await setDoc(doc(db, "users", uid), {
        peerId: id, 
        isOnline: true,
        lastSeen: serverTimestamp()
      }, { merge: true });
    });

    peer.on('call', (call) => {
      console.log("📞 Appel entrant !");
      setIncomingCall(call);
    });

    peer.on('error', (err) => {
        console.error("❌ Erreur PeerJS :", err);
    });

    // On stocke l'instance dans la Ref
    peerInstance.current = peer;
  };

  const handleStartCall = (targetData) => {
      setOutgoingData(targetData.targetId);
  };

  const handleEndCall = () => {
      setIncomingCall(null);
      setOutgoingData(null);
  };

  if (!user) return <Auth />;

  return (
    <div className="app-layout" style={{ maxWidth: '800px', margin: '0 auto', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ margin: 0, color: '#333' }}>Social P2P</h2>
            {userData && <p style={{ margin: '5px 0', color: '#666' }}>Moi: <strong>{userData.username}</strong></p>}
          </div>
          <button onClick={() => signOut(auth)} style={{ padding: '8px 15px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
              Déconnexion
          </button>
      </div>

      {(incomingCall || outgoingData) && (
        <CallInterface 
          peer={peerInstance.current} // On passe la ref actuelle
          incomingCall={incomingCall} 
          outgoingTargetId={outgoingData}
          onEnd={handleEndCall}
        />
      )}
      
      <ChatRoom 
        user={user} 
        onStartCall={handleStartCall} 
      />
    </div>
  );
}

export default App;
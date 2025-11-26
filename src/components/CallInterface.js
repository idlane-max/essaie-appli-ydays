import React, { useEffect, useRef, useState } from 'react';

function CallInterface({ peer, incomingCall, outgoingTargetId, onEnd }) {
  const [myStream, setMyStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callStatus, setCallStatus] = useState(incomingCall ? "Appel entrant..." : "Initialisation...");
  
  const myVideoRef = useRef();
  const remoteVideoRef = useRef();
  const callRef = useRef(null); // Pour garder une référence à l'objet call PeerJS

  // 1. Démarrer ma caméra dès l'ouverture du composant
  useEffect(() => {
    console.log("--- Démarrage CallInterface ---");
    
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        console.log("Caméra locale obtenue");
        setMyStream(stream);
        if (myVideoRef.current) {
          myVideoRef.current.srcObject = stream;
        }

        // SCÉNARIO A : C'est moi qui appelle (Appel Sortant)
        if (outgoingTargetId && peer) {
          setCallStatus("Appel en cours... En attente de réponse.");
          console.log("Tentative d'appel vers :", outgoingTargetId);
          
          const call = peer.call(outgoingTargetId, stream);
          callRef.current = call;

          call.on('stream', (userVideoStream) => {
            console.log("Flux vidéo distant reçu ! (Sortant)");
            setRemoteStream(userVideoStream);
            setCallStatus("Connecté");
          });

          call.on('close', () => {
             console.log("Appel fermé par le distant");
             handleEndCall();
          });
          
          call.on('error', (err) => {
             console.error("Erreur d'appel:", err);
             setCallStatus("Erreur de connexion");
          });
        }
      })
      .catch((err) => {
        console.error("Erreur d'accès caméra:", err);
        setCallStatus("Erreur Caméra : " + err.message);
      });

      // Cleanup function quand le composant est démonté
      return () => {
         handleEndCall();
      };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outgoingTargetId, peer]); 

  // 2. Gestion de l'affichage vidéo distant (mise à jour de la ref)
  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // SCÉNARIO B : Je reçois un appel (Appel Entrant)
  // On crée une fonction manuelle pour "Décrocher" pour être sûr d'avoir le stream
  const answerCall = () => {
    if (!incomingCall || !myStream) return;
    
    setCallStatus("Connexion en cours...");
    console.log("Je décroche l'appel entrant...");
    
    incomingCall.answer(myStream);
    callRef.current = incomingCall;

    incomingCall.on('stream', (userVideoStream) => {
      console.log("Flux vidéo distant reçu ! (Entrant)");
      setRemoteStream(userVideoStream);
      setCallStatus("Connecté");
    });
    
    incomingCall.on('close', () => handleEndCall());
  };

  const handleEndCall = () => {
    // Couper les pistes vidéo/audio locales
    if (myStream) {
      myStream.getTracks().forEach(track => track.stop());
    }
    // Fermer l'appel PeerJS
    if (callRef.current) {
      callRef.current.close();
    }
    onEnd(); // Prévenir App.js de fermer l'interface
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.container}>
        <h3 style={{color: 'white', position: 'absolute', top: 10, left: 20, zIndex: 10}}>
            {callStatus}
        </h3>

        {/* Vidéo de l'autre (Grand écran) */}
        <video 
            ref={remoteVideoRef} 
            autoPlay 
            playsInline 
            style={styles.remoteVideo} 
        />

        {/* Ma vidéo (Petit écran) */}
        <video 
            ref={myVideoRef} 
            autoPlay 
            playsInline 
            muted // Important pour pas s'entendre en écho
            style={styles.localVideo} 
        />

        {/* Boutons de contrôle */}
        <div style={styles.controls}>
            {incomingCall && !remoteStream && (
                <button onClick={answerCall} style={styles.btnAnswer}>
                    📞 Décrocher
                </button>
            )}
            
            <button onClick={handleEndCall} style={styles.btnHangup}>
                🛑 Raccrocher
            </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed', inset: 0, background: '#111', zIndex: 9999,
    display: 'flex', justifyContent: 'center', alignItems: 'center'
  },
  container: {
    width: '100%', height: '100%', position: 'relative', overflow: 'hidden'
  },
  remoteVideo: {
    width: '100%', height: '100%', objectFit: 'cover', background: '#222'
  },
  localVideo: {
    width: '150px', height: '200px', objectFit: 'cover',
    position: 'absolute', bottom: '20px', right: '20px',
    borderRadius: '10px', border: '2px solid white', background: '#333'
  },
  controls: {
    position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)',
    display: 'flex', gap: '20px'
  },
  btnAnswer: {
    padding: '15px 30px', borderRadius: '30px', border: 'none',
    background: '#28a745', color: 'white', fontSize: '18px', cursor: 'pointer'
  },
  btnHangup: {
    padding: '15px 30px', borderRadius: '30px', border: 'none',
    background: '#dc3545', color: 'white', fontSize: '18px', cursor: 'pointer'
  }
};

export default CallInterface;
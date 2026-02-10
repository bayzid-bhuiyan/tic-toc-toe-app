import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useSocket } from './context/SocketContext';
import Navbar from './components/layout/Navbar';
import Home from './pages/Home';
import Lobby from './pages/Lobby';
import GameRoom from './pages/GameRoom';
import Toast from './components/ui/Toast';

const App = () => {
  const socket = useSocket();
  const [toast, setToast] = useState(null);

  // Global Socket Error Listener
  useEffect(() => {
    if (!socket) return;

    // Catches backend errors like "Insufficient points" or "Room full"
    const handleError = (data) => {
      setToast({ message: data.message || 'An error occurred', type: 'error' });
    };

    socket.on('error', handleError);

    return () => {
      socket.off('error', handleError);
    };
  }, [socket]);

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans selection:bg-purple-500 selection:text-white">
      {/* Global Navigation */}
      <Navbar />

      {/* Global Notifications */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

      {/* Main Page Layout */}
      <main className="container mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/lobby" element={<Lobby />} />
          <Route path="/game/:roomCode" element={<GameRoom />} />
        </Routes>
      </main>
    </div>
  );
};

export default App;
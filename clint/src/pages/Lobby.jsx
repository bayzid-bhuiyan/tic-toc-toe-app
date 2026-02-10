import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const Lobby = () => {
  const { user } = useAuth(); // Removed 'api' since we removed the Live Arena fetch
  const socket = useSocket();
  const navigate = useNavigate();

  // View State
  const [view, setView] = useState('menu');

  // Form States
  const [bet, setBet] = useState(50);
  const [gridSize, setGridSize] = useState(3);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // 1. Socket Listeners
  useEffect(() => {
    if (!socket) return;

    const handleRoomCreated = ({ roomCode }) => {
      setIsCreating(false);
      navigate(`/game/${roomCode}`);
    };

    const handleError = ({ message }) => {
      setError(message);
      setIsCreating(false);
    };

    socket.on('room_created', handleRoomCreated);
    socket.on('error', handleError);

    return () => {
      socket.off('room_created', handleRoomCreated);
      socket.off('error', handleError);
    };
  }, [socket, navigate]);

  // 2. Auto-clear errors
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // 3. CREATE ROOM HANDLER
  const createRoom = () => {
    if (!socket) {
      setError("Connection not ready. Please wait...");
      return;
    }
    if (!socket.connected) {
        setError("Reconnecting to server...");
        return;
    }
    if (!user || !user.id) {
        setError("User authentication error.");
        return;
    }

    setIsCreating(true);
    const payload = { 
      username: user.username, 
      userId: user.id, 
      bet: parseInt(bet), 
      gridSize: parseInt(gridSize) 
    };

    socket.emit('create_room', payload);
    
    // Timeout fallback
    setTimeout(() => {
        if(isCreating) {
            setIsCreating(false);
        }
    }, 5000);
  };

  const joinRoom = () => {
    if (!socket || !socket.connected) { 
        setError("Not connected to server"); 
        return; 
    }
    if (!joinCode) return;
    navigate(`/game/${joinCode}`);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 pt-10 flex flex-col relative overflow-hidden">
      
      {/* Background decoration */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-600/20 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-center relative z-10">
        
        {/* HEADER / TITLE */}
        <div className="text-center mb-8 animate-fade-in-down">
            <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-br from-purple-400 to-blue-500 tracking-tighter drop-shadow-2xl">
                TIC-TAC-TOE
            </h1>
            <p className="text-gray-400 text-sm font-bold tracking-widest uppercase mt-2 opacity-80">
                Multiplayer Battle Arena
            </p>
        </div>

        {/* VIEW 1: MAIN MENU */}
        {view === 'menu' && (
          <div className="space-y-6 animate-fade-in-up">
            
            <button 
              onClick={() => setView('create')}
              className="group w-full relative overflow-hidden bg-gray-800 hover:bg-gray-700 border border-gray-600 hover:border-purple-500 transition-all rounded-2xl p-1"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative z-10 flex items-center gap-4 p-4">
                <div className="h-12 w-12 rounded-full bg-purple-600 flex items-center justify-center text-2xl shadow-lg shadow-purple-900/50">⚔️</div>
                <div className="text-left">
                  <h2 className="text-xl font-bold text-white">Create Room</h2>
                  <p className="text-sm text-gray-400">Host a game, set the bets & grid</p>
                </div>
              </div>
            </button>

            <button 
              onClick={() => setView('join')}
              className="group w-full relative overflow-hidden bg-gray-800 hover:bg-gray-700 border border-gray-600 hover:border-blue-500 transition-all rounded-2xl p-1"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative z-10 flex items-center gap-4 p-4">
                <div className="h-12 w-12 rounded-full bg-blue-600 flex items-center justify-center text-2xl shadow-lg shadow-blue-900/50">🚀</div>
                <div className="text-left">
                  <h2 className="text-xl font-bold text-white">Join Room</h2>
                  <p className="text-sm text-gray-400">Enter a code to battle a friend</p>
                </div>
              </div>
            </button>
            
          </div>
        )}

        {/* VIEW 2: CREATE ROOM */}
        {view === 'create' && (
          <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-2xl animate-fade-in">
            <button onClick={() => setView('menu')} className="text-gray-400 hover:text-white mb-4 flex items-center gap-2 text-sm font-bold transition-colors">
              ← Back to Menu
            </button>
            <h2 className="text-2xl font-bold mb-6 text-purple-400">Create Game</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-gray-400 mb-2 text-sm font-bold uppercase">Grid Size</label>
                <div className="flex gap-2">
                  {[3, 5, 10].map((size) => (
                    <button
                      key={size}
                      onClick={() => setGridSize(size)}
                      className={`flex-1 py-3 rounded-xl font-bold border transition-all ${
                        gridSize === size 
                          ? 'bg-purple-600 border-purple-500 shadow-lg shadow-purple-900/50 scale-105 text-white' 
                          : 'bg-gray-700 border-gray-600 hover:bg-gray-600 text-gray-400'
                      }`}
                    >
                      {size}x{size}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-gray-400 mb-2 text-sm font-bold uppercase">Bet Amount</label>
                <select 
                  value={bet} 
                  onChange={(e) => setBet(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl p-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                >
                  <option value="50">50 Coins</option>
                  <option value="100">100 Coins</option>
                  <option value="500">500 Coins</option>
                  <option value="1000">1000 Coins</option>
                </select>
              </div>

              <button 
                onClick={createRoom}
                disabled={isCreating || !socket?.connected}
                className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg transition-all transform active:scale-95 ${
                  isCreating || !socket?.connected
                    ? 'bg-gray-600 cursor-not-allowed text-gray-400' 
                    : 'bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white'
                }`}
              >
                {isCreating ? 'Creating Room...' : (!socket?.connected ? 'Connecting...' : 'Create Room')}
              </button>
            </div>
          </div>
        )}

        {/* VIEW 3: JOIN ROOM */}
        {view === 'join' && (
          <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-2xl animate-fade-in">
            <button onClick={() => setView('menu')} className="text-gray-400 hover:text-white mb-4 flex items-center gap-2 text-sm font-bold transition-colors">
              ← Back to Menu
            </button>
            <h2 className="text-2xl font-bold mb-6 text-blue-400">Join Game</h2>
            
            <div className="space-y-4">
              <input 
                type="text" 
                placeholder="ENTER ROOM CODE " 
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                className="w-full bg-gray-700 border border-gray-600 rounded-xl p-4 text-center text-2xl font-mono tracking-widest text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
              <button 
                onClick={joinRoom}
                disabled={!socket?.connected}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-colors shadow-lg shadow-blue-900/50 text-white ${
                    !socket?.connected ? 'bg-gray-600 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500'
                }`}
              >
                {socket?.connected ? 'Join Room' : 'Connecting...'}
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Error Toast */}
      {error && (
        <div className="fixed bottom-10 left-1/2 transform -translate-x-1/2 bg-red-600 text-white px-6 py-3 rounded-full font-bold shadow-2xl animate-bounce z-50">
          ⚠️ {error}
        </div>
      )}
      
    </div>
  );
};

export default Lobby;
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user, loginAsGuest, loading } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/lobby');
    }
  }, [user, navigate]);

  const handleGuestPlay = async () => {
    const result = await loginAsGuest();
    if (result.success) {
      navigate('/lobby');
    } else {
      alert("Login failed: " + result.message);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center relative overflow-hidden">
      
      {/* --- Background Elements --- */}
      
      {/* 1. Grid Pattern Overlay */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(#4b5563 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
      </div>

      {/* 2. Animated Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/30 rounded-full mix-blend-screen filter blur-[100px] animate-blob"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-600/30 rounded-full mix-blend-screen filter blur-[100px] animate-blob animation-delay-2000"></div>
      <div className="absolute top-[20%] right-[20%] w-[300px] h-[300px] bg-pink-600/20 rounded-full mix-blend-screen filter blur-[80px] animate-blob animation-delay-4000"></div>

      {/* --- Main Content --- */}
      <div className="z-10 text-center space-y-8 p-8 max-w-4xl">
        
        {/* Floating Badge */}
        <div className="inline-block px-4 py-1.5 rounded-full border border-purple-500/50 bg-purple-500/10 backdrop-blur-md mb-4 animate-bounce">
            <span className="text-purple-300 text-xs font-bold tracking-[0.2em] uppercase">
                New 10x10 Mode Available
            </span>
        </div>

        {/* Hero Title */}
        <h1 className="text-7xl md:text-9xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white via-gray-200 to-gray-500 drop-shadow-2xl">
          TIC<span className="text-purple-500">.</span>TAC<br />
          <span className="bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
            ROYALE
          </span>
        </h1>

        {/* Subtitle */}
    

        {/* Action Area */}
        <div className="flex flex-col items-center gap-6 mt-12 w-full">
            
            <button 
                onClick={handleGuestPlay}
                className="group relative w-full max-w-sm"
            >
                {/* Button Glow Effect */}
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-75 group-hover:opacity-100 transition duration-200 animate-pulse"></div>
                
                {/* Button Content */}
                <div className="relative w-full py-5 bg-gray-900 rounded-xl leading-none flex items-center justify-center space-x-4 border border-gray-700/50 group-hover:bg-gray-800 transition duration-200">
                    <span className="text-2xl group-hover:scale-125 transition-transform duration-300"></span>
                    <span className="text-white font-bold text-2xl tracking-wide group-hover:text-purple-300 transition-colors">
                        PLAY NOW
                    </span>
                </div>
            </button>

            <p className="text-gray-600 text-sm">
                No registration required • Instant Matchmaking
            </p>
        </div>

      </div>

      {/* Footer / Version */}
      <div className="absolute bottom-4 text-gray-700 text-xs font-mono">
        v1.0.0 • BrainBloom Games
      </div>
    </div>
  );
};

export default Home;
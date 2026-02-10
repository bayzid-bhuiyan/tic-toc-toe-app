import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ShopModal from '../ShopModal'; 

const Navbar = () => {
  const { user, logout } = useAuth();
  const [isShopOpen, setIsShopOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Common button style for game icons
  const iconBtnStyle = "w-12 h-12 flex items-center justify-center rounded-full bg-gray-800/80 backdrop-blur-sm border border-gray-600 text-white shadow-lg hover:bg-gray-700 hover:scale-110 hover:border-blue-400 transition-all duration-200 cursor-pointer active:scale-95 pointer-events-auto";

  return (
    <>
      {/* Container: Floating HUD (Pointer events none allows clicking "through" empty spaces) */}
      <nav className="absolute top-0 left-0 w-full p-4 z-50 flex justify-between items-start pointer-events-none">
        
        {/* Left: Home / Menu Button */}
        <button 
          onClick={() => navigate('/')}
          className={iconBtnStyle}
          title="Home"
        >
          {/* Home Icon */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        </button>

        {/* Right: User Stats & Actions */}
        {user && (
          <div className="flex items-center gap-3">
            
            {/* Currency Display (Pill Shape) */}
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-900/80 backdrop-blur-md rounded-full border border-yellow-600/50 shadow-lg pointer-events-auto">
              <span className="text-xl">💰</span>
              <span className="text-yellow-400 font-mono font-bold text-lg drop-shadow-md">
                {user.points}
              </span>
            </div>

            {/* Shop Button */}
            <button 
              onClick={() => setIsShopOpen(true)}
              className={`${iconBtnStyle} bg-purple-900/80 border-purple-500/50 hover:bg-purple-800`}
              title="Shop"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </button>

            {/* Logout Button */}
            <button 
              onClick={handleLogout}
              className={`${iconBtnStyle} hover:bg-red-900/80 hover:border-red-500`}
              title="Sign Out"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
            
          </div>
        )}
      </nav>

      {/* Render Shop Modal */}
      {isShopOpen && <ShopModal onClose={() => setIsShopOpen(false)} />}
    </>
  );
};

export default Navbar;
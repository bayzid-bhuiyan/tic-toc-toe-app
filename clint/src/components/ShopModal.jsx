import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const ShopModal = ({ onClose }) => {
  const { user, api, refreshProfile } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [rewardLoading, setRewardLoading] = useState(false);

  // 1. Fetch Shop Items on Mount
  useEffect(() => {
    api.get('/shop/items')
      .then(res => setItems(res.data.items || res.data.skins || []))
      .catch(err => console.error("Shop error:", err))
      .finally(() => setLoading(false));
  }, [api]);

  // 2. Buy Handler
  const handleBuy = async (skinId, cost) => {
    if (user.points < cost) {
      setMsg({ type: 'error', text: "Not enough points!" });
      return;
    }

    try {
      await api.post('/shop/buy', { userId: user.id, skinId });
      setMsg({ type: 'success', text: "Purchase successful!" });
      await refreshProfile(); 
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || "Purchase failed" });
    }
  };

  // 3. Equip Handler
  const handleEquip = async (skinId) => {
    try {
      await api.post('/shop/equip', { userId: user.id, skinId });
      setMsg({ type: 'success', text: "Skin Equipped!" });
      await refreshProfile();
    } catch (err) {
      setMsg({ type: 'error', text: "Failed to equip skin." });
    }
  };

  // 4. Claim Reward Handler (NEW)
  const claimReward = async () => {
    setRewardLoading(true);
    setMsg(null);
    try {
      const res = await api.post('/shop/claim-reward');
      setMsg({ type: 'success', text: res.data.message });
      await refreshProfile();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || "Error claiming reward" });
    } finally {
      setRewardLoading(false);
    }
  };

  // Helper to check ownership
  const checkOwnership = (skinId) => {
    if (!user.skins) return false;
    // Default skins check (adjust IDs if your defaults are different)
    if (skinId === 1 || skinId === 2) return true; 
    
    // Check if ID exists in user.skins array (handles objects or raw IDs)
    return user.skins.some(s => (s.id === skinId) || (s === skinId));
  };

  // Clear msg after 3 seconds
  useEffect(() => {
    if (msg) {
      const timer = setTimeout(() => setMsg(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [msg]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose}></div>

      {/* Modal Container */}
      <div className="relative bg-gray-900 w-full max-w-2xl rounded-2xl border border-gray-700 shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-fade-in-up">
        
        {/* Header */}
        <div className="p-6 bg-gray-800 flex justify-between items-center border-b border-gray-700">
          <div>
             <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
               ITEM SHOP
             </h2>
             <span className="text-gray-400 text-xs uppercase tracking-widest">Customize your Gameplay</span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl font-bold transition-colors">&times;</button>
        </div>

        {/* Status Message Toast */}
        {msg && (
          <div className={`absolute top-20 left-1/2 transform -translate-x-1/2 z-50 px-6 py-3 rounded-full shadow-xl font-bold text-sm animate-bounce ${
            msg.type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'
          }`}>
            {msg.text}
          </div>
        )}

        {/* Content Area */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">

          {/* === HOURLY GIFT SECTION === */}
          <div className="relative bg-gradient-to-r from-indigo-900 to-purple-900 p-6 rounded-xl border border-indigo-500/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg overflow-hidden group">
            {/* Animated Glow Background */}
            <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>

            <div className="flex items-center gap-4 z-10">
              <div className="h-14 w-14 bg-yellow-500 rounded-full flex items-center justify-center text-3xl shadow-lg shadow-yellow-500/50 animate-pulse">
                🎁
              </div>
              <div>
                <h3 className="text-white font-bold text-lg">Hourly Free Gift</h3>
                <p className="text-indigo-200 text-sm">Claim 100 Free Coins every hour!</p>
              </div>
            </div>

            <button 
              onClick={claimReward}
              disabled={rewardLoading}
              className="z-10 px-6 py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-black rounded-full shadow-lg transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide text-sm"
            >
              {rewardLoading ? 'Checking...' : 'CLAIM REWARD'}
            </button>
          </div>

          {/* === SKINS GRID === */}
          <div>
            <h3 className="text-gray-400 font-bold uppercase text-sm mb-4">Available Skins</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {loading ? (
                <div className="text-gray-500 text-center col-span-2 py-10 animate-pulse">Loading Shop...</div>
              ) : (
                items.map((item) => {
                  const isEquipped = user.active_skin_id === item.id;
                  const isOwned = checkOwnership(item.id);

                  return (
                    <div key={item.id} className={`p-4 rounded-xl border flex justify-between items-center transition-all ${
                      isEquipped 
                        ? 'bg-gray-800/80 border-green-500/50 shadow-green-900/20 shadow-lg' 
                        : 'bg-gray-800/50 border-gray-700 hover:border-purple-500/50 hover:bg-gray-800'
                    }`}>
                      
                      {/* Item Info */}
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 bg-gray-700 rounded-full flex items-center justify-center text-2xl shadow-inner">
                           {/* Placeholder for skin image, using emoji or item.image */}
                           {item.image ? <img src={item.image} alt="" className="w-8 h-8"/> : '🎨'}
                        </div>
                        <div>
                          <h3 className="font-bold text-white leading-tight">{item.name}</h3>
                          {!isOwned && (
                             <p className="text-yellow-400 font-mono text-sm font-bold">💎 {item.cost}</p>
                          )}
                          {isOwned && !isEquipped && <p className="text-gray-500 text-xs">Owned</p>}
                          {isEquipped && <p className="text-green-400 text-xs font-bold uppercase">Active</p>}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div>
                        {isEquipped ? (
                          <button disabled className="px-4 py-2 bg-green-900/30 text-green-500 border border-green-700/50 rounded-lg text-xs font-bold cursor-default">
                            EQUIPPED
                          </button>
                        ) : isOwned ? (
                          <button 
                            onClick={() => handleEquip(item.id)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-900/50 transition-transform active:scale-95"
                          >
                            EQUIP
                          </button>
                        ) : (
                          <button 
                            onClick={() => handleBuy(item.id, item.cost)}
                            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg text-xs font-bold shadow-lg transition-transform active:scale-95"
                          >
                            BUY
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-800 border-t border-gray-700 flex justify-between items-center px-8">
          <span className="text-gray-400 text-sm">Your Balance:</span>
          <span className="text-yellow-400 font-mono font-bold text-xl drop-shadow-md">💰 {user.points}</span>
        </div>
      </div>
    </div>
  );
};

export default ShopModal;
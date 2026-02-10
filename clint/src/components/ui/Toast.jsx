import React, { useEffect } from 'react';

const Toast = ({ message, type = 'error', onClose }) => {
  // Automatically close the toast after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);

    return () => clearTimeout(timer);
  }, [onClose]);

  // Determine colors based on error or success
  const bgColor = type === 'error' ? 'bg-red-600' : 'bg-green-600';

  return (
    <div className="fixed bottom-10 left-1/2 transform -translate-x-1/2 z-[100] animate-bounce-in">
      <div className={`${bgColor} text-white px-6 py-3 rounded-full font-bold shadow-2xl flex items-center gap-3 border border-white/20`}>
        {/* Simple Icon */}
        <span>{type === 'error' ? '⚠️' : '✅'}</span>
        
        <span className="text-sm md:text-base whitespace-nowrap">
          {message}
        </span>

        {/* Manual Close Button */}
        <button 
          onClick={onClose}
          className="ml-2 hover:text-gray-200 transition-colors text-xl leading-none"
        >
          &times;
        </button>
      </div>
    </div>
  );
};

export default Toast;
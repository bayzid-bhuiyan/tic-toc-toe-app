import React from 'react';

// Simple helper to get the visual symbol
const getCellContent = (value, gridSize) => {
  if (!value) return null;
  
  // Dynamic font size inside the specific cell content
  const sizeClass = gridSize === 10 ? 'text-lg md:text-xl' : gridSize === 5 ? 'text-3xl md:text-4xl' : 'text-5xl md:text-7xl';
  
  if (value === 'X') return <span className={`text-blue-400 font-black ${sizeClass} drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]`}>X</span>;
  if (value === 'O') return <span className={`text-red-400 font-black ${sizeClass} drop-shadow-[0_0_10px_rgba(248,113,113,0.5)]`}>O</span>;
  return null;
};

const GameBoard = ({ board, gridSize, onMove, myTurn, winner }) => {
  
  // Dynamic Grid Style
  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
    gap: gridSize === 10 ? '2px' : gridSize === 5 ? '4px' : '8px', 
  };

  return (
    <div className="aspect-square w-full max-w-[min(90vw,60vh)] bg-gray-800 p-3 rounded-2xl shadow-2xl mx-auto border border-gray-700">
      
      <div style={gridStyle} className="w-full h-full">
        {board.map((cellValue, index) => (
          <button
            key={index}
            onClick={() => onMove(index)}
            disabled={!myTurn || cellValue !== null || winner}
            className={`
              aspect-square relative flex items-center justify-center rounded-lg transition-all duration-200
              ${
                cellValue === null && myTurn && !winner
                  ? 'bg-gray-700 hover:bg-gray-600 cursor-pointer shadow-inner transform hover:scale-[1.02]'
                  : 'bg-gray-700/50 cursor-default' // Fixed: changed from non-existent bg-gray-750
              }
              ${cellValue !== null ? 'bg-gray-900 shadow-none' : ''}
              ${winner && cellValue === null ? 'opacity-50' : ''} 
            `}
          >
            {getCellContent(cellValue, gridSize)}
          </button>
        ))}
      </div>
    </div>
  );
};

export default GameBoard;
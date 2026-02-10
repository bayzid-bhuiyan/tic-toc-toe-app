import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import GameBoard from '../components/game/GameBoard';
import ChatBox from '../components/game/ChatBox';

const GameRoom = () => {
    const { roomCode } = useParams();
    const { user, refreshProfile, loading: authLoading } = useAuth();
    const socket = useSocket();
    const navigate = useNavigate();
    
    // Prevent double-joining with a ref
    const hasJoined = useRef(false);

    // Game State
    const [gameActive, setGameActive] = useState(false);
    const [board, setBoard] = useState(Array(9).fill(null));
    const [players, setPlayers] = useState([]);
    const [turnIndex, setTurnIndex] = useState(0);
    const [gridSize, setGridSize] = useState(3);

    // End Game State
    const [winner, setWinner] = useState(null);
    const [rematchRequested, setRematchRequested] = useState(false);
    const [opponentRequestedRematch, setOpponentRequestedRematch] = useState(false);

    // Chat UI State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    const safeNavigate = useCallback((path) => {
        navigate(path);
    }, [navigate]);

    const handleNewMessage = useCallback(() => {
        if (!isChatOpen) {
            setUnreadCount((prev) => prev + 1);
        }
    }, [isChatOpen]);

    const toggleChat = () => {
        if (!isChatOpen) setUnreadCount(0);
        setIsChatOpen(!isChatOpen);
    };

    // ============================================================
    // 1. JOIN ROOM (Run ONCE per room load)
    // ============================================================
    useEffect(() => {
        if (authLoading || !socket || !user || hasJoined.current) return;

        // Mark as joined so we don't spam the server if the component re-renders
        hasJoined.current = true;
        socket.emit('join_room', { roomCode, username: user.username, userId: user.id });

        // Reset "joined" flag on cleanup (component unmount)
        return () => {
            hasJoined.current = false;
        };
        // We purposefully omit 'user' and 'refreshProfile' to prevent the loop
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [socket, roomCode, authLoading, user?.id]);


    // ============================================================
    // 2. LISTENERS (Handles Game Logic)
    // ============================================================
    useEffect(() => {
        if (!socket) return;

        const handleGameStart = (data) => {
            // Force reset all end-game states immediately
            setWinner(null);
            setRematchRequested(false);
            setOpponentRequestedRematch(false);
            
            setGameActive(true);
            setPlayers(data.players || []);
            setBoard(data.board || []);
            setGridSize(data.gridSize || 3);
            setTurnIndex(data.turnIndex || 0);
            
            // This causes a re-render, but since the Join logic is in a 
            // separate useEffect with a ref check, it won't loop!
            refreshProfile(); 
        };

        const handleUpdateBoard = (data) => {
            setBoard(data.board);
            setTurnIndex(data.nextTurnIndex);
            if (data.scores) {
                setPlayers(prev => prev.map(p => {
                    const updatedScore = data.scores.find(s => s.symbol === p.symbol);
                    return updatedScore ? { ...p, score: updatedScore.score } : p;
                }));
            }
        };

        const handleGameOver = (data) => {
            setGameActive(false);
            if (data.isDraw) {
                setWinner('DRAW');
            } else {
                setWinner(data.winner); 
            }
            refreshProfile(); 
        };

        const handleRematchOffered = () => {
            setOpponentRequestedRematch(true);
        };

        const handleRoomExpired = () => {
            // DIRECTLY go to lobby (No Alert)
            safeNavigate('/lobby');
        };

        const handleError = (err) => {
            setRematchRequested(false); 
            
            if (err.message === 'You cannot play against yourself.') return;
            
            // Critical errors: Silent Redirect
            if (err.message === "Room not found" || err.message === "Room is full" || err.message.includes("Room expired")) {
                safeNavigate('/lobby');
            } else {
                // Minor errors (like insufficient funds) still need an alert
                alert(err.message);
            }
        };

        // Attach
        socket.on('game_start', handleGameStart);
        socket.on('update_board', handleUpdateBoard);
        socket.on('game_over', handleGameOver);
        socket.on('rematch_offered', handleRematchOffered);
        socket.on('room_expired', handleRoomExpired);
        socket.on('error', handleError);

        // Detach
        return () => {
            socket.off('game_start', handleGameStart);
            socket.off('update_board', handleUpdateBoard);
            socket.off('game_over', handleGameOver);
            socket.off('rematch_offered', handleRematchOffered);
            socket.off('room_expired', handleRoomExpired);
            socket.off('error', handleError);
        };
    }, [socket, safeNavigate, refreshProfile]); // Listeners can update if these change

    // ==========================================
    // ACTION HANDLERS
    // ==========================================
    const handleMove = (index) => {
        if (!socket || !players.length) return;
        const currentPlayer = players[turnIndex];
        if (!currentPlayer) return;

        const isMyTurn = String(currentPlayer.userId) === String(user.id);

        if (!gameActive || winner || !isMyTurn || board[index] !== null) return;

        // Optimistic UI
        const newBoard = [...board];
        newBoard[index] = currentPlayer.symbol;
        setBoard(newBoard);
        setTurnIndex(turnIndex === 0 ? 1 : 0);

        socket.emit('make_move', { roomCode, index });
    };

    const handlePlayAgain = () => {
        if (!socket) return;
        setRematchRequested(true); 
        socket.emit('request_rematch', { roomCode });
    };

    const copyRoomCode = () => {
        navigator.clipboard.writeText(roomCode);
        alert("Room code copied!");
    };

    // ==========================================
    // RENDER HELPERS
    // ==========================================
    const me = players.find(p => user && String(p.userId) === String(user.id));
    const opponent = players.find(p => user && String(p.userId) !== String(user.id));
    const isMyTurn = !winner && gameActive && players.length > 0 && players[turnIndex] && user && String(players[turnIndex].userId) === String(user.id);

    let statusMsg = "Connecting...";
    let amIWinner = false;

    if (!gameActive && !winner) {
        statusMsg = "Waiting for player 2...";
    } else if (winner) {
        if (winner === 'DRAW') {
            statusMsg = "It's a Draw!";
        } else {
            amIWinner = (me && me.symbol === winner);
            const winnerName = amIWinner ? 'YOU' : (opponent ? opponent.username : 'Opponent');
            statusMsg = `${winnerName} WON!`;
        }
    } else {
        statusMsg = isMyTurn ? "Your Turn" : "Opponent's Turn";
    }

    if (authLoading || !user || !socket) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mb-4"></div>
                <p className="ml-4">Loading Game...</p>
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-80px)] bg-gray-900 flex flex-col items-center overflow-hidden p-2 relative">
            
            {/* Active Game */}
            {gameActive || winner ? (
                <div className="flex-1 w-full flex flex-col items-center justify-center relative z-0">
                    {/* Scoreboard */}
                    <div className="w-full max-w-lg flex justify-between items-center bg-gray-800/80 rounded-full p-4 mb-4 backdrop-blur-md border border-gray-700">
                        <div className={`flex flex-col items-start transition-all duration-300 ${isMyTurn ? 'scale-110 opacity-100' : 'opacity-60'}`}>
                            <span className="text-xs text-gray-400 font-bold mb-1">YOU ({me?.symbol})</span>
                            <span className="text-3xl font-black text-blue-400 drop-shadow-lg">{me?.score || 0}</span>
                        </div>
                        <div className="px-6 py-2 rounded-full text-sm font-bold bg-gray-700 text-white shadow-inner whitespace-nowrap">
                            {statusMsg}
                        </div>
                        <div className={`flex flex-col items-end transition-all duration-300 ${!isMyTurn ? 'scale-110 opacity-100' : 'opacity-60'}`}>
                             <span className="text-xs text-gray-400 font-bold mb-1">{opponent?.username || 'Opponent'} ({opponent?.symbol})</span>
                             <span className="text-3xl font-black text-red-400 drop-shadow-lg">{opponent?.score || 0}</span>
                        </div>
                    </div>

                    <GameBoard 
                        board={board} 
                        gridSize={gridSize} 
                        onMove={handleMove} 
                        myTurn={isMyTurn} 
                        winner={winner}
                    />
                </div>
            ) : (
                // Waiting Screen
                <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-500"></div>
                    <h2 className="text-2xl font-bold text-white tracking-wider animate-pulse">{statusMsg}</h2>
                    <button onClick={copyRoomCode} className="group bg-gray-800 px-8 py-6 rounded-2xl border border-gray-700 hover:border-purple-500 transition-all shadow-2xl flex flex-col items-center">
                         <span className="text-gray-400 text-xs uppercase font-bold mb-2 group-hover:text-purple-400 transition-colors">Click to Copy Code</span>
                        <span className="text-5xl font-mono text-yellow-400 font-bold tracking-widest">{roomCode}</span>
                    </button>
                    <p className="text-gray-500 text-sm">Room expires in 3 minutes if empty.</p>
                </div>
            )}

            {/* Modal */}
            {winner && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 transition-opacity duration-300">
                    <div className="bg-gray-800 border-2 border-gray-600 p-8 rounded-3xl shadow-2xl flex flex-col items-center w-full max-w-sm relative overflow-hidden">
                        <div className={`absolute inset-0 opacity-20 ${amIWinner ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
                        <div className="relative z-10 flex flex-col items-center w-full">
                            <h1 className={`text-5xl font-black mb-2 uppercase italic tracking-tighter ${
                                winner === 'DRAW' ? 'text-gray-200' : amIWinner ? 'text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : 'text-red-500'
                            }`}>
                                {winner === 'DRAW' ? 'DRAW!' : amIWinner ? 'VICTORY!' : 'DEFEAT'}
                            </h1>
                            <p className="text-gray-300 mb-8 text-center font-medium">
                                {winner === 'DRAW' ? "Bets refunded." : amIWinner ? "+ Winner takes the pot!" : "Better luck next time."}
                            </p>

                            {rematchRequested ? (
                                <div className="flex flex-col items-center w-full py-4 bg-gray-900/50 rounded-xl border border-gray-700">
                                    <span className="text-purple-400 font-bold text-lg animate-pulse">Waiting for opponent...</span>
                                    <span className="text-gray-500 text-xs mt-1">Don't leave yet!</span>
                                </div>
                            ) : (
                                <button 
                                    onClick={handlePlayAgain}
                                    className={`w-full py-4 rounded-xl font-bold text-xl text-white shadow-lg transform transition-all active:scale-95 hover:-translate-y-1 ${
                                        opponentRequestedRematch 
                                        ? 'bg-gradient-to-r from-green-500 to-emerald-600 ring-2 ring-green-400 shadow-green-500/50' 
                                        : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:shadow-purple-500/30'
                                    }`}
                                >
                                    {opponentRequestedRematch ? "Accept Rematch!" : "Play Again"}
                                </button>
                            )}

                            <button onClick={() => navigate('/lobby')} className="mt-6 text-gray-500 hover:text-white text-sm font-semibold underline decoration-gray-600 underline-offset-4 transition-all">
                                Leave Room
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Chat */}
            <div className={`absolute bottom-24 right-4 z-40 w-80 h-96 bg-gray-800 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 transform origin-bottom-right ${isChatOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none translate-y-4'}`}>
                <ChatBox roomCode={roomCode} onNewMessage={handleNewMessage} />
            </div>

            <button onClick={toggleChat} className="absolute bottom-6 right-6 h-14 w-14 bg-blue-600 hover:bg-blue-500 text-white rounded-full shadow-xl flex items-center justify-center transition-all hover:scale-110 z-50 group">
                {isChatOpen ? (
                    <span className="text-2xl font-bold group-hover:rotate-90 transition-transform">×</span>
                ) : (
                    <div className="relative">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        {!isChatOpen && unreadCount > 0 && (
                            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full animate-bounce border-2 border-gray-900">
                                {unreadCount}
                            </span>
                        )}
                    </div>
                )}
            </button>
        </div>
    );
};

export default GameRoom;
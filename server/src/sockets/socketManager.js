const pool = require('../config/db');
const { checkStandardWin, calculateScore, isBoardFull } = require('../services/gameLogic');

// In-memory storage for active games.
const rooms = {};

// ==========================================
// GLOBAL CLEANUP INTERVAL
// ==========================================
// Runs every 30 minutes. Removes rooms older than 1 hour.
setInterval(() => {
    const now = Date.now();
    for (const roomCode in rooms) {
        const room = rooms[roomCode];
        // 3600000 ms = 1 Hour
        if (room.createdAt && (now - room.createdAt > 3600000)) {
            console.log(`Cleaning up old room: ${roomCode}`);
            delete rooms[roomCode];
        }
    }
}, 60000 * 30); 

module.exports = (io) => {
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.id}`);

        // ==========================================
        // 1. CREATE ROOM
        // ==========================================
        socket.on('create_room', async ({ username, userId, bet, gridSize }) => {
            try {
                // 1. Check if user has enough points
                const [rows] = await pool.query('SELECT points FROM users WHERE id = ?', [userId]);
                if (!rows.length || rows[0].points < bet) {
                    return socket.emit('error', { message: 'Insufficient points to create room.' });
                }

                // 2. Generate Room Code
                const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
                
                // 3. Initialize Room State
                rooms[roomCode] = {
                    roomCode,
                    createdAt: Date.now(),
                    players: [{ 
                        id: socket.id, 
                        userId, 
                        username, 
                        symbol: 'X',
                        score: 0,
                        rematchRequested: false 
                    }],
                    bet: parseInt(bet),
                    gridSize: parseInt(gridSize),
                    board: Array(parseInt(gridSize) * parseInt(gridSize)).fill(null),
                    turnIndex: 0,
                    gameActive: false,
                    winner: undefined 
                };

                socket.join(roomCode);
                socket.emit('room_created', { roomCode, bet, gridSize });
                console.log(`Room ${roomCode} created by ${username}`);

                // 4. Set 3-Minute Expiration Timer
                setTimeout(() => {
                    const targetRoom = rooms[roomCode];
                    // If room exists and still only has 1 player, kill it.
                    if (targetRoom && targetRoom.players.length < 2) {
                        io.to(roomCode).emit('error', { message: 'Room expired: No opponent joined in 3 minutes.' });
                        io.to(roomCode).emit('room_expired'); // Client should redirect to lobby
                        delete rooms[roomCode];
                        console.log(`Room ${roomCode} expired due to inactivity.`);
                    }
                }, 180000); // 180,000 ms = 3 Minutes

            } catch (err) {
                console.error("Create Room Error:", err);
                socket.emit('error', { message: 'Server error checking points.' });
            }
        });

        // ==========================================
        // 2. JOIN ROOM (With Reconnection & Transactions)
        // ==========================================
        socket.on('join_room', async ({ roomCode, username, userId }) => {
            try {
                const room = rooms[roomCode];

                // If room doesn't exist (or was deleted by timer)
                if (!room) {
                    return socket.emit('error', { message: 'Room not found or expired.' });
                }
                
                // --- RECONNECTION LOGIC ---
                // If room is full, check if this is a returning player
                if (room.players.length >= 2) {
                    const isExistingPlayer = room.players.find(p => String(p.userId) === String(userId));
                    
                    if (isExistingPlayer) {
                        isExistingPlayer.id = socket.id; // Update socket ID
                        socket.join(roomCode);
                        
                        // Send current game state
                        socket.emit('game_start', {
                            players: room.players,
                            bet: room.bet,
                            gridSize: room.gridSize,
                            board: room.board,
                            turnIndex: room.turnIndex
                        });

                        // If game ended while they were gone, re-send the result
                        if (room.gameActive === false && room.winner !== undefined) {
                            socket.emit('game_over', {
                                winner: room.winner ? room.winner.symbol : null,
                                winnerUsername: room.winner ? room.winner.username : null,
                                isDraw: room.winner === null
                            });
                        }
                        return;
                    }
                    return socket.emit('error', { message: 'Room is full.' });
                }

                // Normal Join Logic: Prevent Self-Play
                // UPDATED: Silently return instead of emitting error
                if (String(room.players[0].userId) === String(userId)) {
                    return; 
                }

                // Check Joiner's Funds
                const [rows] = await pool.query('SELECT points FROM users WHERE id = ?', [userId]);
                if (!rows.length || rows[0].points < room.bet) {
                    return socket.emit('error', { message: 'Insufficient points to join room.' });
                }

                // --- DATABASE TRANSACTION ---
                // Deduct from BOTH players now
                const connection = await pool.getConnection();
                try {
                    await connection.beginTransaction();
                    
                    // Deduct Host
                    await connection.query('UPDATE users SET points = points - ? WHERE id = ?', [room.bet, room.players[0].userId]);
                    // Deduct Joiner
                    await connection.query('UPDATE users SET points = points - ? WHERE id = ?', [room.bet, userId]);
                    
                    await connection.commit();
                } catch (sqlErr) {
                    await connection.rollback();
                    console.error("Transaction Error:", sqlErr);
                    return socket.emit('error', { message: 'Transaction failed. Please try again.' });
                } finally {
                    connection.release();
                }

                // Add Player 2
                room.players.push({ 
                    id: socket.id, 
                    userId, 
                    username, 
                    symbol: 'O',
                    score: 0,
                    rematchRequested: false 
                });
                
                room.gameActive = true;
                room.winner = undefined; 
                socket.join(roomCode);

                io.to(roomCode).emit('game_start', {
                    players: room.players,
                    bet: room.bet,
                    gridSize: room.gridSize,
                    board: room.board,
                    turnIndex: 0
                });

            } catch (err) {
                console.error("Join Error:", err);
                socket.emit('error', { message: 'Server Error.' });
            }
        });

        // ==========================================
        // 3. GAMEPLAY
        // ==========================================
        socket.on('make_move', async ({ roomCode, index }) => {
            try {
                const room = rooms[roomCode];
                if (!room || !room.gameActive || room.board[index] !== null) return;
                
                const currentPlayer = room.players[room.turnIndex];
                
                // Security: Ensure the person moving is the person whose turn it is
                // We check SocketID first, then backup check UserID (for reconnections)
                const playerBySocket = room.players.find(p => p.id === socket.id);
                if (socket.id !== currentPlayer.id) {
                    if (!playerBySocket || String(playerBySocket.userId) !== String(currentPlayer.userId)) {
                        return; // Not your turn
                    }
                }

                // Execute Move
                room.board[index] = currentPlayer.symbol;

                let winner = null;
                let isDraw = false;

                // --- WIN CHECK LOGIC ---
                if (room.gridSize === 3) {
                    // Standard 3x3: Instant Win
                    const winSymbol = checkStandardWin(room.board, room.gridSize);
                    if (winSymbol) {
                        winner = room.players.find(p => p.symbol === winSymbol);
                        room.gameActive = false;
                    } else if (isBoardFull(room.board)) {
                        isDraw = true;
                        room.gameActive = false;
                    }
                } else {
                    // 5x5 / 10x10: Score Based (Play until full)
                    // Recalculate scores for both players
                    room.players[0].score = calculateScore(room.board, room.gridSize, room.players[0].symbol);
                    room.players[1].score = calculateScore(room.board, room.gridSize, room.players[1].symbol);

                    if (isBoardFull(room.board)) {
                        room.gameActive = false;
                        const p1 = room.players[0];
                        const p2 = room.players[1];
                        
                        // Compare scores at the end
                        if (p1.score > p2.score) winner = p1;
                        else if (p2.score > p1.score) winner = p2;
                        else isDraw = true;
                    }
                }

                // Switch Turn
                room.turnIndex = room.turnIndex === 0 ? 1 : 0;

                io.to(roomCode).emit('update_board', {
                    board: room.board,
                    nextTurnIndex: room.turnIndex,
                    scores: room.players.map(p => ({ symbol: p.symbol, score: p.score }))
                });

                // Handle End Game
                if (!room.gameActive) {
                    room.winner = isDraw ? null : winner;
                    await handleGameOver(io, room, winner, isDraw, roomCode);
                }
            } catch (error) {
                console.error("Make Move Error:", error);
            }
        });

        // ==========================================
        // 4. REMATCH SYSTEM
        // ==========================================
        socket.on('request_rematch', async ({ roomCode }) => {
            try {
                const room = rooms[roomCode];
                if (!room) return;

                const player = room.players.find(p => p.id === socket.id);
                if (player) {
                    player.rematchRequested = true;
                    socket.to(roomCode).emit('rematch_offered', { from: player.username });
                }

                const bothAgreed = room.players.length === 2 && room.players.every(p => p.rematchRequested);

                if (bothAgreed) {
                    // Transaction: Deduct bet again for new game
                    const connection = await pool.getConnection();
                    try {
                        await connection.beginTransaction();
                        
                        const [p1Data] = await connection.query('SELECT points FROM users WHERE id = ?', [room.players[0].userId]);
                        const [p2Data] = await connection.query('SELECT points FROM users WHERE id = ?', [room.players[1].userId]);

                        if (!p1Data.length || !p2Data.length || p1Data[0].points < room.bet || p2Data[0].points < room.bet) {
                           throw new Error("One or more players have insufficient funds.");
                        }

                        await connection.query('UPDATE users SET points = points - ? WHERE id = ?', [room.bet, room.players[0].userId]);
                        await connection.query('UPDATE users SET points = points - ? WHERE id = ?', [room.bet, room.players[1].userId]);
                        await connection.commit();

                    } catch (sqlErr) {
                        await connection.rollback();
                        io.to(roomCode).emit('error', { message: 'Rematch failed: Insufficient funds.' });
                        return; 
                    } finally {
                        connection.release();
                    }

                    // Reset Game State
                    room.board = Array(room.gridSize * room.gridSize).fill(null);
                    room.gameActive = true;
                    room.winner = undefined; 
                    room.turnIndex = 0;
                    
                    room.players.forEach(p => {
                        p.score = 0;
                        p.rematchRequested = false;
                    });

                    io.to(roomCode).emit('game_start', {
                        players: room.players,
                        bet: room.bet,
                        gridSize: room.gridSize,
                        board: room.board,
                        turnIndex: 0
                    });
                }
            } catch (error) {
                console.error("Rematch Error:", error);
            }
        });

        // ==========================================
        // 5. CHAT & DISCONNECT
        // ==========================================
        socket.on('send_chat', ({ roomCode, message, username }) => {
            io.to(roomCode).emit('receive_chat', { username, message });
        });

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
            // We DO NOT delete the room here. We rely on the 1-hour auto-cleanup.
            // This allows users to refresh or reconnect without "Room not found".
            for (const code in rooms) {
                const room = rooms[code];
                if (room.players.some(p => p.id === socket.id)) {
                    socket.to(code).emit('error', { message: 'Opponent disconnected temporarily.' });
                }
            }
        });
    });
};

/**
 * Handles database updates when a game finishes.
 */
async function handleGameOver(io, room, winner, isDraw, roomCode) {
    const potSize = room.bet * 2;
    try {
        if (winner) {
            // Winner takes all (Pot Size)
            await pool.query('UPDATE users SET points = points + ? WHERE id = ?', [potSize, winner.userId]);
        } else if (isDraw) {
            // Refund bets
            await pool.query('UPDATE users SET points = points + ? WHERE id = ?', [room.bet, room.players[0].userId]);
            await pool.query('UPDATE users SET points = points + ? WHERE id = ?', [room.bet, room.players[1].userId]);
        }

        // Record history
        await pool.query(
            `INSERT INTO game_history (room_code, player_1_id, player_2_id, winner_id, bet_amount, grid_size)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [roomCode, room.players[0].userId, room.players[1].userId, winner ? winner.userId : null, room.bet, room.gridSize]
        );
    } catch (dbErr) {
        console.error("DB Update Error:", dbErr);
    }

    io.to(roomCode).emit('game_over', {
        winner: winner ? winner.symbol : null,
        winnerUsername: winner ? winner.username : null,
        isDraw
    });
}
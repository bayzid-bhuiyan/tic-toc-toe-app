const pool = require('../config/db');

// 1. Get Top 10 Players (Leaderboard)
exports.getLeaderboard = async (req, res) => {
    try {
        // Simple logic: Rank by Points
        const [rows] = await pool.query(
            `SELECT username, points, active_skin_id 
             FROM users 
             ORDER BY points DESC 
             LIMIT 10`
        );
        res.json({ success: true, leaderboard: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. Get Recent Global Games (For the Lobby "Ticker")
exports.getRecentGames = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT gh.id, u1.username as player1, u2.username as player2, 
                    gh.winner_id, gh.bet_amount, gh.played_at 
             FROM game_history gh
             JOIN users u1 ON gh.player_1_id = u1.id
             JOIN users u2 ON gh.player_2_id = u2.id
             ORDER BY gh.played_at DESC 
             LIMIT 5`
        );
        
        // Format the winner name
        const formatted = rows.map(game => ({
            ...game,
            winnerName: game.winner_id ? (game.winner_id === game.player_1_id ? game.player1 : game.player2) : 'Draw'
        }));

        res.json({ success: true, games: formatted });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. Get Specific User History
exports.getUserHistory = async (req, res) => {
    const userId = req.params.userId;
    try {
        const [rows] = await pool.query(
            `SELECT * FROM game_history 
             WHERE player_1_id = ? OR player_2_id = ? 
             ORDER BY played_at DESC LIMIT 20`,
            [userId, userId]
        );
        res.json({ success: true, history: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
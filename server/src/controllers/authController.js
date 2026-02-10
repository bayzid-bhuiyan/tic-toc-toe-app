const pool = require('../config/db');
const jwt = require('jsonwebtoken');

// Helper to generate JWT Token
const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, username: user.username, is_guest: user.is_guest },
        process.env.JWT_SECRET || 'secret_key_123', // Use .env in production
        { expiresIn: '30d' }
    );
};

exports.guestLogin = async (req, res) => {
    try {
        // 1. Generate a random Guest Name (e.g., Guest_8392)
        const randomId = Math.floor(1000 + Math.random() * 9000);
        const username = `Guest_${randomId}`;

        // 2. Insert into Database with default 500 points
        const [result] = await pool.query(
            `INSERT INTO users (username, points, is_guest) VALUES (?, 500, TRUE)`,
            [username]
        );

        const newUser = { id: result.insertId, username, is_guest: true, points: 500 };
        
        // 3. Generate Token
        const token = generateToken(newUser);

        res.json({
            success: true,
            user: newUser,
            token
        });

    } catch (error) {
        console.error('Guest Login Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.googleAuth = async (req, res) => {
    const { googleId, email, name, avatar } = req.body;

    try {
        // 1. Check if user exists
        const [users] = await pool.query('SELECT * FROM users WHERE google_id = ?', [googleId]);

        let user = users[0];

        if (!user) {
            // 2. If not, create new user
            const [result] = await pool.query(
                `INSERT INTO users (username, google_id, email, points, is_guest) 
                 VALUES (?, ?, ?, 1000, FALSE)`, // Google users get 1000 points bonus
                [name, googleId, email]
            );
            user = { id: result.insertId, username: name, points: 1000, is_guest: false };
        } else {
            // Update login time or info if needed
        }

        const token = generateToken(user);

        res.json({
            success: true,
            user,
            token
        });

    } catch (error) {
        console.error('Google Auth Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

exports.getProfile = async (req, res) => {
    // Requires middleware to set req.user (we will add this to routes later)
    try {
        const userId = req.user.id; 
        const [rows] = await pool.query('SELECT id, username, points, active_skin_id FROM users WHERE id = ?', [userId]);

        if (rows.length === 0) return res.status(404).json({ message: "User not found" });

        res.json({ success: true, user: rows[0] });
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};
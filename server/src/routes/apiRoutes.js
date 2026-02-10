const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

// Import Controllers
const authController = require('../controllers/authController');
const shopController = require('../controllers/shopController');
const gameController = require('../controllers/gameController');

// --- Middleware: Verify JWT Token ---
// This ensures only logged-in users (Guest or Google) can access protected routes
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

    if (!token) {
        return res.status(401).json({ success: false, message: 'Access Denied: No Token Provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'secret_key_123', (err, user) => {
        if (err) {
            return res.status(403).json({ success: false, message: 'Invalid Token' });
        }
        req.user = user; // Attach user data (id, username) to the request object
        next();
    });
};

// ==========================================
// API ROUTES
// ==========================================

// 1. Authentication Routes
router.post('/auth/guest', authController.guestLogin);
router.post('/auth/google', authController.googleAuth); // Future implementation
router.get('/auth/profile', authenticateToken, authController.getProfile);

// 2. Shop Routes
// Viewing items is public
router.get('/shop/items', shopController.getShopItems);

// Protected Shop Actions (Buy, Equip, Claim Reward)
router.post('/shop/buy', authenticateToken, shopController.buySkin);
router.post('/shop/equip', authenticateToken, shopController.equipSkin);
router.post('/shop/claim-reward', authenticateToken, shopController.claimDailyReward); // <--- NEW ROUTE

// 3. Game Data Routes
router.get('/game/leaderboard', gameController.getLeaderboard);
router.get('/game/recent', gameController.getRecentGames);
router.get('/game/history/:userId', gameController.getUserHistory);

module.exports = router;
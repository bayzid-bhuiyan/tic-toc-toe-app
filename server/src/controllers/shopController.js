const pool = require('../config/db');

// 1. Get All Skins
exports.getShopItems = async (req, res) => {
    try {
        const [skins] = await pool.query('SELECT * FROM skins');
        res.json({ success: true, items: skins }); // Standardized to 'items' to match frontend expectation
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. Buy a Skin
exports.buySkin = async (req, res) => {
    const { userId, skinId } = req.body;
    
    // Start a Transaction (Safety first!)
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // A. Check User Points
        const [users] = await connection.query('SELECT points FROM users WHERE id = ?', [userId]);
        if (users.length === 0) throw new Error('User not found');
        const userPoints = users[0].points;

        // B. Check Skin Cost
        const [skins] = await connection.query('SELECT cost FROM skins WHERE id = ?', [skinId]);
        if (skins.length === 0) throw new Error('Skin not found');
        const cost = skins[0].cost;

        // C. Check if already owned
        const [inventory] = await connection.query(
            'SELECT * FROM user_inventory WHERE user_id = ? AND skin_id = ?', 
            [userId, skinId]
        );
        if (inventory.length > 0) {
            throw new Error('You already own this skin');
        }

        // D. Validate Funds
        if (userPoints < cost) {
            throw new Error('Insufficient points');
        }

        // E. Execute Purchase: Deduct Points
        await connection.query('UPDATE users SET points = points - ? WHERE id = ?', [cost, userId]);

        // F. Add to Inventory
        await connection.query('INSERT INTO user_inventory (user_id, skin_id) VALUES (?, ?)', [userId, skinId]);

        await connection.commit(); // Save changes
        res.json({ success: true, message: 'Skin purchased successfully!', newBalance: userPoints - cost });

    } catch (error) {
        await connection.rollback(); // Undo changes if error
        console.error("Buy Skin Error:", error);
        res.status(400).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

// 3. Equip a Skin
exports.equipSkin = async (req, res) => {
    const { userId, skinId } = req.body;

    try {
        // Verify ownership first
        const [inventory] = await pool.query(
            'SELECT * FROM user_inventory WHERE user_id = ? AND skin_id = ?', 
            [userId, skinId]
        );

        if (inventory.length === 0) {
            return res.status(403).json({ success: false, message: "You don't own this skin." });
        }

        // Update User Profile
        await pool.query('UPDATE users SET active_skin_id = ? WHERE id = ?', [skinId, userId]);

        res.json({ success: true, message: 'Skin equipped!' });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 4. Claim Daily/Hourly Reward (NEW)
exports.claimDailyReward = async (req, res) => {
    const userId = req.user.id; // Comes from authMiddleware
    const REWARD_AMOUNT = 100;
    const COOLDOWN_MINUTES = 60; // 1 Hour

    try {
        // 1. Get last claim time
        const [rows] = await pool.query('SELECT last_reward_claim, points FROM users WHERE id = ?', [userId]);
        const user = rows[0];

        if (!user) return res.status(404).json({ message: 'User not found' });

        const lastClaim = user.last_reward_claim ? new Date(user.last_reward_claim) : null;
        const now = new Date();

        // 2. Check Cooldown
        if (lastClaim) {
            const diffMs = now - lastClaim;
            const diffMinutes = Math.floor(diffMs / 1000 / 60);

            if (diffMinutes < COOLDOWN_MINUTES) {
                const minutesLeft = COOLDOWN_MINUTES - diffMinutes;
                return res.status(400).json({ 
                    message: `Wait ${minutesLeft}m for next reward`, 
                    minutesLeft 
                });
            }
        }

        // 3. Give Coins & Update Time
        await pool.query(
            'UPDATE users SET points = points + ?, last_reward_claim = NOW() WHERE id = ?', 
            [REWARD_AMOUNT, userId]
        );

        res.json({ 
            success: true, 
            message: `Collected ${REWARD_AMOUNT} Coins!`, 
            newBalance: user.points + REWARD_AMOUNT 
        });

    } catch (err) {
        console.error("Reward Claim Error:", err);
        res.status(500).json({ message: 'Server error processing reward.' });
    }
};
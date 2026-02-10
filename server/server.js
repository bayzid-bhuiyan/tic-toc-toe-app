require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

// Import Routes and Socket Logic
const apiRoutes = require('./src/routes/apiRoutes');
const setupSocket = require('./src/sockets/socketManager');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Parse JSON bodies

// Setup Socket.io with CORS
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "*", // Allow connections from React
        methods: ["GET", "POST"]
    }
});

// Mount API Routes
app.use('/api', apiRoutes);

// Basic Health Check Route
app.get('/', (req, res) => {
    res.send('Tic-Tac-Toe Game Server is Running!');
});

// Initialize Game Logic (Socket.io)
setupSocket(io);

// Start Server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Socket.io ready for connections`);
});
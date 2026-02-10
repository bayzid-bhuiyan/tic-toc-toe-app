/**
 * Game Logic Service
 * Handles winning conditions, score calculations, and board validation.
 */

/**
 * Check if the board is completely full.
 * Used to end the game for 5x5 and 10x10 modes.
 * @param {Array} board - 1D array representing the grid
 * @returns {boolean}
 */
const isBoardFull = (board) => {
    // Returns true only if every cell is NOT null
    return board.every(cell => cell !== null);
};

/**
 * Standard Win Check (ONLY for 3x3)
 * Checks if a player has filled a complete row, column, or diagonal.
 * @param {Array} board 
 * @param {number} gridSize 
 * @returns {string|null} 'X', 'O', or null
 */
const checkStandardWin = (board, gridSize) => {
    const size = parseInt(gridSize);

    // We only use this "Instant Win" logic for 3x3 games.
    if (size !== 3) return null;

    const wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
        [0, 4, 8], [2, 4, 6]             // Diagonals
    ];

    for (const [a, b, c] of wins) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a]; // Returns 'X' or 'O'
        }
    }

    return null;
};

/**
 * Score Calculator (For 5x5 & 10x10)
 * Scans the board and counts EVERY sequence of 3 matching symbols.
 * Implements "Sliding Window": A sequence like X-X-X-X counts as 2 points.
 * * @param {Array} board 
 * @param {number} gridSize 
 * @param {string} symbol ('X' or 'O')
 * @returns {number} Total score
 */
const calculateScore = (board, gridSize, symbol) => {
    const size = parseInt(gridSize);
    let score = 0;

    // Helper to get cell value safely
    const getCell = (index) => board[index];

    // 1. Horizontal Scans (Rows)
    // We stop at col index (size - 3) because a group of 3 needs space
    for (let r = 0; r < size; r++) {
        for (let c = 0; c <= size - 3; c++) {
            const i = r * size + c;
            // Check indices: i, i+1, i+2
            if (getCell(i) === symbol && 
                getCell(i + 1) === symbol && 
                getCell(i + 2) === symbol) {
                score++;
            }
        }
    }

    // 2. Vertical Scans (Columns)
    for (let c = 0; c < size; c++) {
        for (let r = 0; r <= size - 3; r++) {
            const i = r * size + c;
            // Check indices: i, i+size (down 1), i+size*2 (down 2)
            if (getCell(i) === symbol && 
                getCell(i + size) === symbol && 
                getCell(i + size * 2) === symbol) {
                score++;
            }
        }
    }

    // 3. Diagonal Scans (Top-Left to Bottom-Right)
    for (let r = 0; r <= size - 3; r++) {
        for (let c = 0; c <= size - 3; c++) {
            const i = r * size + c;
            const offset = size + 1; // Move down 1 row, right 1 col
            if (getCell(i) === symbol && 
                getCell(i + offset) === symbol && 
                getCell(i + offset * 2) === symbol) {
                score++;
            }
        }
    }

    // 4. Diagonal Scans (Top-Right to Bottom-Left)
    for (let r = 0; r <= size - 3; r++) {
        for (let c = 2; c < size; c++) {
            const i = r * size + c;
            const offset = size - 1; // Move down 1 row, left 1 col
            if (getCell(i) === symbol && 
                getCell(i + offset) === symbol && 
                getCell(i + offset * 2) === symbol) {
                score++;
            }
        }
    }

    return score;
};

module.exports = {
    isBoardFull,
    checkStandardWin,
    calculateScore
};
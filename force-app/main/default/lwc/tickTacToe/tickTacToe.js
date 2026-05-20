import { LightningElement } from 'lwc';
import saveGameResult from '@salesforce/apex/TickTacToeController.saveGameResult';
import getPlayerStats from '@salesforce/apex/TickTacToeController.getPlayerStats';
import getRecentMatches from '@salesforce/apex/TickTacToeController.getRecentMatches';

export default class TickTacToe extends LightningElement {
    board = Array(9).fill(null);
    isXNext = true;
    winner = null;
    gameOver = false;
    
    // Player setup
    gameStarted = false;
    playerXName = '';
    playerOName = '';
    setupError = '';
    
    // Stats and history
    playerXStats = null;
    playerOStats = null;
    recentMatches = [];
    showStats = false;
    isSaving = false;

    handlePlayerXNameChange(event) {
        this.playerXName = event.target.value;
        this.setupError = '';
    }

    handlePlayerONameChange(event) {
        this.playerOName = event.target.value;
        this.setupError = '';
    }

    handleStartGame() {
        if (!this.playerXName.trim() || !this.playerOName.trim()) {
            this.setupError = 'Both players must enter their names!';
            return;
        }
        this.gameStarted = true;
        this.setupError = '';
        this.resetBoard();
    }

    handleCellClick(event) {
        const index = event.currentTarget.dataset.index;
        
        // Don't allow clicking if game is over or cell is already filled
        if (this.board[index] !== null || this.winner) {
            return;
        }

        // Update board
        const newBoard = [...this.board];
        newBoard[index] = this.isXNext ? 'X' : 'O';
        this.board = newBoard;

        // Check for winner
        this.winner = this.calculateWinner(newBoard);
        if (this.winner) {
            this.gameOver = true;
        }

        // Check for draw
        if (!this.winner && newBoard.every(cell => cell !== null)) {
            this.gameOver = true;
        }

        // Toggle player
        this.isXNext = !this.isXNext;
    }

    calculateWinner(squares) {
        const lines = [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
            [0, 3, 6],
            [1, 4, 7],
            [2, 5, 8],
            [0, 4, 8],
            [2, 4, 6],
        ];
        
        for (let i = 0; i < lines.length; i++) {
            const [a, b, c] = lines[i];
            if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
                return squares[a];
            }
        }
        return null;
    }

    resetBoard() {
        this.board = Array(9).fill(null);
        this.isXNext = true;
        this.winner = null;
        this.gameOver = false;
    }

    resetGame() {
        this.resetBoard();
    }

    async handleNewGame() {
        if (this.gameOver && this.winner) {
            await this.saveMatchResult();
        }
        this.resetBoard();
    }

    backToSetup() {
        this.gameStarted = false;
        this.gameOver = false;
        this.winner = null;
        this.playerXName = '';
        this.playerOName = '';
        this.resetBoard();
    }

    async saveMatchResult() {
        this.isSaving = true;
        try {
            const winnerValue = this.winner === 'X' ? 'X' : this.winner === 'O' ? 'O' : 'Draw';
            const boardString = JSON.stringify(this.board);
            const movesCount = this.board.filter(cell => cell !== null).length;

            await saveGameResult({
                playerX: this.playerXName,
                playerO: this.playerOName,
                winner: winnerValue,
                gameBoard: boardString,
                movesCount: movesCount
            });

            // Refresh stats
            await this.loadPlayerStats();
        } catch (error) {
            console.error('Error saving game result:', error);
        } finally {
            this.isSaving = false;
        }
    }

    async loadPlayerStats() {
        try {
            const [xStats, oStats, matches] = await Promise.all([
                getPlayerStats({ playerName: this.playerXName }),
                getPlayerStats({ playerName: this.playerOName }),
                getRecentMatches({ limitCount: 5 })
            ]);
            this.playerXStats = xStats;
            this.playerOStats = oStats;
            this.recentMatches = matches;
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    toggleStats() {
        if (!this.showStats) {
            this.loadPlayerStats();
        }
        this.showStats = !this.showStats;
    }

    get isBoardFull() {
        return this.board.every(cell => cell !== null);
    }

    get statusMessage() {
        if (this.winner) {
            const winnerName = this.winner === 'X' ? this.playerXName : this.playerOName;
            return `${winnerName} (${this.winner}) wins! 🎉`;
        }
        if (this.isBoardFull) {
            return "It's a draw!";
        }
        const currentPlayer = this.isXNext ? this.playerXName : this.playerOName;
        const symbol = this.isXNext ? 'X' : 'O';
        return `Current Player: ${currentPlayer} (${symbol})`;
    }

    get cellClass() {
        return (index) => {
            const value = this.board[index];
            let cellClass = 'cell';
            if (value === 'X') {
                cellClass += ' x-player';
            } else if (value === 'O') {
                cellClass += ' o-player';
            }
            return cellClass;
        };
    }

    get cells() {
        return Array.from({ length: 9 }, (_, index) => ({
            index,
            value: this.board[index],
            class: this.getCellClass(index)
        }));
    }

    getCellClass(index) {
        const value = this.board[index];
        let cellClass = 'cell';
        if (value === 'X') {
            cellClass += ' x-player';
        } else if (value === 'O') {
            cellClass += ' o-player';
        }
        return cellClass;
    }
}

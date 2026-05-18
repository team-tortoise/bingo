const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { GameManager } = require('./gameManager');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || '*', methods: ['GET', 'POST'] },
});

const gameManager = new GameManager();

// REST endpoints for basic info
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Socket.IO real-time events
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Create a new game session
  socket.on('create_session', ({ playerName, gridSize }, callback) => {
    const size = gridSize || 5;
    const session = gameManager.createSession(socket.id, playerName, size);
    socket.join(session.code);
    callback({ success: true, session: gameManager.getSessionView(session.code), playerId: socket.id });
  });

  // Join an existing session
  socket.on('join_session', ({ code, playerName }, callback) => {
    const result = gameManager.joinSession(code, socket.id, playerName);
    if (!result.success) {
      return callback(result);
    }
    socket.join(code);
    callback({ success: true, session: gameManager.getSessionView(code), playerId: socket.id });
    // Notify others
    socket.to(code).emit('player_joined', {
      player: { id: socket.id, name: playerName },
      session: gameManager.getSessionView(code),
    });
  });

  // Submit a bingo square suggestion
  socket.on('submit_square', ({ code, text }, callback) => {
    const result = gameManager.submitSquare(code, socket.id, text);
    if (!result.success) {
      return callback(result);
    }
    callback(result);
    io.to(code).emit('squares_updated', {
      squares: gameManager.getSquares(code),
      count: gameManager.getSquareCount(code),
      threshold: gameManager.getThreshold(code),
      canStart: gameManager.canStart(code),
    });
  });

  // Host starts the game
  socket.on('start_game', ({ code }, callback) => {
    const result = gameManager.startGame(code, socket.id);
    if (!result.success) {
      return callback(result);
    }
    callback({ success: true });
    // Send each player their unique shuffled card
    const session = gameManager.getSession(code);
    for (const [playerId, player] of Object.entries(session.players)) {
      io.to(playerId).emit('game_started', {
        card: player.card,
        gridSize: session.gridSize,
      });
    }
  });

  // Player marks a square
  socket.on('mark_square', ({ code, index }, callback) => {
    const result = gameManager.markSquare(code, socket.id, index);
    if (!result.success) {
      return callback(result);
    }
    callback({ success: true, marked: result.marked });

    // Check for bingo
    if (result.bingo) {
      const session = gameManager.getSession(code);
      const player = session.players[socket.id];
      gameManager.recordWin(code, socket.id);
      io.to(code).emit('bingo_declared', {
        winnerId: socket.id,
        winnerName: player.name,
        winLine: result.winLine,
        leaderboard: gameManager.getLeaderboard(code),
      });
    }
  });

  // Request leaderboard
  socket.on('get_leaderboard', ({ code }, callback) => {
    const leaderboard = gameManager.getLeaderboard(code);
    callback({ success: true, leaderboard });
  });

  // Host resets for a new round (re-shuffle cards)
  socket.on('new_round', ({ code }, callback) => {
    const result = gameManager.newRound(code, socket.id);
    if (!result.success) {
      return callback(result);
    }
    callback({ success: true });
    const session = gameManager.getSession(code);
    for (const [playerId, player] of Object.entries(session.players)) {
      io.to(playerId).emit('game_started', {
        card: player.card,
        gridSize: session.gridSize,
      });
    }
  });

  // Get session state (rejoin support)
  socket.on('get_session', ({ code }, callback) => {
    const view = gameManager.getSessionView(code);
    if (!view) {
      return callback({ success: false, error: 'Session not found' });
    }
    const session = gameManager.getSession(code);
    const player = session.players[socket.id];
    callback({
      success: true,
      session: view,
      card: player ? player.card : null,
    });
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    // Find and notify sessions this player was in
    const sessions = gameManager.getPlayerSessions(socket.id);
    for (const code of sessions) {
      const session = gameManager.getSession(code);
      if (session && session.players[socket.id]) {
        session.players[socket.id].connected = false;
        socket.to(code).emit('player_disconnected', {
          playerId: socket.id,
          playerName: session.players[socket.id].name,
          session: gameManager.getSessionView(code),
        });
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Bingo server running on port ${PORT}`);
});

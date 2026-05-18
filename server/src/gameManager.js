const { v4: uuidv4 } = require('uuid');

class GameManager {
  constructor() {
    // code -> session
    this.sessions = new Map();
    // socketId -> Set of codes
    this.playerSessions = new Map();
    // Periodically remove sessions older than 24 hours
    setInterval(() => this._cleanupSessions(), 60 * 60 * 1000);
  }

  _generateCode() {
    // 6-character alphanumeric code
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return this.sessions.has(code) ? this._generateCode() : code;
  }

  _shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  createSession(hostId, hostName, gridSize = 5) {
    const code = this._generateCode();
    const totalSquares = gridSize * gridSize;
    // Center is free space, so we need totalSquares - 1 submissions
    const threshold = totalSquares - 1;

    const session = {
      code,
      hostId,
      gridSize,
      threshold,
      phase: 'lobby', // lobby -> submitting -> playing -> finished
      squares: [],     // submitted square texts
      players: {},
      leaderboard: [],
      createdAt: Date.now(),
    };

    session.players[hostId] = {
      id: hostId,
      name: hostName,
      connected: true,
      card: null,
      marked: [],
      score: 0,
    };

    this.sessions.set(code, session);
    this._trackPlayer(hostId, code);

    // Auto-transition to submitting phase
    session.phase = 'submitting';

    return session;
  }

  joinSession(code, playerId, playerName) {
    const session = this.sessions.get(code);
    if (!session) {
      return { success: false, error: 'Session not found' };
    }
    if (session.phase === 'finished') {
      return { success: false, error: 'Game has already ended' };
    }

    // Allow rejoin
    if (session.players[playerId]) {
      session.players[playerId].connected = true;
      session.players[playerId].name = playerName;
    } else {
      session.players[playerId] = {
        id: playerId,
        name: playerName,
        connected: true,
        card: null,
        marked: [],
        score: 0,
      };
    }

    this._trackPlayer(playerId, code);
    return { success: true };
  }

  submitSquare(code, playerId, text) {
    const session = this.sessions.get(code);
    if (!session) return { success: false, error: 'Session not found' };
    if (session.phase !== 'submitting') return { success: false, error: 'Not accepting submissions' };
    if (!session.players[playerId]) return { success: false, error: 'Not in session' };

    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 100) {
      return { success: false, error: 'Square text must be 1-100 characters' };
    }

    // Prevent exact duplicates (case-insensitive)
    const lower = trimmed.toLowerCase();
    if (session.squares.some((s) => s.text.toLowerCase() === lower)) {
      return { success: false, error: 'Duplicate entry' };
    }

    session.squares.push({
      id: uuidv4(),
      text: trimmed,
      submittedBy: playerId,
      submitterName: session.players[playerId].name,
    });

    return { success: true };
  }

  getSquares(code) {
    const session = this.sessions.get(code);
    return session ? session.squares : [];
  }

  getSquareCount(code) {
    const session = this.sessions.get(code);
    return session ? session.squares.length : 0;
  }

  getThreshold(code) {
    const session = this.sessions.get(code);
    return session ? session.threshold : 0;
  }

  canStart(code) {
    const session = this.sessions.get(code);
    if (!session) return false;
    return session.squares.length >= session.threshold;
  }

  startGame(code, requesterId) {
    const session = this.sessions.get(code);
    if (!session) return { success: false, error: 'Session not found' };
    if (session.hostId !== requesterId) return { success: false, error: 'Only the host can start the game' };
    if (!this.canStart(code)) return { success: false, error: 'Not enough squares submitted' };

    session.phase = 'playing';

    // Generate a unique shuffled card for each player
    const squareTexts = session.squares.map((s) => s.text);
    for (const player of Object.values(session.players)) {
      const shuffled = this._shuffle(squareTexts).slice(0, session.threshold);
      const center = Math.floor((session.gridSize * session.gridSize) / 2);
      // Insert FREE space in the center
      shuffled.splice(center, 0, 'FREE');
      player.card = shuffled;
      player.marked = new Array(session.gridSize * session.gridSize).fill(false);
      // Auto-mark the FREE space
      player.marked[center] = true;
    }

    return { success: true };
  }

  markSquare(code, playerId, index) {
    const session = this.sessions.get(code);
    if (!session) return { success: false, error: 'Session not found' };
    if (session.phase !== 'playing') return { success: false, error: 'Game not in progress' };

    const player = session.players[playerId];
    if (!player) return { success: false, error: 'Not in session' };
    if (index < 0 || index >= player.marked.length) return { success: false, error: 'Invalid square' };

    const center = Math.floor((session.gridSize * session.gridSize) / 2);
    if (index === center) return { success: false, error: 'Cannot mark the FREE space' };

    // Toggle the mark
    player.marked[index] = !player.marked[index];

    // Check for bingo
    const bingo = this._checkBingo(player.marked, session.gridSize);

    return {
      success: true,
      marked: player.marked,
      bingo: bingo.hasBingo,
      winLine: bingo.winLine,
    };
  }

  _checkBingo(marked, gridSize) {
    // Check rows
    for (let row = 0; row < gridSize; row++) {
      const line = [];
      let complete = true;
      for (let col = 0; col < gridSize; col++) {
        const idx = row * gridSize + col;
        line.push(idx);
        if (!marked[idx]) { complete = false; break; }
      }
      if (complete) return { hasBingo: true, winLine: line };
    }

    // Check columns
    for (let col = 0; col < gridSize; col++) {
      const line = [];
      let complete = true;
      for (let row = 0; row < gridSize; row++) {
        const idx = row * gridSize + col;
        line.push(idx);
        if (!marked[idx]) { complete = false; break; }
      }
      if (complete) return { hasBingo: true, winLine: line };
    }

    // Check diagonal top-left to bottom-right
    {
      const line = [];
      let complete = true;
      for (let i = 0; i < gridSize; i++) {
        const idx = i * gridSize + i;
        line.push(idx);
        if (!marked[idx]) { complete = false; break; }
      }
      if (complete) return { hasBingo: true, winLine: line };
    }

    // Check diagonal top-right to bottom-left
    {
      const line = [];
      let complete = true;
      for (let i = 0; i < gridSize; i++) {
        const idx = i * gridSize + (gridSize - 1 - i);
        line.push(idx);
        if (!marked[idx]) { complete = false; break; }
      }
      if (complete) return { hasBingo: true, winLine: line };
    }

    return { hasBingo: false, winLine: null };
  }

  recordWin(code, playerId) {
    const session = this.sessions.get(code);
    if (!session) return;

    const player = session.players[playerId];
    if (!player) return;

    player.score += 1;

    // Update leaderboard
    session.leaderboard = Object.values(session.players)
      .map((p) => ({ id: p.id, name: p.name, score: p.score }))
      .sort((a, b) => b.score - a.score);
  }

  newRound(code, requesterId) {
    const session = this.sessions.get(code);
    if (!session) return { success: false, error: 'Session not found' };
    if (session.hostId !== requesterId) return { success: false, error: 'Only the host can start a new round' };

    session.phase = 'playing';

    // Re-shuffle cards for all players
    const squareTexts = session.squares.map((s) => s.text);
    for (const player of Object.values(session.players)) {
      const shuffled = this._shuffle(squareTexts).slice(0, session.threshold);
      const center = Math.floor((session.gridSize * session.gridSize) / 2);
      shuffled.splice(center, 0, 'FREE');
      player.card = shuffled;
      player.marked = new Array(session.gridSize * session.gridSize).fill(false);
      player.marked[center] = true;
    }

    return { success: true };
  }

  getLeaderboard(code) {
    const session = this.sessions.get(code);
    if (!session) return [];
    return Object.values(session.players)
      .map((p) => ({ id: p.id, name: p.name, score: p.score }))
      .sort((a, b) => b.score - a.score);
  }

  getSession(code) {
    return this.sessions.get(code);
  }

  getSessionView(code) {
    const session = this.sessions.get(code);
    if (!session) return null;

    return {
      code: session.code,
      hostId: session.hostId,
      gridSize: session.gridSize,
      phase: session.phase,
      threshold: session.threshold,
      squareCount: session.squares.length,
      players: Object.values(session.players).map((p) => ({
        id: p.id,
        name: p.name,
        connected: p.connected,
        score: p.score,
      })),
      canStart: session.squares.length >= session.threshold,
    };
  }

  getPlayerSessions(playerId) {
    return this.playerSessions.get(playerId) || new Set();
  }

  _trackPlayer(playerId, code) {
    if (!this.playerSessions.has(playerId)) {
      this.playerSessions.set(playerId, new Set());
    }
    this.playerSessions.get(playerId).add(code);
  }

  _cleanupSessions() {
    const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
    const now = Date.now();
    for (const [code, session] of this.sessions) {
      if (now - session.createdAt > TTL_MS) {
        for (const playerId of Object.keys(session.players)) {
          const codes = this.playerSessions.get(playerId);
          if (codes) {
            codes.delete(code);
            if (codes.size === 0) this.playerSessions.delete(playerId);
          }
        }
        this.sessions.delete(code);
      }
    }
  }
}

module.exports = { GameManager };

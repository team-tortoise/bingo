# 🎯 Bingo — Custom Multiplayer Bingo Game

A mobile app where a group of friends can create custom bingo cards by submitting things that could happen, then play together in real time.

## How It Works

1. **Create or Join** — One player creates a game session and shares the 6-character code. Others join using the code.
2. **Submit Squares** — Everyone submits potential bingo squares ("Boss says synergy", "Someone's dog barks", etc.). A progress bar shows how many are needed.
3. **Play!** — Once enough squares are submitted (24 for a 5×5 grid + free center), the host starts the game. Each player gets a uniquely shuffled card.
4. **Mark & Win** — Tap squares as they happen. First to complete a row, column, or diagonal wins!
5. **Leaderboard** — Scores persist across rounds. The host can start new rounds with reshuffled cards.

## Project Structure

```
Bingo/
├── server/          # Node.js backend (Express + Socket.IO)
│   ├── src/
│   │   ├── index.js        # Server entry point & socket handlers
│   │   └── gameManager.js  # Game state & logic
│   └── package.json
│
├── app/             # React Native mobile app (Expo)
│   ├── src/
│   │   ├── screens/
│   │   │   ├── HomeScreen.js       # Create/join game
│   │   │   ├── LobbyScreen.js      # View players, share code
│   │   │   ├── SubmitScreen.js     # Submit bingo squares
│   │   │   ├── GameScreen.js       # The bingo card + gameplay
│   │   │   └── LeaderboardScreen.js
│   │   ├── services/
│   │   │   └── socket.js          # Socket.IO client service
│   │   └── styles/
│   │       └── theme.js           # Colors & shared styles
│   ├── App.js
│   └── package.json
│
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+
- Expo CLI (`npm install -g expo-cli`) or use `npx expo`
- Expo Go app on your phone (for testing on device)

### 1. Start the Server

```bash
cd server
npm install
npm run dev
```

The server runs on `http://localhost:3000`.

### 2. Start the App

```bash
cd app
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or Camera (iOS).

### Connecting from a Device

Edit `app/src/services/socket.js` and change `SERVER_URL` to your computer's local IP:

```js
const SERVER_URL = 'http://192.168.1.XXX:3000';
```

Find your IP with `ipconfig` (Windows) or `ifconfig` (Mac/Linux).

## Game Configuration

- **Grid Size**: Default 5×5 (configurable when creating a session)
- **Threshold**: `gridSize² - 1` squares needed (24 for 5×5, center is FREE)
- **Scoring**: +1 point per BINGO win, tracked across rounds

## Tech Stack

- **Frontend**: React Native + Expo
- **Backend**: Node.js + Express + Socket.IO
- **Real-time**: WebSocket-based communication
- **State**: In-memory (server-side game state)

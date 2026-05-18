import { io } from 'socket.io-client';

// Update SERVER_IP to your dev machine's LAN IP when testing on a physical device.
// On an emulator/simulator 'localhost' works fine; on a real device use e.g. '192.168.1.50'.
const SERVER_IP = 'localhost'; // <-- change for physical device testing
const SERVER_URL = `http://${SERVER_IP}:3000`;

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (this.socket?.connected) return this.socket;
    this.socket = io(SERVER_URL, {
      autoConnect: true,
    });
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket() {
    if (!this.socket) {
      return this.connect();
    }
    return this.socket;
  }

  emit(event, data, timeoutMs = 10000) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        resolve({ success: false, error: 'Request timed out. Check your connection.' });
      }, timeoutMs);

      this.getSocket().emit(event, data, (response) => {
        clearTimeout(timer);
        resolve(response);
      });
    });
  }

  on(event, callback) {
    this.getSocket().on(event, callback);
  }

  off(event, callback) {
    this.getSocket().off(event, callback);
  }
}

export default new SocketService();

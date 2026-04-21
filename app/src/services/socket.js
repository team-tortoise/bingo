import { io } from 'socket.io-client';

// Change this to your server's IP/URL when running on a device
const SERVER_URL = 'http://localhost:3000';

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (this.socket?.connected) return this.socket;
    this.socket = io(SERVER_URL, {
      transports: ['websocket'],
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

  emit(event, data) {
    return new Promise((resolve) => {
      this.getSocket().emit(event, data, (response) => {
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

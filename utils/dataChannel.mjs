'use client'
import Peer from 'peerjs';

/**
 * PeerJS Data Channel Manager
 * Replaces Socket.io with peer-to-peer data channels for real-time communication
 * 
 * Message Protocol:
 * { type: 'chat'|'playSync'|'score'|'memberJoin'|'memberLeave'|'requestSync'|'ownerTransfer'|'songChange', payload: {...} }
 */

export class DataChannelManager {
  constructor(roomId, guestName, callbacks) {
    this.roomId = roomId;
    this.guestName = guestName;
    this.callbacks = callbacks; // { onMemberJoin, onMemberLeave, onChat, onPlaySync, onScore, onSongChange, onOwnerTransfer, onError, onReady }
    this.peer = null;
    this.peerId = null;
    this.connections = new Map(); // peerId -> { conn, user, isOwner }
    this.members = new Map(); // peerId -> { user, score, playback }
    this.isOwner = false;
    this.ownerId = null;
    this.pendingCalls = [];
    this.localStream = null;
    this.mediaConnections = new Map(); // peerId -> MediaConnection
  }

  /**
   * Generate a unique peer ID for this room
   */
  generatePeerId() {
    const randomSuffix = Math.random().toString(36).slice(2, 8);
    return `${this.roomId}_${this.guestName}_${randomSuffix}`;
  }

  /**
   * Initialize the peer connection
   */
  async init() {
    return new Promise((resolve, reject) => {
      this.peerId = this.generatePeerId();
      
      this.peer = new Peer(this.peerId, {
        debug: 1
      });

      this.peer.on('open', (id) => {
        console.log('Peer connected with ID:', id);
        // First to join becomes owner
        this.isOwner = true;
        this.ownerId = id;
        this.members.set(id, { user: this.guestName, score: 0, playback: '00:00', isOwner: true });
        
        if (this.callbacks.onReady) {
          this.callbacks.onReady({
            id: this.peerId,
            user: this.guestName,
            owner: this.isOwner
          });
        }
        resolve(this.peerId);
      });

      this.peer.on('connection', (conn) => {
        this.handleIncomingConnection(conn);
      });

      this.peer.on('call', (call) => {
        this.handleIncomingCall(call);
      });

      this.peer.on('error', (err) => {
        console.error('Peer error:', err);
        if (err.type === 'peer-unavailable') {
          // This is expected when trying to connect to non-existent peers
          return;
        }
        if (this.callbacks.onError) {
          this.callbacks.onError(err.message || 'Peer connection error');
        }
        reject(err);
      });

      this.peer.on('disconnected', () => {
        console.log('Peer disconnected, attempting reconnect...');
        this.peer.reconnect();
      });
    });
  }

  /**
   * Try to join an existing room by connecting to known peer IDs
   * Since we don't have a server, we'll use a discovery mechanism via PeerJS
   */
  async joinRoom(existingPeerId = null) {
    if (existingPeerId) {
      try {
        await this.connectToPeer(existingPeerId);
      } catch (err) {
        console.log('Could not connect to specified peer:', err);
      }
    }
  }

  /**
   * Connect to another peer in the room
   */
  async connectToPeer(peerId) {
    return new Promise((resolve, reject) => {
      if (this.connections.has(peerId) || peerId === this.peerId) {
        resolve();
        return;
      }

      const conn = this.peer.connect(peerId, {
        reliable: true,
        metadata: { user: this.guestName, roomId: this.roomId }
      });

      conn.on('open', () => {
        console.log('Connected to peer:', peerId);
        this.setupConnection(conn);
        
        // Send join message
        this.sendToPeer(peerId, {
          type: 'memberJoin',
          payload: { user: this.guestName, peerId: this.peerId }
        });
        
        // Request current state from this peer
        this.sendToPeer(peerId, {
          type: 'requestSync',
          payload: { peerId: this.peerId }
        });
        
        resolve();
      });

      conn.on('error', (err) => {
        console.error('Connection error to peer:', peerId, err);
        reject(err);
      });

      // Timeout for connection
      setTimeout(() => {
        if (!this.connections.has(peerId)) {
          reject(new Error('Connection timeout'));
        }
      }, 10000);
    });
  }

  /**
   * Handle incoming data connection
   */
  handleIncomingConnection(conn) {
    conn.on('open', () => {
      console.log('Incoming connection from:', conn.peer);
      this.setupConnection(conn);
      
      // If we're the owner, we're no longer alone - the new peer is not owner
      // Send them the current state
      if (this.isOwner) {
        this.sendToPeer(conn.peer, {
          type: 'ownerTransfer',
          payload: { ownerId: this.peerId, isOwner: false }
        });
      }
    });
  }

  /**
   * Setup connection event handlers
   */
  setupConnection(conn) {
    const peerId = conn.peer;
    const metadata = conn.metadata || {};
    
    this.connections.set(peerId, { conn, user: metadata.user || 'Unknown' });
    this.members.set(peerId, { user: metadata.user || 'Unknown', score: 0, playback: '00:00', isOwner: false });

    conn.on('data', (data) => {
      this.handleMessage(peerId, data);
    });

    conn.on('close', () => {
      this.handlePeerDisconnect(peerId);
    });

    conn.on('error', (err) => {
      console.error('Connection error:', err);
      this.handlePeerDisconnect(peerId);
    });
  }

  /**
   * Handle incoming messages
   */
  handleMessage(fromPeerId, message) {
    const { type, payload } = message;
    
    switch (type) {
      case 'memberJoin':
        this.members.set(payload.peerId, { user: payload.user, score: 0, playback: '00:00', isOwner: false });
        if (this.connections.has(fromPeerId)) {
          this.connections.get(fromPeerId).user = payload.user;
        }
        if (this.callbacks.onMemberJoin) {
          this.callbacks.onMemberJoin(payload);
        }
        // Share member list with new peer
        this.sendToPeer(fromPeerId, {
          type: 'memberList',
          payload: { members: this.getMemberList() }
        });
        // Broadcast to others
        this.broadcastExcept(fromPeerId, {
          type: 'memberJoin',
          payload: { user: payload.user, peerId: payload.peerId }
        });
        break;

      case 'memberList':
        payload.members.forEach(member => {
          if (!this.members.has(member.id)) {
            this.members.set(member.id, { user: member.user, score: member.score || 0, playback: member.playback || '00:00', isOwner: member.owner });
          }
          // Try to connect to peers we don't know
          if (member.id !== this.peerId && !this.connections.has(member.id)) {
            this.connectToPeer(member.id).catch(() => {});
          }
        });
        if (this.callbacks.onMemberJoin) {
          this.callbacks.onMemberJoin({ memberList: payload.members });
        }
        break;

      case 'memberLeave':
        this.handlePeerDisconnect(payload.peerId);
        break;

      case 'chat':
        if (this.callbacks.onChat) {
          this.callbacks.onChat(payload);
        }
        break;

      case 'playSync':
        if (this.callbacks.onPlaySync) {
          this.callbacks.onPlaySync(payload);
        }
        break;

      case 'score':
        this.members.set(fromPeerId, { 
          ...this.members.get(fromPeerId), 
          score: payload.score, 
          playback: payload.playback 
        });
        if (this.callbacks.onScore) {
          this.callbacks.onScore({ ...payload, peerId: fromPeerId });
        }
        break;

      case 'songChange':
        if (this.callbacks.onSongChange) {
          this.callbacks.onSongChange(payload);
        }
        break;

      case 'requestSync':
        // Someone is asking for current playback state
        if (this.isOwner && this.callbacks.onSyncRequest) {
          this.callbacks.onSyncRequest(payload.peerId);
        }
        break;

      case 'syncResponse':
        // Owner is sending us the current state
        if (this.callbacks.onPlaySync) {
          this.callbacks.onPlaySync(payload);
        }
        break;

      case 'ownerTransfer':
        if (payload.ownerId) {
          this.ownerId = payload.ownerId;
          this.isOwner = payload.ownerId === this.peerId;
          
          // Update member owner status
          this.members.forEach((member, id) => {
            member.isOwner = id === payload.ownerId;
          });
          
          if (this.callbacks.onOwnerTransfer) {
            this.callbacks.onOwnerTransfer({ ownerId: payload.ownerId, isOwner: this.isOwner });
          }
        }
        break;

      case 'togglePlay':
        if (this.callbacks.onPlaySync) {
          this.callbacks.onPlaySync({ playing: payload.playing });
        }
        break;

      default:
        console.log('Unknown message type:', type);
    }
  }

  /**
   * Handle peer disconnection
   */
  handlePeerDisconnect(peerId) {
    const member = this.members.get(peerId);
    const wasOwner = member?.isOwner;
    
    this.connections.delete(peerId);
    this.members.delete(peerId);
    this.mediaConnections.delete(peerId);

    if (this.callbacks.onMemberLeave && member) {
      this.callbacks.onMemberLeave({ user: member.user, peerId });
    }

    // If owner left, transfer ownership to lowest peer ID (first alphabetically)
    if (wasOwner && this.members.size > 0) {
      const sortedPeerIds = Array.from(this.members.keys()).sort();
      const newOwnerId = sortedPeerIds[0];
      
      this.ownerId = newOwnerId;
      this.isOwner = newOwnerId === this.peerId;
      
      // Update member status
      this.members.forEach((member, id) => {
        member.isOwner = id === newOwnerId;
      });
      
      // Broadcast new owner
      this.broadcast({
        type: 'ownerTransfer',
        payload: { ownerId: newOwnerId }
      });
      
      if (this.callbacks.onOwnerTransfer) {
        this.callbacks.onOwnerTransfer({ ownerId: newOwnerId, isOwner: this.isOwner });
      }
    }
  }

  /**
   * Send message to a specific peer
   */
  sendToPeer(peerId, message) {
    const connection = this.connections.get(peerId);
    if (connection && connection.conn.open) {
      connection.conn.send(message);
    }
  }

  /**
   * Broadcast message to all connected peers
   */
  broadcast(message) {
    this.connections.forEach((connection, peerId) => {
      if (connection.conn.open) {
        connection.conn.send(message);
      }
    });
  }

  /**
   * Broadcast to all except one peer
   */
  broadcastExcept(excludePeerId, message) {
    this.connections.forEach((connection, peerId) => {
      if (peerId !== excludePeerId && connection.conn.open) {
        connection.conn.send(message);
      }
    });
  }

  /**
   * Send chat message
   */
  sendChat(content) {
    const message = {
      type: 'chat',
      payload: { user: this.guestName, content, timestamp: Date.now() }
    };
    this.broadcast(message);
    // Also trigger local callback
    if (this.callbacks.onChat) {
      this.callbacks.onChat(message.payload);
    }
  }

  /**
   * Send score update
   */
  sendScore(score, playback) {
    const message = {
      type: 'score',
      payload: { user: this.guestName, score, playback }
    };
    // Update local member
    if (this.members.has(this.peerId)) {
      this.members.get(this.peerId).score = score;
      this.members.get(this.peerId).playback = playback;
    }
    this.broadcast(message);
  }

  /**
   * Send play/pause toggle (owner only)
   */
  togglePlay(playing) {
    if (!this.isOwner) return false;
    
    this.broadcast({
      type: 'togglePlay',
      payload: { playing }
    });
    return true;
  }

  /**
   * Send sync response to a specific peer (owner only)
   */
  sendSyncResponse(peerId, time, playing, song) {
    this.sendToPeer(peerId, {
      type: 'syncResponse',
      payload: { time, playing, song }
    });
  }

  /**
   * Send song change (owner only)
   */
  sendSongChange(songLocation) {
    if (!this.isOwner) return false;
    
    this.broadcast({
      type: 'songChange',
      payload: { song: songLocation }
    });
    return true;
  }

  /**
   * Set local stream for video calls
   */
  setLocalStream(stream) {
    this.localStream = stream;
    // Process pending calls
    this.pendingCalls.forEach(call => this.answerCall(call));
    this.pendingCalls = [];
    
    // Call all existing peers
    this.connections.forEach((connection, peerId) => {
      this.callPeer(peerId);
    });
  }

  /**
   * Call a peer with video
   */
  callPeer(peerId) {
    if (!this.localStream || !this.peer) return;
    
    const call = this.peer.call(peerId, this.localStream, {
      metadata: { user: this.guestName }
    });
    
    call.on('stream', (remoteStream) => {
      const member = this.members.get(peerId);
      if (this.callbacks.onStream) {
        this.callbacks.onStream({ peerId, user: member?.user || 'Unknown', stream: remoteStream });
      }
    });
    
    this.mediaConnections.set(peerId, call);
  }

  /**
   * Handle incoming call
   */
  handleIncomingCall(call) {
    if (!this.localStream) {
      this.pendingCalls.push(call);
      return;
    }
    this.answerCall(call);
  }

  /**
   * Answer a call
   */
  answerCall(call) {
    call.answer(this.localStream);
    
    call.on('stream', (remoteStream) => {
      const peerId = call.peer;
      const metadata = call.metadata || {};
      const member = this.members.get(peerId);
      
      if (this.callbacks.onStream) {
        this.callbacks.onStream({ 
          peerId, 
          user: metadata.user || member?.user || 'Unknown', 
          stream: remoteStream 
        });
      }
    });
    
    this.mediaConnections.set(call.peer, call);
  }

  /**
   * Get list of members
   */
  getMemberList() {
    return Array.from(this.members.entries()).map(([id, member]) => ({
      id,
      user: member.user,
      owner: member.isOwner,
      score: member.score,
      playback: member.playback
    }));
  }

  /**
   * Request time sync from owner
   */
  requestTimeSync() {
    if (this.isOwner) return;
    
    this.broadcast({
      type: 'requestSync',
      payload: { peerId: this.peerId }
    });
  }

  /**
   * Cleanup and disconnect
   */
  destroy() {
    this.broadcast({
      type: 'memberLeave',
      payload: { user: this.guestName, peerId: this.peerId }
    });
    
    this.connections.forEach((connection) => {
      connection.conn.close();
    });
    
    this.mediaConnections.forEach((call) => {
      call.close();
    });
    
    if (this.peer) {
      this.peer.destroy();
    }
    
    this.connections.clear();
    this.members.clear();
    this.mediaConnections.clear();
  }
}

/**
 * Generate a random guest name
 */
export function generateGuestName() {
  const adjectives = ['Happy', 'Singing', 'Dancing', 'Melodic', 'Harmonic', 'Rhythmic', 'Groovy', 'Jazzy'];
  const nouns = ['Singer', 'Star', 'Voice', 'Melody', 'Tune', 'Beat', 'Note', 'Harmony'];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 1000);
  return `${adj}${noun}${num}`;
}

/**
 * Generate a room ID (UUID-like)
 */
export function generateRoomId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Get or create guest name from localStorage
 */
export function getGuestName() {
  if (typeof window === 'undefined') return generateGuestName();
  
  let name = localStorage.getItem('guestName');
  if (!name) {
    name = generateGuestName();
    localStorage.setItem('guestName', name);
  }
  return name;
}

/**
 * Set guest name in localStorage
 */
export function setGuestName(name) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('guestName', name);
}

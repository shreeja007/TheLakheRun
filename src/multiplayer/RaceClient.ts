import type { RivalSnapshot } from './RivalPose';

export const RACE_COURSE = 'friend-race-v1';
export interface RacePlayer {
  id: string;
  ready: boolean;
  distance: number;
  finished: boolean;
  started: boolean;
  crossedFinish?: boolean;
  finishTime?: number;
  hearts?: number;
}
export interface RaceRoom {
  type: 'room';
  code: string;
  phase: 'LOBBY' | 'PREPARING' | 'COUNTDOWN' | 'RUNNING' | 'RESULT';
  round: number;
  seed: number;
  course: string;
  startAt: number;
  serverNow: number;
  winner: string | null;
  reason: string;
  players: RacePlayer[];
}
type ServerMessage = RaceRoom | RivalSnapshot | { type: 'cancelled'; reason: string } | { type: 'error'; message: string };

/** Same-origin private-room transport. No identity or scores persist on the server. */
export class RaceClient {
  public id = '';
  private socket?: WebSocket;
  private connecting?: Promise<void>;
  private heartbeat?: number;
  private sentAt = 0;
  private offset = 0;
  public lastReceived = 0;
  public onMessage: (message: ServerMessage) => void = () => {};
  public onDisconnect: (message: string) => void = () => {};

  public serverTime(): number { return Date.now() + this.offset; }

  public connect(): Promise<void> {
    if (this.socket?.readyState === WebSocket.OPEN && this.id) return Promise.resolve();
    if (this.connecting) return this.connecting;
    this.id = '';
    const wsProto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = typeof document !== 'undefined'
      ? new URL('/race/ws', location.href)
      : new URL('/race/ws', location.href);
    wsUrl.protocol = wsProto;
    // A link must never redirect a player's connection to another server, so only dev builds allow it.
    const customWs = import.meta.env.DEV
      ? ((window as any).__RACE_WS_URL__ || new URLSearchParams(location.search).get('race_ws'))
      : undefined;
    const socketUrl = customWs || wsUrl.href;
    const socket = new WebSocket(socketUrl);
    this.socket = socket;
    this.connecting = new Promise<void>((resolve, reject) => {
      let failure = 'Cannot reach the race service. Try again when connected, or return to solo play.';
      const timeout = window.setTimeout(() => { reject(new Error(failure)); this.disconnect(); }, 6000);
      socket.onopen = () => {
        this.sentAt = performance.now();
        this.send({ type: 'hello', protocol: 1, course: RACE_COURSE, buildId: __RACE_BUILD__ });
      };
      socket.onmessage = event => {
        if (this.socket !== socket) return;
        this.lastReceived = performance.now();
        let message;
        try { message = JSON.parse(event.data); } catch { socket.close(); return; }
        if (message.type === 'hello' || message.type === 'pong') {
          const rtt = performance.now() - this.sentAt;
          this.offset = message.serverNow + Math.min(rtt, 1000) / 2 - Date.now();
          if (message.type === 'hello') {
            this.id = message.id;
            clearTimeout(timeout);
            // R2-06: after the handshake a close means the connection dropped, not that the service is unreachable.
            failure = 'The race connection was lost. No winner was awarded. Try a new race or return to solo play.';
            this.heartbeat = window.setInterval(() => {
              this.sentAt = performance.now(); this.send({ type: 'ping' });
            }, 1000);
            resolve();
          }
        } else if (['room', 'rival', 'cancelled', 'error'].includes(message.type)) {
          if (message.type === 'error') { failure = message.message; if (!this.id) reject(new Error(failure)); }
          this.onMessage(message);
        }
      };
      socket.onerror = () => { /* close gives one actionable error, including handshake failures. */ };
      socket.onclose = () => {
        clearTimeout(timeout);
        if (this.socket !== socket) return;
        this.disconnect(); reject(new Error(failure)); this.onDisconnect(failure);
      };
    }).finally(() => { this.connecting = undefined; });
    return this.connecting;
  }

  public send(message: object): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  public disconnect(): void {
    const socket = this.socket;
    this.socket = undefined;
    this.id = '';
    if (this.heartbeat !== undefined) clearInterval(this.heartbeat);
    this.heartbeat = undefined;
    socket?.close();
  }
}

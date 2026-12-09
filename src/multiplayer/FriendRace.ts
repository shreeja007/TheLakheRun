import type { GameManager } from '../game/GameManager';
import type { InputAction } from '../types';
import type { Application, Entity } from 'playcanvas';
import { RaceClient, type RaceRoom } from './RaceClient';
import { RivalGhost } from './RivalGhost';
import { RACE_TOTAL_DISTANCE } from '../game/Difficulty';
import './race.css';

const metres = (distance: number): string => `${(Math.round(distance * 10) / 10).toFixed(1)} m`;
const heartsText = (hearts: number): string => {
  const n = Math.max(0, Math.min(3, Math.round(hearts)));
  return '♥'.repeat(n) + '♡'.repeat(3 - n);
};
const finishLabel = `${RACE_TOTAL_DISTANCE.toLocaleString('en-US')} m`;
const raceRules = `First to the ${finishLabel} finish line wins! You have 3 hearts: hits 1–2 stumble with a brief slowdown; caught on your 3rd hit and you watch your friend sprint to the finish. If both get caught, the greater distance wins (ties to 0.1 m).`;

/** Two independent guardian challenges, coordinated as one private distance race. */
export class FriendRace {
  private client = new RaceClient();
  private room?: RaceRoom;
  private dialog: HTMLDialogElement;
  private hud: HTMLElement;
  private busy = false;
  private preparedRound = 0;
  private startedRound = 0;
  private finishedRound = 0;
  private lastProgress = 0;
  private timer: number;
  private returnFocus?: HTMLElement;
  private localNotice = '';
  private lastPhase = '';
  private ghost: RivalGhost;

  constructor(private game: GameManager, app: Application, camera: Entity) {
    this.ghost = new RivalGhost(app, camera, game.getPlayer());
    this.dialog = document.createElement('dialog');
    this.dialog.id = 'race-dialog';
    this.dialog.setAttribute('aria-labelledby', 'race-title');
    this.dialog.innerHTML = `
      <div class="race-heading"><p class="race-eyebrow">LAKHEY RUN / FRIEND RACE</p><span class="race-tag">2 PLAYERS</span></div>
      <h2 id="race-title">A little friendly rivalry.</h2>
      <p id="race-description">Same course. Your own guardian chase. ${raceRules}</p>
      <div id="race-entry">
        <button id="race-create" class="race-primary" type="button">Create a race <span aria-hidden="true">↗</span></button>
        <div class="race-divider"><span>or join your friend</span></div>
        <form id="race-join-form"><label for="race-code-input">Room code</label><div class="race-join-row">
          <input id="race-code-input" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="6" placeholder="ABC234" aria-describedby="race-status" required pattern="[A-HJ-NP-Za-hj-np-z2-9]{6}" />
          <button id="race-join" class="race-secondary" type="submit">Join race</button>
        </div></form>
      </div>
      <div id="race-room" hidden>
        <div class="race-invite"><div><span class="race-eyebrow">PRIVATE ROOM</span><strong id="race-room-code"></strong></div><button id="race-copy" class="race-secondary" type="button">Copy invite</button></div>
        <label id="race-link-label" for="race-link">Invite link</label><input id="race-link" readonly />
        <div class="race-seats"><div class="race-seat"><span>YOU</span><strong id="race-you-status">Not ready</strong><b id="race-you-distance">0.0 m</b></div><div class="race-seat"><span>FRIEND</span><strong id="race-friend-status">Waiting to join</strong><b id="race-friend-distance">—</b></div></div>
        <p id="race-countdown" hidden aria-live="polite"></p>
        <button id="race-ready" class="race-primary" type="button">Ready to race</button>
        <p class="race-controls">← → move · ↑ jump · ↓ slide<br>On a phone, swipe in the same directions.</p>
        <p class="race-fairness">Keep both games visible. Leaving, pausing or losing connection ends the race without a winner. Races last up to 5 minutes.</p>
      </div>
      <p id="race-status" role="status" aria-live="polite"></p>
      <button id="race-back" class="race-back" type="button">Back to solo</button>`;
    document.body.append(this.dialog);
    this.hud = document.createElement('section');
    this.hud.id = 'race-hud'; this.hud.hidden = true;
    this.hud.setAttribute('aria-label', 'Friend race progress');
    this.hud.innerHTML = `<div class="race-hud-top"><span id="race-live-label">FRIEND RACE · ${RACE_TOTAL_DISTANCE}m</span><button id="race-leave" type="button">Leave race</button></div><div class="race-progress-row"><div class="race-stat"><span>You</span><b id="race-live-you">0 m</b><span id="race-hearts-you" class="race-hearts" aria-label="Your hearts">♥♥♥</span></div><div class="race-stat"><span>Friend</span><b id="race-live-friend">0 m</b><span id="race-hearts-friend" class="race-hearts" aria-label="Friend hearts">♥♥♥</span></div></div><div class="race-track" aria-hidden="true"><i id="race-dot-you"></i><i id="race-dot-friend"></i><span class="race-track-flag">🏁</span></div><p id="race-live-status" role="status"></p>`;
    document.body.append(this.hud);
    const raceButton = document.getElementById('btn-friend-race');
    const raceStaticNote = document.getElementById('race-static-note');
    raceButton?.addEventListener('click', () => this.open());
    // Static hosting has no race server: keep the home button hidden and explain availability in Settings.
    const healthUrl = typeof document !== 'undefined'
      ? new URL('/race/health', location.href).href
      : '/race/health';
    fetch(healthUrl, { cache: 'no-store' })
      .then(response => (response.ok ? response.json() : null))
      .then(health => {
        if (raceButton && health?.ok === true) {
          raceButton.hidden = false;
          if (raceStaticNote) raceStaticNote.hidden = true;
        } else if (raceStaticNote) {
          raceStaticNote.hidden = false;
        }
      })
      .catch(() => { if (raceStaticNote) raceStaticNote.hidden = false; });
    this.codeInput.style.textTransform = 'uppercase';
    this.codeInput.addEventListener('input', () => {
      const start = this.codeInput.selectionStart;
      const end = this.codeInput.selectionEnd;
      const upper = this.codeInput.value.toUpperCase();
      if (this.codeInput.value !== upper) {
        this.codeInput.value = upper;
        if (start !== null && end !== null) this.codeInput.setSelectionRange(start, end);
      }
    });
    this.el('race-create').addEventListener('click', () => { void this.enter(); });
    this.el('race-join-form').addEventListener('submit', event => {
      event.preventDefault(); void this.enter(this.codeInput.value.trim().toUpperCase());
    });
    this.el('race-ready').addEventListener('click', () => {
      if (document.hidden || !this.room) return;
      this.game.unlockRaceAudio();
      this.client.send({ type: 'ready', ready: !this.me?.ready });
    });
    this.el('race-copy').addEventListener('click', () => { void this.copyLink(); });
    for (const id of ['race-back', 'race-leave']) this.el(id).addEventListener('click', () => this.leave());
    this.dialog.addEventListener('cancel', event => { event.preventDefault(); this.leave(); });
    this.client.onMessage = message => {
      if (message.type === 'room') this.receiveRoom(message);
      else if (message.type === 'rival') {
        if (this.room && message.round === this.room.round && message.playerId === this.friend?.id &&
          this.startedRound === this.room.round && ['COUNTDOWN', 'RUNNING'].includes(this.room.phase)) this.ghost.receive(message);
      }
      else if (message.type === 'cancelled') this.cancel(message.reason);
      else this.status(message.message);
    };
    this.client.onDisconnect = message => this.cancel(this.room
      ? 'Connection lost. This race has no winner. Rejoin a new room when connected.' : message);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.interrupt(); });
    window.addEventListener('pagehide', () => { this.client.send({ type: 'leave' }); this.client.disconnect(); });
    this.timer = window.setInterval(() => this.tick(), 50);
    window.addEventListener('pagehide', () => clearInterval(this.timer));
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      this.timer = window.setInterval(() => this.tick(), 50);
      if (this.room) this.cancel('Your previous room closed when you left this page. Create or join a new race.');
    });
    const invite = new URLSearchParams(location.search).get('race');
    if (invite) { this.codeInput.value = invite.slice(0, 6).toUpperCase(); this.open(); }
  }

  private el(id: string): HTMLElement { return document.getElementById(id)!; }
  private get codeInput(): HTMLInputElement { return this.el('race-code-input') as HTMLInputElement; }
  private get me() { return this.room?.players.find(p => p.id === this.client.id); }
  private get friend() { return this.room?.players.find(p => p.id !== this.client.id); }
  public isOpen(): boolean { return this.dialog.open; }
  public isActive(): boolean { return Boolean(this.room); }
  public updateGhost(dt = 1 / 60): void {
    const room = this.room;
    const canSpectate = Boolean(
      room && room.phase === 'RUNNING' && this.startedRound === room.round &&
      this.game.getState() === 'GAME_OVER' && !this.friend?.finished
    );
    if (canSpectate && !this.game.isSpectating()) {
      this.game.startSpectating();
    }
    const spectateCb = this.game.isSpectating()
      ? (x: number, y: number, distance: number) => this.game.updateSpectating(x, y, distance, dt)
      : undefined;
    this.ghost.update(this.client.serverTime(), this.game.getRunDistance(), spectateCb);
    if (room && this.startedRound === room.round && ['COUNTDOWN', 'RUNNING'].includes(room.phase)) {
      this.renderProgress();
    }
  }

  public allowAction(action: InputAction): boolean {
    if (!this.room) return !this.dialog.open;
    if (action === 'PAUSE' && ['PREPARING', 'COUNTDOWN', 'RUNNING'].includes(this.room.phase)) this.interrupt();
    return this.room?.phase === 'RUNNING' && this.startedRound === this.room.round &&
      this.finishedRound !== this.room.round && ['LEFT', 'RIGHT', 'JUMP', 'SLIDE', 'TEASE'].includes(action);
  }

  public open(): void {
    if (['RUNNING', 'CAUGHT'].includes(this.game.getState()) && !this.room) return;
    if (!this.dialog.open) {
      this.returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
      this.dialog.showModal();
    }
    this.render();
  }

  private status(text: string): void { this.el('race-status').textContent = text; }
  private async enter(code?: string): Promise<void> {
    if (this.busy || this.room) return;
    this.busy = true; this.localNotice = ''; this.status('Connecting…'); this.render();
    try {
      await this.client.connect();
      if (!this.dialog.open) return;
      this.client.send(code ? { type: 'join', code } : { type: 'create' });
    } catch (error) { this.status(error instanceof Error ? error.message : 'Could not connect. Try again.'); }
    finally { this.busy = false; this.render(); }
  }

  private receiveRoom(room: RaceRoom): void {
    this.room = room;
    document.body.dataset.raceActive = 'true';
    if (room.phase === 'PREPARING' && this.preparedRound !== room.round) {
      this.preparedRound = room.round; this.finishedRound = 0; this.startedRound = 0;
      this.game.prepareRace(room.seed);
      this.ghost.prepare();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (this.room?.phase === 'PREPARING' && this.room.round === room.round && !document.hidden) {
          this.client.send({ type: 'prepared', round: room.round });
        }
      }));
    }
    if (room.phase === 'RESULT' && this.lastPhase !== 'RESULT') {
      this.game.freezeRace();
      this.ghost.hide();
      this.open();
      requestAnimationFrame(() => this.el('race-ready').focus());
    }
    this.lastPhase = room.phase;
    this.render();
  }

  private tick(): void {
    const room = this.room;
    if (!room) return;
    if (performance.now() - this.client.lastReceived > 7000) {
      this.client.disconnect(); this.cancel('The connection stopped responding. No winner was awarded.'); return;
    }
    if (room.phase === 'COUNTDOWN' && this.startedRound !== room.round) {
      const remaining = room.startAt - this.client.serverTime();
      this.el('race-countdown').textContent = String(Math.max(1, Math.ceil(remaining / 1000)));
      if (remaining <= 0) {
        if (document.hidden || remaining < -1500) { this.interrupt(); return; }
        this.startedRound = room.round;
        this.lastProgress = 0;
        this.client.send({ type: 'started', round: room.round });
        this.game.startPreparedRace();
        this.ghost.start();
        this.dialog.close();
        this.el('application-canvas').focus();
        this.render();
      }
    }
    // Pose packets are capped at 10 Hz; the ghost interpolates every rendered frame.
    if (this.startedRound === room.round && ['COUNTDOWN', 'RUNNING'].includes(room.phase)) {
      const state = this.game.getState();
      const finished = state === 'CAUGHT' || state === 'GAME_OVER' || this.game.isRaceFinished();
      if (this.finishedRound !== room.round && (finished || performance.now() - this.lastProgress >= 100)) {
        const distance = this.game.getRunDistance();
        const crossedFinish = this.game.hasCrossedFinishLine();
        const finishTime = this.game.getFinishCrossingTime();
        this.client.send({ type: 'progress', round: room.round, distance, finished,
          crossedFinish, finishTime, boosted: this.game.isTeaseBoostActive(),
          hearts: this.game.getRaceHearts(),
          pose: this.game.getPlayer().getRacePose(), hasRig: this.game.getPlayer().hasRaceRig() });
        this.lastProgress = performance.now();
        if (finished) this.finishedRound = room.round;
      }
      this.renderProgress();
    }
  }

  public interrupt(): void {
    if (this.room?.phase === 'LOBBY' && this.me?.ready) this.client.send({ type: 'ready', ready: false });
    if (!this.room || !['PREPARING', 'COUNTDOWN', 'RUNNING'].includes(this.room.phase)) return;
    this.client.send({ type: 'abort', round: this.room.round });
    this.cancel('Race interrupted. Both games must stay visible and connected. No winner was awarded.');
  }

  private cancel(reason: string): void {
    this.ghost.hide();
    this.room = undefined; this.lastPhase = ''; this.preparedRound = 0;
    this.startedRound = 0; this.finishedRound = 0;
    this.game.leaveRace(); delete document.body.dataset.raceActive;
    this.hud.hidden = true; this.localNotice = reason;
    this.open(); this.status(reason);
  }

  private leave(): void {
    this.ghost.hide();
    this.client.send({ type: 'leave' }); this.client.disconnect();
    this.room = undefined; this.lastPhase = ''; this.preparedRound = 0;
    this.startedRound = 0; this.finishedRound = 0;
    this.game.leaveRace(); delete document.body.dataset.raceActive;
    this.hud.hidden = true; this.dialog.close(); this.localNotice = ''; this.status('');
    const url = new URL(location.href); url.searchParams.delete('race'); history.replaceState(null, '', url);
    this.returnFocus?.focus();
  }

  private inviteLink(): string {
    const url = new URL(location.href); url.search = ''; url.hash = '';
    url.searchParams.set('race', this.room!.code); return url.href;
  }

  private async copyLink(): Promise<void> {
    const input = this.el('race-link') as HTMLInputElement;
    input.focus(); input.select();
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(this.inviteLink()); this.status('Invite copied. Send it to your friend.');
    } catch { this.status('Select and copy the invite link above, or share the room code.'); }
  }

  private render(): void {
    const room = this.room;
    this.el('race-entry').hidden = Boolean(room);
    this.el('race-room').hidden = !room;
    (this.el('race-create') as HTMLButtonElement).disabled = this.busy;
    (this.el('race-join') as HTMLButtonElement).disabled = this.busy;
    this.hud.hidden = !room || !['COUNTDOWN', 'RUNNING'].includes(room.phase) || this.startedRound !== room.round;
    if (!room) {
      this.el('race-room-code').textContent = '';
      this.el('race-title').textContent = 'A little friendly rivalry.';
      this.el('race-description').textContent = `Same course. Your own guardian chase. ${raceRules}`;
      if (this.localNotice) this.status(this.localNotice);
      return;
    }
    const me = this.me, friend = this.friend;
    this.el('race-room-code').textContent = room.code;
    (this.el('race-link') as HTMLInputElement).value = this.inviteLink();
    const result = room.phase === 'RESULT';
    const isWinner = room.winner === this.client.id;
    const isTie = room.winner === null;
    this.el('race-title').textContent = result
      ? isTie
        ? 'Too close to call. A tie!'
        : isWinner
          ? room.reason?.includes('First to the finish') ? 'Victory at the finish line! You took the lead!' : 'You took the lead!'
          : room.reason?.includes('First to the finish') ? 'Your friend crossed first. Your friend takes this one.' : 'Your friend takes this one.'
      : room.phase === 'COUNTDOWN' ? 'Ready. Steady…' : room.phase === 'PREPARING' ? 'Getting the course ready…' : 'Your next rival: a friend.';
    this.el('race-description').textContent = result
      ? `${room.reason.replace('Farthest distance wins.', 'Neither runner reached the finish; the greater distance wins.')} Course: ${finishLabel}.`
      : `Share your room, then both choose Ready. ${raceRules}`;
    this.el('race-you-status').textContent = me?.ready ? 'Ready ✓' : result ? 'Finished' : 'Not ready';
    this.el('race-friend-status').textContent = !friend ? 'Waiting to join' : friend.ready ? 'Ready ✓' : result ? 'Finished' : 'Joined · not ready';
    this.el('race-you-distance').textContent = metres(me?.distance ?? 0);
    this.el('race-friend-distance').textContent = friend ? metres(friend.distance) : '—';
    this.el('race-countdown').hidden = room.phase !== 'COUNTDOWN';
    const button = this.el('race-ready') as HTMLButtonElement;
    button.hidden = !['LOBBY', 'RESULT'].includes(room.phase);
    button.disabled = !friend;
    button.textContent = me?.ready ? 'Ready ✓ · tap to cancel' : result ? 'Ready for a rematch' : 'Ready to race';
    this.el('race-copy').hidden = !['LOBBY', 'RESULT'].includes(room.phase);
    this.el('race-link').hidden = this.el('race-link-label').hidden = !['LOBBY', 'RESULT'].includes(room.phase);
    this.status(room.phase === 'LOBBY' ? friend ? 'Both players choose Ready to start.' : 'Waiting for your friend. Share the invite link or room code.'
      : room.phase === 'RESULT' ? me?.ready ? 'Waiting for your friend to choose rematch…' : 'Another round? Both players must choose rematch.'
      : room.phase === 'PREPARING' ? 'Preparing the same course on both devices…' : 'Keep this game visible. The race is about to start.');
    this.renderProgress();
  }

  private renderProgress(): void {
    const me = this.me, friend = this.friend;
    if (!this.room || !me) return;
    const distance = this.game.getRunDistance();
    const friendDist = friend?.distance ?? 0;
    this.el('race-live-you').textContent = `${distance.toFixed(0)} m`;
    this.el('race-live-friend').textContent = `${friendDist.toFixed(0)} m`;
    const myHearts = this.game.getRaceHearts();
    const friendHearts = friend?.hearts ?? 3;
    const myHeartsEl = this.el('race-hearts-you');
    const friendHeartsEl = this.el('race-hearts-friend');
    myHeartsEl.textContent = heartsText(myHearts);
    myHeartsEl.dataset.hearts = String(myHearts);
    friendHeartsEl.textContent = heartsText(friendHearts);
    friendHeartsEl.dataset.hearts = String(friendHearts);
    const scale = 1120; // Fixed 1,120m course
    this.el('race-dot-you').style.left = `${Math.min(96, (distance / scale) * 96)}%`;
    this.el('race-dot-friend').style.left = `${Math.min(96, (friendDist / scale) * 96)}%`;
    const diff = friendDist - distance;
    this.el('race-live-status').textContent = this.game.hasCrossedFinishLine()
      ? '🏆 You crossed the finish line! Victory!'
      : this.finishedRound === this.room.round
      ? (friend?.finished ? 'Waiting for race results…' : 'Out of hearts · watching friend sprint to 1,120m!')
      : (friend?.crossedFinish || friendDist >= scale)
      ? '🏁 Your friend crossed the finish line! Keep sprinting!'
      : friend?.finished
      ? (distance > friendDist
        ? `Friend out at ${metres(friendDist)} · you lead! Sprint to 1,120m!`
        : `Friend out at ${metres(friendDist)}. Pass them or reach 1,120m!`)
      : this.game.isTeaseBoostActive()
      ? '⚡ SPEED BURST ACTIVE! Surging ahead!'
      : distance >= 1000
      ? '🏁 FINAL STRETCH! Sprint for the finish line!'
      : Math.abs(diff) < 2.5
      ? 'Neck and neck · tease Lakhey to break away!'
      : diff > 0
      ? `Close the gap · friend ${Math.round(diff)} m ahead`
      : `Hold your lead · friend ${Math.round(-diff)} m behind`;
  }
}

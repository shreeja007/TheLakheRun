import type { GameManager } from '../game/GameManager';
import { STARTER_CHARM_COST, TUKU_SKINS, type TukuSkinId } from '../game/ProgressionManager';

/** Festival Bazaar & Field Guide dialog (local coin wallet, runner outfits, starter charm, hazard guide). */
export class BazaarPanel {
  private dialog = document.getElementById('bazaar-dialog') as HTMLDialogElement;
  private walletEl = document.getElementById('bazaar-wallet-val')!;
  private rankEl = document.getElementById('bazaar-rank-val')!;
  private charmBtn = document.getElementById('btn-buy-charm') as HTMLButtonElement;
  private charmOwnedEl = document.getElementById('bazaar-charm-owned')!;
  private skinsGrid = document.getElementById('bazaar-skins-grid')!;
  private missionsList = document.getElementById('bazaar-missions-list')!;
  private statusEl = document.getElementById('bazaar-status')!;

  constructor(private game: GameManager, private onEquipSkin: (skin: TukuSkinId) => void) {
    document.getElementById('btn-bazaar')?.addEventListener('click', () => this.open());
    document.getElementById('btn-gameover-bazaar')?.addEventListener('click', () => this.open());
    document.getElementById('bazaar-close')?.addEventListener('click', () => this.dialog.close());
    this.charmBtn?.addEventListener('click', () => {
      const res = this.game.getProgression().buyStarterShield();
      this.statusEl.textContent = res.ok
        ? 'Sel Roti Head-Start ready for your next solo run!'
        : res.reason || 'Cannot buy charm.';
      this.render();
    });
    this.render();
  }

  public isOpen(): boolean {
    return this.dialog?.open ?? false;
  }

  public open(): void {
    this.statusEl.textContent = 'Earn Brass Coins from runs & missions. Pure skill & festival style!';
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }

  public render(): void {
    const prog = this.game.getProgression();
    const wallet = prog.getWalletCoins();
    const unlocked = prog.getUnlockedSkins();
    const equipped = prog.getEquippedSkin();
    const charms = prog.getStarterShieldCount();

    if (this.walletEl) this.walletEl.textContent = `🪙 ${wallet}`;
    if (this.rankEl) this.rankEl.textContent = prog.getSoloRankTitle();
    if (this.charmOwnedEl) this.charmOwnedEl.textContent = `Carried: ${charms} / 3`;
    if (this.charmBtn) {
      this.charmBtn.textContent = charms >= 3 ? 'Max carried (3)' : `Buy Charm · 🪙 ${STARTER_CHARM_COST}`;
      this.charmBtn.disabled = charms >= 3 || wallet < STARTER_CHARM_COST;
    }

    if (this.skinsGrid) {
      this.skinsGrid.replaceChildren();
      for (const skin of TUKU_SKINS) {
        const owned = unlocked.includes(skin.id);
        const active = equipped === skin.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `bazaar-skin-btn${active ? ' is-equipped' : ''}`;
        card.disabled = !owned && wallet < skin.cost;

        const swatch = document.createElement('span');
        swatch.className = 'bazaar-swatch';
        swatch.style.background = skin.jacketHex;

        const meta = document.createElement('span');
        meta.className = 'bazaar-skin-meta';
        const title = document.createElement('strong');
        title.textContent = skin.name;
        const sub = document.createElement('small');
        sub.textContent = active ? 'Equipped' : owned ? 'Owned · Tap to wear' : `🪙 ${skin.cost} · ${skin.tagline}`;
        meta.append(title, sub);

        card.append(swatch, meta);
        card.addEventListener('click', () => {
          const res = prog.selectOrBuySkin(skin.id);
          if (res.ok) {
            this.onEquipSkin(skin.id);
            this.statusEl.textContent = `${skin.name} equipped!`;
          } else {
            this.statusEl.textContent = res.reason || '';
          }
          this.render();
        });
        this.skinsGrid.appendChild(card);
      }
    }

    if (this.missionsList) {
      this.missionsList.replaceChildren();
      for (const m of prog.getActiveMissions()) {
        const li = document.createElement('li');
        li.className = `mission-chip${m.completedThisRun ? ' is-done' : ''}`;
        const label = document.createElement('span');
        label.textContent = m.def.label;
        const progress = document.createElement('strong');
        const val = m.def.metric === 'distance_350' ? Math.floor(m.progress) : m.progress;
        progress.textContent = m.completedThisRun
          ? `Done (+${m.def.rewardCoins}🪙)`
          : `${val}/${m.def.target} (+${m.def.rewardCoins}🪙)`;
        li.append(label, progress);
        this.missionsList.appendChild(li);
      }
    }
  }
}

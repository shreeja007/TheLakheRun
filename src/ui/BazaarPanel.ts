import type { GameManager } from '../game/GameManager';
import { STARTER_CHARM_COST, TUKU_SKINS, type TukuSkinId } from '../game/ProgressionManager';

/** Local coin wallet, missions, outfits and starter charm. */
export class BazaarPanel {
  private dialog = document.getElementById('bazaar-dialog') as HTMLDialogElement;
  private walletEl = document.getElementById('bazaar-wallet-val')!;
  private rankEl = document.getElementById('bazaar-rank-val')!;
  private charmBtn = document.getElementById('btn-buy-charm') as HTMLButtonElement;
  private charmOwnedEl = document.getElementById('bazaar-charm-owned')!;
  private skinsGrid = document.getElementById('bazaar-skins-grid')!;
  private missionsList = document.getElementById('bazaar-missions-list')!;
  private missionsTitle = document.getElementById('bazaar-missions-title')!;
  private statusEl = document.getElementById('bazaar-status')!;

  constructor(private game: GameManager, private onEquipSkin: (skin: TukuSkinId) => void) {
    for (const id of ['btn-bazaar', 'btn-gameover-bazaar']) {
      const opener = document.getElementById(id);
      opener?.addEventListener('click', () => {
        opener.focus();
        this.open();
      });
    }
    document.getElementById('bazaar-close')?.addEventListener('click', () => this.dialog.close());
    this.charmBtn?.addEventListener('click', () => {
      const res = this.game.getProgression().buyStarterShield();
      this.statusEl.textContent = res.ok
        ? "Bought. You'll start your next run with a shield."
        : res.reason || "Couldn't buy the charm.";
      this.render();
    });
    this.render();
  }

  public isOpen(): boolean {
    return this.dialog?.open ?? false;
  }

  public open(): void {
    this.statusEl.textContent = '';
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }

  public render(): void {
    const prog = this.game.getProgression();
    const wallet = prog.getWalletCoins();
    const unlocked = prog.getUnlockedSkins();
    const equipped = prog.getEquippedSkin();
    const charms = prog.getStarterShieldCount();

    this.walletEl.textContent = String(wallet);
    this.walletEl.setAttribute('aria-label', `${wallet} coins`);
    this.rankEl.textContent = prog.getBazaarRankText();
    this.charmOwnedEl.textContent = `You have ${charms} of 3`;
    this.charmBtn.textContent = charms >= 3 ? 'You have 3 (max)' : `Buy · ${STARTER_CHARM_COST} coins`;
    this.charmBtn.disabled = charms >= 3;

    if (this.skinsGrid) {
      this.skinsGrid.replaceChildren();
      for (const skin of TUKU_SKINS) {
        const owned = unlocked.includes(skin.id);
        const active = equipped === skin.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'btn btn--quiet bazaar-skin-btn';
        card.setAttribute('aria-pressed', String(active));
        card.disabled = !owned && wallet < skin.cost;

        const swatch = document.createElement('span');
        swatch.className = 'bazaar-swatch';
        swatch.style.background = skin.jacketHex;

        const meta = document.createElement('span');
        meta.className = 'bazaar-skin-meta';
        const title = document.createElement('strong');
        title.textContent = skin.name;
        const sub = document.createElement('small');
        sub.textContent = active ? 'Wearing' : owned ? 'Tap to wear' : `${skin.cost} coins`;
        meta.append(title, sub);

        card.append(swatch, meta);
        card.addEventListener('click', () => {
          const res = prog.selectOrBuySkin(skin.id);
          if (res.ok) {
            this.onEquipSkin(skin.id);
            this.statusEl.textContent = `Now wearing ${skin.name}.`;
          } else {
            this.statusEl.textContent = res.reason || '';
          }
          this.render();
        });
        this.skinsGrid.appendChild(card);
      }
    }

    const missions = prog.getActiveMissions();
    const reward = missions[0]?.def.rewardCoins;
    const sameReward = reward !== undefined && missions.every(m => m.def.rewardCoins === reward);
    this.missionsTitle.textContent = sameReward ? `Missions · +${reward} coins each` : 'Missions';
    this.missionsList.replaceChildren();
    for (const m of missions) {
      const li = document.createElement('li');
      li.className = `mission${m.completedThisRun ? ' is-done' : ''}`;
      const label = document.createElement('span');
      label.textContent = m.def.label;
      const progress = document.createElement('span');
      progress.className = 'mission-status';
      const val = m.def.metric === 'distance_350' ? Math.floor(m.progress) : m.progress;
      progress.textContent = m.completedThisRun
        ? `Done · +${m.def.rewardCoins} coins`
        : `${val} / ${m.def.target}${sameReward ? '' : ` · +${m.def.rewardCoins} coins`}`;
      li.append(label, progress);
      this.missionsList.appendChild(li);
    }
  }
}

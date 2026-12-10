interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const OFFLINE_SAVING = 'Saving the game for offline play… Keep this tab open.';
const OFFLINE_UPDATE = 'An update is ready. Close all game tabs and open the game again.';

/** Progressive enhancement: browser play works even without install/cache APIs. */
export class HomeScreen {
  private dialog = document.getElementById('home-screen-dialog') as HTMLDialogElement;
  private installButton = document.getElementById('btn-install') as HTMLButtonElement;
  private menuButton = document.getElementById('btn-home-screen') as HTMLButtonElement;
  private status = document.getElementById('offline-status')!;
  private prompt?: InstallPrompt;
  private refreshOfflineStatus?: () => void;
  private installed = matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  constructor() {
    this.menuButton.hidden = this.installed;
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.prompt = event as InstallPrompt;
      this.installButton.hidden = this.installed;
    });
    window.addEventListener('appinstalled', () => {
      this.installed = true;
      this.prompt = undefined;
      this.menuButton.hidden = true;
      this.installButton.hidden = true;
      if (this.dialog.open) this.dialog.close();
    });
    this.installButton.addEventListener('click', () => void this.install());
    document.getElementById('home-screen-close')!.addEventListener('click', () => this.dialog.close());
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    document.getElementById('install-instructions')!.textContent = ios
      ? 'In Safari, tap Share, then Add to Home Screen.'
      : 'Tap Install, or use your browser menu to add the game to your home screen. You can also keep playing here.';

    if (!import.meta.env.PROD) {
      this.status.textContent = 'Development preview: offline saving is disabled.';
    } else if ('serviceWorker' in navigator && window.isSecureContext) {
      this.status.textContent = OFFLINE_SAVING;
      const onReady = () => {
        if ('requestIdleCallback' in window) {
          (window as any).requestIdleCallback(() => void this.registerWorker(), { timeout: 1000 });
        } else {
          setTimeout(() => void this.registerWorker(), 50);
        }
      };
      if ((window as any).__game) {
        onReady();
      } else {
        window.addEventListener('lakhey-ready', onReady, { once: true });
      }
    } else {
      this.status.textContent = "This browser can't save the game offline. You can still play here.";
    }
  }

  public isOpen(): boolean { return this.dialog.open; }
  public open(): void {
    this.refreshOfflineStatus?.();
    if (!this.dialog.open) this.dialog.showModal();
  }

  private async install(): Promise<void> {
    if (!this.prompt) return;
    const prompt = this.prompt;
    this.prompt = undefined;
    this.installButton.hidden = true;
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === 'dismissed') {
        document.getElementById('install-instructions')!.textContent = 'No problem. You can add it later from your browser menu.';
      }
    } catch {
      document.getElementById('install-instructions')!.textContent = "Your browser didn't offer it. Use its menu to add the game to your home screen.";
    }
  }

  private async registerWorker(): Promise<void> {
    try {
      const swUrl = typeof document !== 'undefined'
        ? new URL('sw.js', document.baseURI).href
        : '/sw.js';
      const swScope = typeof document !== 'undefined'
        ? new URL('./', document.baseURI).pathname
        : '/';
      const registration = await navigator.serviceWorker.register(swUrl, { scope: swScope, updateViaCache: 'none' });
      let savingFailed = false;
      const updateStatus = () => {
        this.status.textContent = savingFailed && !registration.active
          ? "Couldn't save for offline play. You can still play online."
          : registration.waiting
          ? OFFLINE_UPDATE
          : registration.active
            ? 'Saved for offline play.'
            : OFFLINE_SAVING;
      };
      this.refreshOfflineStatus = updateStatus;
      const watch = (worker: ServiceWorker | null) => {
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && registration.active) {
            // waiting may be assigned after this event; identify the saved update explicitly.
            this.status.textContent = OFFLINE_UPDATE;
          } else if (worker.state === 'redundant' && !registration.active) {
            savingFailed = true;
            updateStatus();
          } else updateStatus();
        });
      };
      watch(registration.installing);
      registration.addEventListener('updatefound', () => { watch(registration.installing); updateStatus(); });
      updateStatus();
    } catch (error) {
      console.warn('Home-screen offline saving unavailable:', error);
      this.status.textContent = "Offline play isn't available here. You can still play online.";
    }
  }
}

import { el } from './WelcomeScreen.js';

const KEY = 'officeTour.settings.v4';

/** Settings panel: quality preset, labels, employees, sensitivity, FPS. */
export class GraphicsSettings {
  constructor(parent, defaults, onChange) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { saved = {}; }
    this.values = { ...defaults, ...saved };
    this.onChange = onChange;
    this.root = el(`
      <div class="panel glass pe hidden" role="dialog" aria-label="Settings">
        <h3>Settings</h3>
        <p class="sub">Graphics quality adapts to your device — lower it for laptops & phones.</p>
        <div class="group-title">Graphics quality</div>
        <div class="seg-ctl" data-k="quality">
          <button data-v="low">Low</button><button data-v="medium">Medium</button>
          <button data-v="high">High</button><button data-v="ultra">Ultra</button>
        </div>
        <div class="group-title">Experience</div>
        <div class="row"><span>Room labels</span><button class="switch" data-k="labels" aria-label="Room labels"></button></div>
        <div class="row"><span>Show employees at desks</span><button class="switch" data-k="employees" aria-label="Show employees"></button></div>
        <div class="row"><span>FPS counter</span><button class="switch" data-k="fps" aria-label="FPS counter"></button></div>
        <div class="row"><span>Mouse sensitivity</span><input type="range" min="0.3" max="3" step="0.05" data-k="sensitivity" aria-label="Mouse sensitivity" /></div>
        <p class="sub" style="margin-top:14px">Developed by Wasif Ahmed</p>
      </div>`);
    parent.appendChild(this.root);
    this.root.querySelectorAll('.seg-ctl button').forEach((b) => {
      b.onclick = () => this.set('quality', b.dataset.v);
    });
    this.root.querySelectorAll('.switch').forEach((b) => {
      b.onclick = () => this.set(b.dataset.k, !this.values[b.dataset.k]);
    });
    const range = this.root.querySelector('input[type=range]');
    range.oninput = () => this.set('sensitivity', parseFloat(range.value));
    this.sync();
  }

  set(k, v) {
    this.values[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(this.values)); } catch { /* storage unavailable */ }
    this.sync();
    this.onChange(k, v, this.values);
  }

  sync() {
    this.root.querySelectorAll('.seg-ctl button').forEach((b) => b.classList.toggle('on', b.dataset.v === this.values.quality));
    this.root.querySelectorAll('.switch').forEach((b) => b.classList.toggle('on', !!this.values[b.dataset.k]));
    this.root.querySelector('input[type=range]').value = this.values.sensitivity;
  }

  toggle(force) {
    this.root.classList.toggle('hidden', force === undefined ? undefined : !force);
    return !this.root.classList.contains('hidden');
  }
}

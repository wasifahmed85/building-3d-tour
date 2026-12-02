import gsap from 'gsap';
import { el } from './WelcomeScreen.js';
import { on } from '../utils/events.js';
import { DESTINATIONS } from '../config/officeLayout.js';
import { BUILDING, ELEVATOR, levelLabel, levelName } from '../config/buildingConfig.js';
import { toLocal } from './Orientation.js';

const I = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-6h6v6"/></svg>',
  overview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="2" width="12" height="20" rx="1"/><path d="M9 6h2M13 6h2M9 10h2M13 10h2M9 14h6"/></svg>',
  tour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
  full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/></svg>',
};

/** In-tour interface: location, floor, minimap, prompts, menus, tour panel, lift panel, overview. */
export class HUD {
  constructor(root, app) {
    this.app = app;
    this.root = el(`
      <div id="hud" class="hidden">
        <div class="loc glass pe"><div class="floor-badge">G</div><div><div class="loc-name">Outside</div><div class="loc-sub">Ground level</div></div></div>
        <div class="fps glass hidden"></div>
        <div class="toolbar glass pe">
          <button class="icon-btn" data-a="chat" data-tip="Talk to the receptionist (C)" aria-label="Talk to the receptionist">${I.chat}</button>
          <button class="icon-btn" data-a="menu" data-tip="Explore departments" aria-label="Explore departments">${I.menu}</button>
          <button class="icon-btn" data-a="overview" data-tip="Floor overview" aria-label="Floor overview">${I.overview}</button>
          <button class="icon-btn" data-a="tour" data-tip="Guided tour" aria-label="Guided tour">${I.tour}</button>
          <button class="icon-btn" data-a="settings" data-tip="Graphics & settings" aria-label="Settings">${I.settings}</button>
          <button class="icon-btn" data-a="full" data-tip="Fullscreen" aria-label="Fullscreen">${I.full}</button>
          <button class="icon-btn" data-a="help" data-tip="Controls" aria-label="Controls">${I.help}</button>
        </div>
        <div class="crosshair hidden"></div>
        <div class="lift-hud glass hidden"><span>LIFT</span><span class="seg">G</span></div>
        <div class="toasts"></div>
        <div class="prompt glass hidden"><span class="key">E</span><span class="ptxt"></span></div>
        <div class="minimap-wrap glass pe"><canvas id="minimap"></canvas>
          <div class="mm-zoom"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button></div>
        </div>
        <div class="hint glass">W A S D walk · Mouse look (click to capture, or drag) · Shift run · E interact · Esc release mouse</div>
        <div class="footer-credit glass">Developed by <b>Wasif Ahmed</b></div>

        <div class="panel glass pe hidden" data-p="menu">
          <h3>Explore Departments</h3>
          <p class="sub">Jump to an area of the 8th-floor office.</p>
          <div class="list dests"></div>
          <div class="group-title">Tour progress</div>
          <div class="sub visited">0 areas visited</div>
        </div>

        <div class="tour glass pe hidden">
          <div class="tour-head"><span>Guided Tour</span><span class="tcount">1 / 15</span></div>
          <h4 class="ttitle"></h4>
          <p class="ttext"></p>
          <div class="steps"></div>
          <div class="tour-actions"><button class="btn small" data-t="pause">Pause</button><button class="btn small" data-t="exit">Exit & explore freely</button></div>
        </div>

        <div class="overview glass pe hidden">
          <h3 style="margin:0;font-size:15px">Floor Overview</h3>
          <div class="sub" style="font-size:12px;color:var(--muted);margin-top:4px">Drag to rotate · Scroll to zoom</div>
          <div class="floors"></div>
          <button class="btn primary small" style="width:100%" data-o="exit">Back to walking</button>
        </div>
      </div>`);
    root.appendChild(this.root);
    this.q = (s) => this.root.querySelector(s);
    this.badge = this.q('.floor-badge');
    this.locName = this.q('.loc-name');
    this.locSub = this.q('.loc-sub');
    this.prompt = this.q('.prompt');
    this.ptxt = this.q('.ptxt');
    this.toasts = this.q('.toasts');
    this.liftHud = this.q('.lift-hud');
    this.fpsEl = this.q('.fps');
    this.visited = new Set();

    this.root.querySelectorAll('.toolbar button').forEach((b) => {
      b.onclick = () => {
        // any toolbar action takes over from the pause card (it must never sit on top of what the visitor opened)
        if (b.dataset.a !== 'help') app.pauseEl?.classList.add('hidden');
        this.action(b.dataset.a);
      };
    });
    this.q('[data-z=in]').onclick = () => app.minimap.zoom(1.25);
    this.q('[data-z=out]').onclick = () => app.minimap.zoom(0.8);
    this.q('[data-t=pause]').onclick = () => app.tour.togglePause();
    this.q('[data-t=exit]').onclick = () => app.stopTour();
    this.q('[data-o=exit]').onclick = () => app.exitOverview();

    // destinations
    const list = this.q('.dests');
    const groups = { 0: 'Ground floor & outside', 6: '6th floor', 8: '8th floor — maktech' };
    let lastLevel = null;
    for (const d of DESTINATIONS) {
      if (d.level !== lastLevel) {
        list.appendChild(el(`<div class="group-title">${groups[d.level]}</div>`));
        lastLevel = d.level;
      }
      const b = el(`<button><span>${d.name}</span><small>${levelLabel(d.level)}F</small></button>`);
      b.onclick = () => { this.closePanels(); app.teleport(d); };
      list.appendChild(b);
    }

    // overview floors
    const floors = this.q('.floors');
    for (const L of [BUILDING.officeLevel]) {
      const b = el(`<button data-f="${L}"><span>${levelName(L)}</span>${L === BUILDING.officeLevel ? '<span class="tag">maktech</span>' : ''}</button>`);
      b.onclick = () => app.selectOverviewFloor(L);
      floors.appendChild(b);
    }

    // tour steps
    on('tour:start', ({ steps }) => {
      const s = this.q('.steps');
      s.innerHTML = '';
      s.style.gridTemplateColumns = `repeat(${steps.length}, 1fr)`;
      steps.forEach(() => s.appendChild(document.createElement('span')));
      this.q('.tour').classList.remove('hidden');
      this.setActive('tour', true);
      gsap.fromTo(this.q('.tour'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 });
    });
    on('tour:step', ({ index, step, total }) => {
      this.q('.tcount').textContent = `${index + 1} / ${total}`;
      this.q('.ttitle').textContent = step.title;
      this.q('.ttext').textContent = step.text;
      [...this.q('.steps').children].forEach((sp, i) => {
        sp.className = i < index ? 'done' : i === index ? 'now' : '';
      });
      gsap.fromTo([this.q('.ttitle'), this.q('.ttext')], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.05 });
    });
    on('tour:paused', ({ paused }) => { this.q('[data-t=pause]').textContent = paused ? 'Resume' : 'Pause'; });
    on('tour:complete', () => this.toast('Guided tour complete — explore freely. Thank you for visiting!', 'info', 5000));
    on('tour:end', () => {
      this.q('.tour').classList.add('hidden');
      this.q('[data-t=pause]').textContent = 'Pause';
      this.setActive('tour', false);
    });
    on('toast', ({ text, kind, ms }) => this.toast(text, kind, ms));
    on('elevator:floor', ({ label, dir }) => {
      this.q('.lift-hud .seg').textContent = `${dir > 0 ? '▲ ' : dir < 0 ? '▼ ' : ''}${label}`;
    });
    on('elevator:panel', ({ current }) => this.liftPanel(current));
    on('room:inspect', (room) => this.inspect(room));

    this.buildTouch();
  }

  action(a) {
    const app = this.app;
    if (a === 'chat') app.chat?.toggle();
    if (a === 'menu') this.togglePanel('menu');
    if (a === 'settings') { this.closePanels('settings'); this.setActive('settings', app.settings.toggle()); }
    if (a === 'overview') app.toggleOverview();
    if (a === 'tour') (app.tour.active ? app.stopTour() : app.startTour());
    if (a === 'full') app.fullscreen();
    if (a === 'help') app.showPause(true);
  }

  togglePanel(name) {
    const p = this.q(`[data-p=${name}]`);
    const open = p.classList.contains('hidden');
    this.closePanels();
    if (open) {
      p.classList.remove('hidden');
      gsap.fromTo(p, { x: 20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35 });
      this.setActive(name, true);
      this.app.pauseEl.classList.add('hidden'); // the pause card must not cover (or dim) an open menu
      this.app.releasePointer();
    }
  }

  closePanels(except) {
    this.root.querySelectorAll('.panel[data-p]').forEach((p) => p.classList.add('hidden'));
    this.setActive('menu', false);
    if (except !== 'settings') { this.app.settings.toggle(false); this.setActive('settings', false); }
  }

  anyPanelOpen() {
    return [...this.root.querySelectorAll('.panel[data-p]')].some((p) => !p.classList.contains('hidden'))
      || !this.app.settings.root.classList.contains('hidden');
  }

  setActive(a, on) { this.q(`.toolbar [data-a=${a}]`)?.classList.toggle('active', on); }

  setLocation(loc) {
    const lbl = loc.outdoor ? 'EXT' : levelLabel(loc.level);
    if (this.badge.textContent !== lbl) {
      this.badge.textContent = lbl;
      gsap.fromTo(this.badge, { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'back.out(2)' });
    }
    if (this.locName.textContent !== loc.name) {
      this.locName.textContent = loc.name;
      gsap.fromTo(this.locName, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.35 });
      if (loc.room) {
        this.visited.add(loc.room.id);
        this.q('.visited').textContent = `${this.visited.size} of ${this.app.world.rooms.length} areas visited`;
      }
    }
    const sub = loc.outdoor ? 'Street level — walk to the main entrance'
      : loc.level === BUILDING.officeLevel ? '8th Floor · maktech'
        : loc.level === ELEVATOR.servedLevels[1] ? '6th Floor · take the stairs up to the 8th'
          : levelName(loc.level);
    if (this.locSub.textContent !== sub) this.locSub.textContent = sub;
  }

  setPrompt(text) {
    if (!text) { this.prompt.classList.add('hidden'); this.lastPrompt = null; return; }
    if (text !== this.lastPrompt) {
      this.ptxt.textContent = text;
      this.prompt.classList.remove('hidden');
      gsap.fromTo(this.prompt, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 });
      this.lastPrompt = text;
    }
  }

  setLift(visible) { this.liftHud.classList.toggle('hidden', !visible); }

  toast(text, kind = 'info', ms = 3200) {
    const t = el(`<div class="toast glass ${kind}"></div>`);
    t.textContent = text;
    this.toasts.appendChild(t);
    gsap.fromTo(t, { y: -10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 });
    setTimeout(() => gsap.to(t, { opacity: 0, y: -6, duration: 0.4, onComplete: () => t.remove() }), ms);
    while (this.toasts.children.length > 3) this.toasts.firstChild.remove();
  }

  liftPanel(current) {
    this.app.modalOpen = true;
    this.app.releasePointer();
    const back = el(`
      <div class="modal-back"><div class="modal glass">
        <h3>Lift — Select Floor</h3>
        <p>Visitor route: ride to the <b>6th floor</b>, then take the stairs to our office on the 8th.</p>
        <div class="lift-grid"></div>
        <button class="btn small" style="width:100%">Cancel</button>
      </div></div>`);
    const grid = back.querySelector('.lift-grid');
    const order = [8, 7, 6, 5, 4, 3, 2, 1, 0];
    for (const L of order) {
      const served = ELEVATOR.servedLevels.includes(L);
      const b = el(`<button title="${served ? levelName(L) : 'Not on the visitor route'}">${levelLabel(L)}</button>`);
      if (!served) b.disabled = true;
      if (L === current) b.classList.add('cur');
      else if (L === ELEVATOR.servedLevels[1]) b.classList.add('route');
      b.onclick = () => { close(); this.app.chooseFloor(L); };
      grid.appendChild(b);
    }
    const close = () => {
      back.remove();
      this.app.modalOpen = false;
      this.app.capturePointer();
    };
    back.querySelector('.btn').onclick = close;
    back.onclick = (e) => { if (e.target === back) close(); };
    document.getElementById('ui').appendChild(back);
    gsap.from(back.querySelector('.modal'), { scale: 0.94, opacity: 0, duration: 0.3, ease: 'power3.out' });
  }

  inspect(room) {
    this.app.modalOpen = true;
    this.app.releasePointer();
    const back = el(`
      <div class="modal-back"><div class="modal glass">
        <div class="tour-head"><span>${room.side ? `${room.side} side of Operations` : '8th Floor'}</span><span></span></div>
        <h3 style="margin-top:8px"></h3><p></p>
        <button class="btn primary small" style="width:100%">Continue exploring</button>
      </div></div>`);
    back.querySelector('h3').textContent = room.labelText ?? room.name;
    back.querySelector('p').textContent = room.info ?? '';
    const close = () => { back.remove(); this.app.modalOpen = false; this.app.capturePointer(); };
    back.querySelector('.btn').onclick = close;
    back.onclick = (e) => { if (e.target === back) close(); };
    document.getElementById('ui').appendChild(back);
    gsap.from(back.querySelector('.modal'), { scale: 0.94, opacity: 0, duration: 0.3, ease: 'power3.out' });
  }

  showOverview(on, level) {
    this.q('.overview').classList.toggle('hidden', !on);
    this.q('.minimap-wrap').classList.toggle('hidden', on);
    this.q('.hint').classList.toggle('hidden', on);
    this.q('.loc').classList.toggle('hidden', on);
    this.setActive('overview', on);
    if (on) this.setOverviewFloor(level);
  }

  setOverviewFloor(level) {
    this.root.querySelectorAll('.floors button').forEach((b) => {
      b.classList.toggle('on', b.dataset.f === (level === null ? 'all' : String(level)));
    });
  }

  setFPS(v, visible) {
    this.fpsEl.classList.toggle('hidden', !visible);
    if (visible) this.fpsEl.textContent = `${v} fps`;
  }

  buildTouch() {
    if (!matchMedia('(pointer: coarse)').matches) return;
    this.q('.hint').classList.add('hidden');
    const look = el('<div class="look-zone pe"></div>');
    const joy = el('<div class="joy pe"><div class="knob"></div></div>');
    const ebtn = el('<button class="touch-e pe" aria-label="Interact">E</button>');
    this.root.prepend(look);
    this.root.append(joy, ebtn);
    const knob = joy.querySelector('.knob');
    let jid = null;
    const rect = () => joy.getBoundingClientRect();
    joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; joy.setPointerCapture(jid); });
    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId !== jid) return;
      const r = rect();
      // screen offset from the centre, turned into the page's own frame (the page may be drawn rotated)
      let [x, y] = toLocal(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      x /= r.width / 2;
      y /= r.height / 2;
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      knob.style.transform = `translate(${x * 38}px, ${y * 38}px)`;
      this.app.player.touchMove.set(x, -y);
    });
    const end = () => { jid = null; knob.style.transform = ''; this.app.player.touchMove.set(0, 0); };
    joy.addEventListener('pointerup', end);
    joy.addEventListener('pointercancel', end);
    let lid = null;
    let lx = 0;
    let ly = 0;
    look.addEventListener('pointerdown', (e) => { lid = e.pointerId; lx = e.clientX; ly = e.clientY; look.setPointerCapture(lid); });
    look.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lid) return;
      const [dx, dy] = toLocal(e.clientX - lx, e.clientY - ly);
      this.app.player.addLook(dx * 0.005, dy * 0.005);
      lx = e.clientX; ly = e.clientY;
    });
    look.addEventListener('pointerup', () => { lid = null; });
    ebtn.onclick = () => this.app.interact();
  }

  show() {
    this.root.classList.remove('hidden');
    gsap.fromTo(this.root.querySelectorAll('.loc, .toolbar, .minimap-wrap, .footer-credit, .hint'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06 });
  }
}

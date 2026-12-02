import gsap from 'gsap';

export const CREDIT = 'Developed by Wasif Ahmed';

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** Animated welcome / loading screen shown over the cinematic building orbit. */
export class WelcomeScreen {
  constructor(root, { onStart, onGuided, onOverview }) {
    const logo = `${import.meta.env.BASE_URL}maktech-logo.png`;
    this.root = el(`
      <div id="welcome">
        <div class="w-top">
          <div class="brand">
            <img class="brand-logo" src="${logo}" alt="maktech" width="160" height="36" />
            <span>3D Office Tour</span>
          </div>
          <div class="w-tag">Three.js · Rapier physics</div>
        </div>
        <div class="w-center">
          <img class="w-hero-logo" src="${logo}" alt="maktech" width="280" height="64" />
          <div class="w-kicker">Interactive 3D Office Tour</div>
          <h1 class="w-title">Welcome to<br/>our office</h1>
          <p class="w-sub">Walk through our real 8th-floor office — reception, operations, meeting rooms and more. Gates open automatically as you approach.</p>
          <div class="w-credit">✦ <span>Developed by <b>Wasif Ahmed</b></span></div>
          <div class="w-chips">
            <span class="chip">MakTech office</span><span class="chip">Auto doors</span>
            <span class="chip">Operations · 120 seats</span><span class="chip">Sales · 16 seats</span><span class="chip">Silent walkthrough</span>
          </div>
          <div class="w-loading">
            <div class="bar"><div class="fill"></div></div>
            <div class="txt"><span class="msg">Preparing the building…</span><span class="pct">0%</span></div>
          </div>
          <div class="w-actions hidden">
            <button class="btn primary" data-a="start">▶&nbsp; Start Virtual Tour</button>
            <button class="btn" data-a="guided">Guided Tour</button>
            <button class="btn" data-a="overview">Floor Overview</button>
          </div>
        </div>
        <div class="w-bottom">
          <div class="w-keys">
            <span><span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span>Move</span>
            <span><span class="kbd">Mouse</span>Camera</span>
            <span><span class="kbd">Shift</span>Run</span>
            <span><span class="kbd">E</span>Info / doors</span>
            <span><span class="kbd">Esc</span>Release mouse</span>
          </div>
          <div class="w-note">Early prototype: floor plan traced from the supplied 8th-floor furniture layout (positions provisional, not measured). Furniture is lightweight procedural Three.js geometry. Exterior is a provisional design.</div>
        </div>
      </div>`);
    root.appendChild(this.root);
    this.fill = this.root.querySelector('.fill');
    this.msg = this.root.querySelector('.msg');
    this.pct = this.root.querySelector('.pct');
    this.actions = this.root.querySelector('.w-actions');
    this.root.querySelector('[data-a=start]').onclick = () => onStart();
    this.root.querySelector('[data-a=guided]').onclick = () => onGuided();
    this.root.querySelector('[data-a=overview]').onclick = () => onOverview();
    gsap.from(this.root.querySelectorAll('.w-hero-logo, .w-kicker, .w-title, .w-sub, .w-credit, .w-chips, .w-loading'), {
      y: 24, opacity: 0, duration: 1.0, stagger: 0.1, ease: 'power3.out', delay: 0.2,
    });
  }

  progress(p, msg) {
    this.fill.style.width = `${Math.round(p * 100)}%`;
    this.pct.textContent = `${Math.round(p * 100)}%`;
    if (msg) this.msg.textContent = msg;
  }

  ready() {
    this.progress(1, 'Ready');
    const load = this.root.querySelector('.w-loading');
    gsap.to(load, { opacity: 0, height: 0, duration: 0.4, onComplete: () => load.classList.add('hidden') });
    this.actions.classList.remove('hidden');
    gsap.from(this.actions.children, { y: 16, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' });
  }

  error(text) {
    this.msg.textContent = text;
    this.msg.style.color = '#ff8a8a';
  }

  hide() {
    return new Promise((res) => gsap.to(this.root, {
      opacity: 0, duration: 0.7, ease: 'power2.out', onComplete: () => { this.root.classList.add('hidden'); res(); },
    }));
  }

  show() {
    this.root.classList.remove('hidden');
    gsap.to(this.root, { opacity: 1, duration: 0.5 });
  }
}

/**
 * Interactive 3D Office Tour — 8th-floor third-person walkthrough
 * Developed by Wasif Ahmed
 *
 * Three.js (WebGL) · Rapier3D physics · GSAP · procedural Three.js furniture
 */
import * as THREE from 'three';
import gsap from 'gsap';
import './styles/main.css';
import { initOrientation, requestLandscape } from './ui/Orientation.js';

// phones: landscape like a tablet (drawn rotated while held upright) — decided before anything measures the screen
initOrientation();

import { BUILDING, PLAYER, levelY } from './config/buildingConfig.js';
import { RendererManager, detectQuality, QUALITY_PRESETS } from './core/RendererManager.js';
import { SceneManager } from './core/SceneManager.js';
import { CameraManager } from './core/CameraManager.js';
import { AssetManager } from './core/AssetManager.js';
import { Physics } from './core/Physics.js';
import { World } from './core/World.js';
import { createMaterials } from './utils/Materials.js';

import { buildExterior } from './environment/Exterior.js';
import { buildBuilding, BUILDING_CENTER } from './environment/Building.js';
import { buildCoreLevel } from './environment/Core.js';
import { buildOfficeFloor } from './office/OfficeFloor.js';

import { PlayerController } from './player/PlayerController.js';
import { Character } from './player/Character.js';
import { InteractionManager } from './interactions/InteractionManager.js';
import { DoorSystem } from './interactions/DoorSystem.js';
import { NavigationSystem } from './navigation/NavigationSystem.js';
import { Minimap } from './navigation/Minimap.js';
import { GuidedTour } from './navigation/GuidedTour.js';

import { WelcomeScreen, el } from './ui/WelcomeScreen.js';
import { HUD } from './ui/HUD.js';
import { GraphicsSettings } from './ui/GraphicsSettings.js';
import { ChatPanel } from './ui/ChatPanel.js';
import { InfoPanel } from './ui/InfoPanel.js';

import { Assistant } from './assistant/Assistant.js';
import { P as PHRASES } from './assistant/phrases.js';
import { LOCATIONS, TOUR_VIEWS, locationById } from './knowledge/locations.js';
import { NavGrid } from './navigation/NavGrid.js';
import { EmployeeCrowd } from './npc/EmployeeCrowd.js';
import { loadRoster } from './knowledge/roster.js';
import { Receptionist } from './npc/Receptionist.js';
import { buildDisplayScreens } from './office/DisplayScreens.js';
import { on } from './utils/events.js';

const OFFICE_Y = levelY(BUILDING.officeLevel);
const OFFICE_CENTER = new THREE.Vector3(BUILDING_CENTER.x, OFFICE_Y, BUILDING_CENTER.z);

class App {
  constructor() {
    this.ui = document.getElementById('ui');
    this.mode = 'intro';
    this.modalOpen = false;
    this.started = false;

    this.rendererMgr = new RendererManager(document.getElementById('app'));
    this.sceneMgr = new SceneManager(this.rendererMgr.renderer);
    this.scene = this.sceneMgr.scene;
    this.cameraMgr = new CameraManager(this.rendererMgr.domElement);
    this.camera = this.cameraMgr.camera;

    this.welcome = new WelcomeScreen(this.ui, {
      onStart: () => this.begin('free'),
      onGuided: () => this.begin('guided'),
      onOverview: () => this.begin('overview'),
    });

    const quality = detectQuality();
    this.rendererMgr.setup(this.scene, this.camera, quality, this.sceneMgr.sun);
    this.clock = new THREE.Clock();
    this.fps = { frames: 0, t: 0, value: 0, samples: [], lastChange: 0 };
    this.eye = new THREE.Vector3();
    this.viewDir = new THREE.Vector3();
    addEventListener('resize', () => this.onResize());
    this.rendererMgr.renderer.setAnimationLoop(() => this.loop());
    this.init(quality).catch((e) => {
      console.error(e);
      this.welcome.error(`Could not start: ${e.message}. Please use a WebGL2-capable browser.`);
    });
  }

  async init(quality) {
    const W = this.welcome;
    W.progress(0.05, 'Starting physics engine…');
    this.physics = new Physics();
    await this.physics.init();

    W.progress(0.15, 'Loading the walking character…');
    this.assets = new AssetManager();
    await this.assets.loadAll();
    const base = import.meta.env.BASE_URL;
    const character = await new Character().load(`${base}models/visitor.glb`, {
      walk: `${base}models/anims/walk.glb`,
      run: `${base}models/anims/run.glb`,
    });

    W.progress(0.4, 'Preparing materials…');
    await tick();
    this.M = createMaterials();
    this.world = new World({ scene: this.scene, physics: this.physics, assets: this.assets, materials: this.M });
    this.world.stats = {};
    this.world.animated = [];

    this.interactions = new InteractionManager();
    this.world.interactions = this.interactions;
    this.player = new PlayerController({ camera: this.camera, domElement: this.rendererMgr.domElement, physics: this.physics });
    this.doors = new DoorSystem(this.world, this.interactions, () => this.player.feet.clone());
    this.world.doors = this.doors;

    W.progress(0.5, 'Building the 8th-floor office…');
    await tick();
    buildExterior(this.world);
    buildBuilding(this.world);
    buildCoreLevel(this.world, BUILDING.officeLevel);
    buildOfficeFloor(this.world);
    this.world.finalize();
    this.player.attachCharacter(character, this.scene);
    this.nav = new NavigationSystem(this.world);

    this.hud = new HUD(this.ui, this);
    this.minimap = new Minimap(document.getElementById('minimap'), this.world);
    this.tour = new GuidedTour({
      player: this.player, doors: this.doors, minimap: this.minimap,
      narrate: (step) => this.narrateTour(step),
      route: (x, z, avoid) => (this.visitorNav ?? this.navGrid)?.findPath(this.player.feet.x, this.player.feet.z, x, z, avoid)?.map((p) => [p.x, p.z]) ?? null,
      guide: () => this.receptionist, // she walks the tour with the visitor
      nav: () => this.navGrid,
      walkNav: () => this.visitorNav,
      // which office room a floor point is in (smallest rectangle wins) — she presents from the visitor's own room
      roomAt: (x, z) => {
        let best = null;
        for (const r of this.world.rooms) {
          if (r.level !== BUILDING.officeLevel || x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
          if (!best || (r.x1 - r.x0) * (r.z1 - r.z0) < (best.x1 - best.x0) * (best.z1 - best.z0)) best = r;
        }
        return best?.id ?? null;
      },
    });
    this.settings = new GraphicsSettings(this.hud.root, {
      quality, labels: true, employees: true, fps: false, sensitivity: 1,
    }, (k, v) => this.applySetting(k, v));
    for (const [k, v] of Object.entries(this.settings.values)) this.applySetting(k, v, true);
    this.buildPause();
    this.spawn();

    W.progress(0.6, 'Welcoming the team…');
    await tick();
    await this.initPeople(W);
    this.bindInput();

    // Compile every shader and upload every texture NOW (behind the loading screen),
    // so nothing has to be compiled the first time you turn around while walking.
    W.progress(0.75, 'Preparing graphics (one-time)…');
    await tick();
    await this.warmUp();
    this.setIntroView(true);
    this.ready = true;
    W.ready();
    console.info(`[office-tour] ${this.physics.colliderCount} colliders · seats`, this.world.stats, '· Developed by Wasif Ahmed');
  }

  /** Employees at their desks, the virtual receptionist, chat and information panels */
  async initPeople(W) {
    const base = import.meta.env.BASE_URL;
    const floorY = OFFICE_Y;
    this.assistant = new Assistant();

    // walkable grid from the real collision geometry (needs one physics step so the query pipeline sees the colliders)
    this.physics.world.step();
    this.navGrid = new NavGrid(this.physics, { x0: -0.5, z0: -0.5, x1: 54.5, z1: 30.5, y: floorY, cell: 0.2, radius: 0.28 }).build(); // her shoulders clear door frames and furniture corners
    // the visitor's capsule is wider than her: tour routes for the visitor keep this much clearance from furniture and frames
    this.visitorNav = new NavGrid(this.physics, { x0: -0.5, z0: -0.5, x1: 54.5, z1: 30.5, y: floorY, cell: 0.2, radius: PLAYER.radius + 0.02 }).build();

    // employees
    W.progress(0.64, 'Seating the team…');
    this.crowd = new EmployeeCrowd({
      world: this.world, scene: this.scene, interactions: this.interactions, floorY, baseUrl: base,
      getLang: () => this.assistant.lang,
    });
    await this.crowd.init(this.world.seats.filter((s) => s.level === BUILDING.officeLevel));
    loadRoster().then((list) => list.length && this.crowd.setRoster(list)); // authorised named colleagues (admin dashboard), non-blocking

    // receptionist behind the reception desk
    W.progress(0.72, 'Preparing the receptionist…');
    const room = this.world.rooms.find((r) => r.level === BUILDING.officeLevel && r.id === 'reception');
    const deskX = room.x1 - 2.8;
    const post = { x: deskX - 0.5, z: room.z1 - 0.37, yaw: Math.PI };
    this.receptionist = new Receptionist({
      scene: this.scene, physics: this.physics, nav: this.navGrid, doors: this.doors, floorY, post,
      zone: [room.x0, room.z0, room.x1, room.z1], baseUrl: base,
    });
    // the strip behind the reception desk (0.58 m between desk and wall) is walkable but too narrow for the 0.2 m grid
    this.navGrid.carveFree(post.x - 2.0, post.z - 0.07, post.x + 0.5, post.z + 0.1);
    await this.receptionist.init();
    this.doors.actors.push(() => ({ x: this.receptionist.x, z: this.receptionist.z }));
    this.recMarker = { x: post.x, z: post.z, color: '#e84e23' };
    this.minimap.markers = [this.recMarker];
    this.arrivedIdle = 0;

    // UI
    this.chat = new ChatPanel(this.hud.root, { app: this, assistant: this.assistant, receptionist: this.receptionist });
    this.info = new InfoPanel(this.ui, {
      app: this, getLang: () => this.assistant.lang,
      onAsk: (text) => { this.chat.open(); this.chat.send(text); },
    });
    this.displays = buildDisplayScreens(this.world, () => this.assistant.lang);
    this.chat.onAction = (a) => this.handleAction(a);
    this.chat.onSend = () => clearTimeout(this.guideTimer);
    this.chat.onLang = () => this.displays.redrawAll();
    on('panel:open', ({ panel, id }) => this.info.open(panel, id));

    this.receptionist.on('zoneEnter', () => this.greetVisitor());
    this.receptionist.on('arrived', (id) => this.onGuideArrived(id));
    this.interactions.add({
      id: 'receptionist',
      position: () => this.receptionist.pos.clone().setY(floorY + 1.3),
      radius: 3.4,
      bias: 1.4,
      needsFacing: false,
      prompt: () => (this.assistant.lang === 'bn' ? 'রিসিপশনিস্টের সঙ্গে কথা বলতে E চাপুন' : 'Press E to talk to the receptionist'),
      action: () => this.chat.open(),
    });
    this.applySetting('quality', this.settings.values.quality, true);
    this.applySetting('employees', this.settings.values.employees, true);

    // where can she actually walk? (logged once so a layout change that breaks a route is obvious)
    for (const loc of [...LOCATIONS, ...TOUR_VIEWS].filter((l) => l.visitable)) {
      const path = this.navGrid.findPath(post.x, post.z, loc.point.x, loc.point.z);
      if (!path) console.warn(`[receptionist] no walkable route to ${loc.id}`, loc.point);
    }
  }

  /** Guided tour: the receptionist speaks each stop (voice + subtitles); resolves only when she has finished. */
  async narrateTour(step) {
    if (!this.chat || !this.assistant) return;
    const A = this.assistant;
    const bn = A.lang === 'bn';
    let text;
    if (step.say === 'greeting') {
      A.session.greeted = true;
      this.receptionist.wave();
      text = A.T('greetingFull') + (bn ? ' চলুন, আমি আপনাকে অফিসটি ঘুরিয়ে দেখাই।' : ' Let me show you around the office.');
    } else if (step.loc) {
      text = A.L(locationById(step.loc)?.intro) || step.text;
    } else {
      text = bn && step.bn ? step.bn : step.text;
    }
    if (step.outro) text += ` ${A.L(step.outro)}`; // closing words at the last stop
    const typed = this.chat.speak(text, { gesture: step.say === 'greeting' ? 'wave' : 'talk' });
    for (let i = 0; i < 1200 && this.receptionist.speech; i++) await new Promise((r) => setTimeout(r, 50)); // still talking
    this.chat.completeTyping();
    await typed;
  }

  greetVisitor() {
    if (!this.started || this.mode !== 'play' || this.assistant.session.greeted || this.tour.active) return;
    this.receptionist.wave();
    this.chat.receive(this.assistant.greeting(), { gesture: 'wave' });
  }

  handleAction(a) {
    switch (a.type) {
      case 'guide':
        clearTimeout(this.guideTimer);
        // auto-visit: she walks on as soon as she has finished the introduction
        if (a.delay) this.guideTimer = setTimeout(() => this.startGuide(a.dest, a), a.delay);
        else this.startGuide(a.dest, a);
        break;
      case 'stopGuide': clearTimeout(this.guideTimer); this.assistant.session.tourMode = false; this.receptionist.stopGuiding(); break;
      case 'panel': this.info.open(a.panel, a.id); break;
      case 'openUrl': window.open(a.url, '_blank', 'noopener'); break;
      default: break;
    }
  }

  startGuide(destId, meta = {}) {
    const loc = locationById(destId);
    this.guideMeta = { viaService: !!meta.viaService };
    this.arrivedIdle = 0;
    if (!loc?.point || !this.receptionist.guideTo(loc.point, loc.id)) {
      this.chat.receive(this.assistant.reply(this.assistant.T('notInScene'), { chips: this.assistant.homeChips() }));
    }
  }

  onGuideArrived(id) {
    this.arrivedIdle = 0;
    this.chat.receive(this.assistant.arrived(id, this.guideMeta));
  }

  spawn() {
    const s = PLAYER.spawn;
    this.player.teleport(s.x, levelY(s.level), s.z, s.yaw);
    this.player.setLook(s.yaw, -0.22);
    this.doors.openById('d-office', new THREE.Vector3(s.x, levelY(s.level), s.z - 1));
  }

  async warmUp() {
    const r = this.rendererMgr.renderer;
    const prevMode = this.mode;
    this.mode = 'play';
    this.scene.traverse((o) => {
      const m = o.material;
      if (!m) return;
      for (const mat of Array.isArray(m) ? m : [m]) {
        for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap']) if (mat[k]) r.initTexture(mat[k]);
      }
    });
    if (r.compileAsync) await r.compileAsync(this.scene, this.camera);
    else r.compile(this.scene, this.camera);
    // render once looking in four directions (shadow + post-processing programs too)
    const yaw = this.player.camYaw;
    for (let i = 0; i < 4; i++) {
      this.player.setLook(yaw + (i * Math.PI) / 2, -0.22);
      this.player.updateCamera(1);
      this.sceneMgr.update(this.player.feet, 1, 1 / 60);
      this.rendererMgr.render();
      await tick();
    }
    this.player.setLook(yaw, -0.22);
    this.player.updateCamera(1);
    this.mode = prevMode;
  }

  // ------------------------------------------------------------ modes
  async begin(kind) {
    if (!this.ready) return;
    requestLandscape(); // phones: fullscreen + landscape lock (must start inside the tap)
    await this.welcome.hide();
    this.hud.show();
    this.started = true;
    this.setIntroView(false);
    if (kind === 'overview') { this.enterOverview(); return; }
    this.enterPlay();
    this.spawn();
    if (kind === 'guided') this.startTour();
    else this.hud.toast(matchMedia('(pointer: coarse)').matches ? 'Welcome to the 8th floor — walk with the joystick, drag to look around.' : 'Welcome to the 8th floor — walk in with W A S D.', 'info', 4500);
    setTimeout(() => {
      if (this.mode === 'play' && !this.player.locked && !this.tour.active && matchMedia('(pointer: fine)').matches) {
        this.showPause(true, true);
      }
    }, 400);
  }

  /** Cut-away "dollhouse" (ceiling + roof hidden) used behind the welcome screen and in overview */
  setIntroView(on) {
    for (const k of [`ceil${BUILDING.officeLevel}`, 'roof']) {
      const l = this.world.layers.get(k);
      if (l) l.group.visible = !on;
    }
  }

  enterPlay() {
    this.mode = 'play';
    this.cameraMgr.setMode('play');
    this.sceneMgr.wide = false;
    this.player.enabled = true;
    this.hud.showOverview(false);
    this.setIntroView(false);
    this.capturePointer();
  }

  enterOverview() {
    this.tour?.stop();
    this.mode = 'overview';
    this.player.enabled = false;
    this.releasePointer();
    this.cameraMgr.setMode('overview');
    this.sceneMgr.wide = true;
    this.setIntroView(true);
    this.camera.position.set(OFFICE_CENTER.x - 30, OFFICE_Y + 34, OFFICE_CENTER.z - 34);
    this.cameraMgr.orbit.target.copy(OFFICE_CENTER);
    this.hud.showOverview(true, BUILDING.officeLevel);
  }

  toggleOverview() {
    if (this.mode === 'overview') this.exitOverview();
    else this.enterOverview();
  }

  exitOverview() { this.enterPlay(); }

  selectOverviewFloor() {
    this.cameraMgr.orbit.target.copy(OFFICE_CENTER);
  }

  /** Hide signs & labels that are too far away to read (each one is a draw call) */
  cullSmallDetails() {
    if (!this.smallDetails) {
      this.smallDetails = [];
      this.scene.traverse((o) => { if (o.name === 'sign' || o.userData.isLabel) this.smallDetails.push(o); });
    }
    const p = this.camera.position;
    const labelsOn = this.settings.values.labels;
    const wp = (this._tmpV ??= new THREE.Vector3());
    for (const o of this.smallDetails) {
      o.getWorldPosition(wp);
      const far = o.userData.isLabel ? 30 : 14;
      const d2 = wp.distanceToSquared(p);
      // labels right next to the camera only clutter the view (you're already in that room)
      o.visible = d2 < far * far && (!o.userData.isLabel || (labelsOn && d2 > 25));
    }
  }

  // ------------------------------------------------------------ tour
  startTour() {
    if (this.mode !== 'play') this.enterPlay();
    this.hud.closePanels();
    this.tour.start(0);
  }

  stopTour() {
    this.tour.stop();
    this.chat?.finishTyping(); // stop her narration too
    this.hud.toast('Guided tour ended — you are free to explore.', 'info');
  }

  // ------------------------------------------------------------ actions
  teleport(d) {
    if (this.tour.active) this.tour.stop();
    if (this.mode !== 'play') this.enterPlay();
    gsap.to(this.fadeEl, {
      opacity: 1, duration: 0.25, onComplete: () => {
        this.player.teleport(d.x, levelY(d.level), d.z, d.yaw);
        gsap.to(this.fadeEl, { opacity: 0, duration: 0.4, delay: 0.05 });
      },
    });
    this.capturePointer();
  }

  interact() {
    if (this.mode !== 'play' || this.modalOpen || this.chat?.isOpen || this.info?.isOpen) return;
    this.interactions.trigger();
  }

  fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => { });
  }

  capturePointer() {
    if (this.mode === 'play' && !this.modalOpen && !this.chat?.isOpen && !this.hud?.anyPanelOpen()) this.player.lock();
  }

  releasePointer() {
    if (this.player?.locked) {
      this.suppressPause = true;
      this.player.unlock();
    }
  }

  applySetting(k, v, initial = false) {
    if (k === 'quality') {
      this.rendererMgr.applyQuality(v);
      this.crowd?.setOccupancy(QUALITY_PRESETS[v]?.crowd ?? 0.8, QUALITY_PRESETS[v]?.crowdLive ?? 11);
      if (!initial) this.hud.toast(`Graphics quality: ${v}`, 'info', 1800);
    }
    if (k === 'labels') this.world.labels.forEach((s) => { s.visible = v; });
    if (k === 'employees') this.crowd?.setVisible(v);
    if (k === 'sensitivity') this.player.sensitivity = v;
  }

  buildPause() {
    this.fadeEl = el('<div class="fade"></div>');
    document.body.appendChild(this.fadeEl);
    this.pauseEl = el(`
      <div class="pause hidden"><div class="card glass">
        <h2>Paused</h2>
        <div style="color:var(--muted);font-size:14px">Interactive 3D Office Tour · Developed by Wasif Ahmed</div>
        <div class="keys">
          <div><span class="kbd">W A S D</span> Walk</div><div><span class="kbd">Mouse</span> Turn the camera</div>
          <div><span class="kbd">Shift</span> Run</div><div><span class="kbd">E</span> Info · doors auto-open</div>
          <div><span class="kbd">Esc</span> Release mouse</div><div><span class="kbd">M</span> Departments menu</div>
          <div><span class="kbd">O</span> Floor overview</div><div><span class="kbd">T</span> Guided tour</div>
        </div>
        <button class="btn primary">Click to continue exploring</button>
      </div></div>`);
    this.ui.appendChild(this.pauseEl);
    this.pauseEl.querySelector('.btn').onclick = () => { this.showPause(false); this.capturePointer(); };
    this.player.onUnlock = () => {
      if (this.suppressPause) { this.suppressPause = false; return; }
      if (this.mode === 'play' && !this.modalOpen && !this.tour.active) this.showPause(true);
    };
    this.player.onLock = () => this.showPause(false);
  }

  showPause(on, first = false) {
    this.pauseEl.querySelector('h2').textContent = first ? 'Ready to explore' : 'Paused';
    this.pauseEl.querySelector('.btn').textContent = first ? 'Click to start — move the mouse to turn the camera' : 'Click to continue exploring';
    this.pauseEl.classList.toggle('hidden', !on);
    if (on) this.releasePointer();
  }

  bindInput() {
    this.rendererMgr.domElement.addEventListener('click', () => {
      if (this.mode === 'play' && !this.player.locked) { this.hud.closePanels(); this.capturePointer(); }
    });
    addEventListener('keydown', (e) => {
      if (!this.started || e.repeat) return;
      // typing in the chat box must never trigger game hot-keys
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Escape') { if (this.info?.isOpen) this.info.close(); else if (this.chat?.isOpen) this.chat.close(); return; }
      if (e.code === 'KeyC') { this.chat?.toggle(); return; }
      if (e.code === 'KeyE') this.interact();
      if (e.code === 'KeyM') this.hud.togglePanel('menu');
      if (e.code === 'KeyO') this.toggleOverview();
      if (e.code === 'KeyT') (this.tour.active ? this.stopTour() : this.startTour());
      if (e.code === 'KeyP' && this.tour.active) this.tour.togglePause();
      if (e.code === 'KeyN') this.chat?.skip();
      if (e.code === 'KeyF') this.fullscreen();
    });
  }

  /** per-frame work for employees + receptionist (cheap: pooled avatars, animation level-of-detail) */
  updatePeople(dt) {
    const rec = this.receptionist;
    if (!rec) return;
    this.crowd.update(dt, this.player.feet, this.camera);
    rec.update(dt, this.player.feet, this.camera);
    this.recMarker.x = rec.x;
    this.recMarker.z = rec.z;
    // after guiding: go back to the desk once the visitor has moved on
    if (rec.state === 'arrived') {
      const far = Math.hypot(this.player.feet.x - rec.x, this.player.feet.z - rec.z) > 14;
      this.arrivedIdle = far ? this.arrivedIdle + dt : 0;
      if (this.arrivedIdle > 6) { this.arrivedIdle = 0; rec.returnToPost(); }
    }
  }

  /**
   * Dynamic resolution keeps the frame rate up on weaker GPUs. It only changes the
   * render size (no shader recompilation), so it can never cause a freeze.
   */
  adaptResolution(fps) {
    const f = this.fps;
    if (!this.started || document.hidden) return;
    f.samples.push(fps);
    if (f.samples.length > 4) f.samples.shift();
    const now = performance.now();
    if (f.samples.length < 4 || now - f.lastChange < 2000) return;
    const avg = f.samples.reduce((s, v) => s + v, 0) / f.samples.length;
    const r = this.rendererMgr;
    let changed = false;
    if (avg < 50) changed = r.setResolutionScale(r.resolutionScale - 0.1);
    else if (avg > 58) changed = r.setResolutionScale(r.resolutionScale + 0.05);
    if (changed) { f.lastChange = now; f.samples.length = 0; }
  }

  onResize() {
    this.cameraMgr.resize();
    this.rendererMgr.resize();
    this.minimap?.resize();
  }

  // ------------------------------------------------------------ frame loop
  loop() {
    const dt = Math.min(this.clock.getDelta(), 1 / 20);
    if (this.ready) {
      const playing = this.mode === 'play';
      if (playing) this.player.update(dt);
      this.physics.step(dt);
      if (playing) {
        this.player.postStep(dt);
        this.doors.update(dt);
        const loc = this.nav.locate(this.player.feet);
        this.hud.setLocation(loc);
        this.eye.copy(this.player.feet).y += 1.6;
        this.camera.getWorldDirection(this.viewDir);
        this.hud.setPrompt(this.modalOpen ? null : this.interactions.update(this.eye, this.viewDir));
        if (this.fps.frames % 3 === 0) this.minimap.draw(this.player.feet, this.player.yaw, loc.level, false);
        if (this.fps.frames % 10 === 0) this.cullSmallDetails();
        this.sceneMgr.update(this.player.feet, 1, dt);
        this.updatePeople(dt);
      } else {
        this.sceneMgr.update(OFFICE_CENTER, 1, dt);
      }
      for (const fn of this.world.animated) fn(this.clock.elapsedTime);
      this.fps.frames++;
      this.fps.t += dt;
      if (this.fps.t > 0.5) {
        this.fps.value = Math.round(this.fps.frames / this.fps.t);
        this.fps.frames = 0;
        this.fps.t = 0;
        this.hud.setFPS(this.fps.value, this.settings.values.fps);
        this.adaptResolution(this.fps.value);
      }
    }
    this.cameraMgr.update(dt);
    this.rendererMgr.render();
  }
}

const tick = () => new Promise((r) => setTimeout(r, 16));

const app = new App();
if (import.meta.env.DEV) {
  window.__app = app;
  // test hook: drive frames with timers when the page runs in a background tab
  window.__forceTimers = () => {
    window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
    gsap.ticker.sleep();
    gsap.ticker.wake();
    app.rendererMgr.renderer.setAnimationLoop(null);
    app.rendererMgr.renderer.setAnimationLoop(() => app.loop());
  };
}

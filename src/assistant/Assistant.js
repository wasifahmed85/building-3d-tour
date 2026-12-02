import { COMPANY, FACTS, CONTACT_DOCS } from '../knowledge/company.js';
import { SERVICES, SERVICE_GROUPS, serviceById } from '../knowledge/services.js';
import { FAQ } from '../knowledge/faq.js';
import { ROLES } from '../knowledge/roles.js';
import { LOCATIONS, locationById, locationForService, placeAt } from '../knowledge/locations.js';
import { approvedProjects } from '../knowledge/portfolio.js';
import { Retriever } from './Retriever.js';
import { P, CHIPS } from './phrases.js';
import { detectScript, tokenize, hasPhrase } from './text.js';

// same order as the Guided Tour and the Explore Departments menu
const TOUR_ORDER = [
  'reception', 'operations',
  'view-opDirector', 'view-bizDev', 'view-finance', 'view-ceo', 'view-prTeam', 'view-makteck',
  'meeting', 'sales', 'workstation', 'pantry', 'kitchen',
];

/** Words that mark romanised Bangla ("Banglish") typing */
const BANGLISH = new Set(['kothay', 'amar', 'apnar', 'apnara', 'koto', 'chai', 'dekhte', 'dekhbo', 'korte', 'korbo', 'ache', 'achhe', 'ki', 'kemon', 'dhonnobad', 'jogajog', 'thikana', 'lagbe', 'hobe', 'koren', 'kore', 'bolun', 'boliye', 'niye', 'jan', 'dekhan', 'dekhao']);

const BANGLISH_STRONG = new Set(['kothay', 'amar', 'apnar', 'apnara', 'koto', 'chai', 'dekhte', 'dekhbo', 'korte', 'korbo', 'dhonnobad', 'jogajog', 'thikana', 'lagbe', 'bolun', 'boliye', 'dekhan', 'dekhao', 'kemon']);
/** Everyday words that do not name a topic — leftover (unmatched) words from this list don't trigger the hedge */
const GENERIC = new Set([
  'build', 'builds', 'make', 'makes', 'create', 'develop', 'developing', 'development', 'offer', 'offers', 'provide', 'provides', 'work', 'works', 'working', 'help', 'service', 'services',
  'company', 'team', 'teams', 'project', 'projects', 'application', 'applications', 'software', 'want', 'know', 'tell', 'show', 'give', 'need', 'looking', 'interested', 'possible', 'able',
  'business', 'customer', 'customers', 'client', 'clients', 'people', 'something', 'anything', 'thing', 'things', 'good', 'best', 'great', 'new', 'small', 'large', 'big', 'also', 'both', 'much',
  'বানান', 'বানাতে', 'বানাই', 'বানাব', 'বানাবেন', 'তৈরি', 'করেন', 'করতে', 'করা', 'চাই', 'দিন', 'দেন', 'পারেন', 'পারবেন', 'দেখতে', 'দেখান', 'জানতে', 'জানান', 'বলুন', 'কাজ', 'ব্যবসা', 'ব্যবসার', 'কোম্পানি', 'টিম', 'প্রজেক্ট', 'সার্ভিস', 'সফটওয়্যার', 'ডেভেলপমেন্ট',
]);

const ph = (list) => list.map((s) => tokenize(s, { stop: false }));
const YES = ph(['yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'please', 'of course', 'go ahead', "let's go", 'lets go', 'sounds good', 'y', 'haan', 'ji', 'jii', 'ha', 'হ্যাঁ', 'হ্যা', 'জি', 'অবশ্যই', 'ঠিক আছে', 'চলুন', 'হবে', 'ওকে', 'নিয়ে যান', 'নিয়ে চলুন', 'চলো']);
const NO = ph(['no', 'nope', 'not now', 'later', 'no thanks', 'no thank you', 'nah', 'না', 'এখন না', 'পরে', 'দরকার নেই', 'লাগবে না', 'থাক']);
const NEXT = ph(['next', 'continue', 'go on', 'keep going', 'next stop', 'পরের', 'এরপর', 'পরবর্তী', 'এগিয়ে চলুন']);
const GREET = ph(['hi', 'hello', 'hey', 'hii', 'good morning', 'good afternoon', 'good evening', 'salam', 'assalamu alaikum', 'assalamualaikum', 'as salamu alaikum', 'namaste', 'namaskar', 'হ্যালো', 'হাই', 'সালাম', 'আসসালামু আলাইকুম', 'আসসালামুআলাইকুম', 'নমস্কার', 'শুভ সকাল', 'শুভ সন্ধ্যা', 'kemon achen', 'কেমন আছেন']);
const THANKS = ph(['thanks', 'thank you', 'thank u', 'thx', 'much appreciated', 'ধন্যবাদ', 'থ্যাংকস', 'থ্যাঙ্ক ইউ', 'শুকরিয়া', 'dhonnobad']);
const BYE = ph(['bye', 'goodbye', 'good bye', 'see you', 'see ya', 'take care', 'বিদায়', 'আল্লাহ হাফেজ', 'খোদা হাফেজ', 'আসি', 'allah hafez']);
const TOUR = ph(['show me around', 'give me a tour', 'a tour', 'the tour', 'tour of the office', 'explore the office', 'explore your office', 'look around', 'walk me around', 'see the office', 'see your office', 'around the office', 'tour', 'ঘুরিয়ে দেখান', 'ঘুরিয়ে দেখাও', 'অফিস ঘুরে', 'অফিস দেখ', 'অফিস ঘুরে দেখ', 'অফিসটা দেখ', 'ট্যুর']);
const GUIDE_VERB = ph(['take me', 'bring me', 'guide me', 'walk me', 'lead me', 'escort me', 'show me the way', "let's go to", 'lets go to', 'go to the', 'navigate', 'নিয়ে যান', 'নিয়ে চলুন', 'নিয়ে যাও', 'নিয়ে চলো', 'নিয়ে যাবেন', 'দেখিয়ে দিন', 'দেখিয়ে দাও', 'চলুন']);
const WHERE = ph(['where', "where's", 'wheres', 'how do i get', 'how to reach', 'কোথায়', 'কোন দিকে', 'কোনদিকে', 'কোথায়', 'kothay']);
const SEE = ph(['see', 'meet', 'visit', 'show', 'view', 'look at', 'talk to', 'দেখতে', 'দেখান', 'দেখাও', 'দেখা', 'সাক্ষাৎ', 'মিট']);
const TEAMWORD = ph(['team', 'teams', 'developer', 'developers', 'engineer', 'engineers', 'designer', 'designers', 'people', 'staff', 'টিম', 'ডেভেলপার', 'ডেভেলপারদের', 'ডিজাইনার', 'ইঞ্জিনিয়ার', 'কর্মী']);
const HUMAN = ph(['speak with someone', 'speak to someone', 'talk to someone', 'talk with someone', 'speak with a person', 'talk to a person', 'talk to a human', 'speak to a human', 'someone about', 'speak with your team', 'talk to your team', 'talk to sales', 'কারো সাথে কথা', 'কারও সঙ্গে কথা', 'কারো সঙ্গে কথা', 'কারও সাথে কথা', 'কথা বলতে চাই', 'কথা বলতে পারি', 'কারো সাথে']);
const AGAIN = ph(['again', 'back there', 'same place', 'where i was', 'where we were', 'আবার', 'সেখানে আবার', 'আগের জায়গা']);
const LANG_BN = ph(['in bangla', 'speak bangla', 'switch to bangla', 'bangla please', 'in bengali', 'bengali please', 'বাংলায় বলুন', 'বাংলায় বলো', 'বাংলা ভাষায়', 'বাংলায়']);
const LANG_EN = ph(['in english', 'speak english', 'switch to english', 'english please', 'ইংরেজিতে বলুন', 'ইংরেজিতে', 'ইংরেজি ভাষায়']);

const anyPhrase = (q, list) => list.some((p) => hasPhrase(q, p));

/** @typedef {{label:string, send?:string, action?:object}} Chip */

export class Assistant {
  constructor() {
    this.session = this.newSession();
    const docs = [
      ...FACTS.map((f) => ({ ...f, kind: 'fact' })),
      ...CONTACT_DOCS.map((c) => ({ ...c, kind: c.id === 'careers' ? 'careers' : 'contact' })),
      ...FAQ.map((f) => ({ ...f, kind: 'faq', title: f.q })),
      ...SERVICES.map((s) => ({ ...s, kind: 'service', title: s.name })),
      ...LOCATIONS.map((l) => ({ ...l, kind: 'location', title: l.name })),
      ...ROLES.map((r) => ({ ...r, kind: 'role', title: r.name, keywords: [r.name.en, r.name.bn] })),
      {
        id: 'portfolio', kind: 'portfolio', title: { en: 'Projects and case studies', bn: 'প্রজেক্ট ও কেস স্টাডি' },
        keywords: ['project', 'projects', 'portfolio', 'case study', 'case studies', 'past work', 'previous work', 'our work', 'clients', 'client work', 'sample work', 'demo', 'প্রজেক্ট', 'পোর্টফোলিও', 'কেস স্টাডি', 'কাজের নমুনা', 'ক্লায়েন্ট', 'আগের কাজ', 'প্রজেক্টগুলো'],
      },
    ];
    this.retriever = new Retriever(docs);
  }

  newSession() {
    return { lang: 'en', langManual: false, greeted: false, destination: null, visited: new Set(), pending: null, topic: null, tourQueue: [], turns: 0, guiding: null };
  }

  reset() { this.session = this.newSession(); }

  setLang(lang, manual = true) {
    this.session.lang = lang;
    if (manual) this.session.langManual = true;
  }

  get lang() { return this.session.lang; }

  // ------------------------------------------------------------------ helpers
  L(obj) { return typeof obj === 'string' ? obj : (obj?.[this.session.lang] ?? obj?.en ?? ''); }
  T(phrase, ...args) {
    const v = P[phrase][this.session.lang] ?? P[phrase].en;
    return typeof v === 'function' ? v(...args) : v;
  }
  chip(key, extra) { return { label: this.L(CHIPS[key]), ...extra }; }
  reply(text, { chips = [], actions = [], topic, link } = {}) {
    if (topic) this.session.topic = topic;
    return { text, chips, actions, lang: this.session.lang, link };
  }

  detectLang(text) {
    const s = this.session;
    const script = detectScript(text);
    if (script === 'bn') { s.lang = 'bn'; return; }
    if (script === 'en') {
      const toks = tokenize(text, { stop: false });
      const strong = toks.filter((t) => BANGLISH_STRONG.has(t)).length;
      const weak = toks.filter((t) => BANGLISH.has(t)).length;
      if (!s.langManual) s.lang = strong >= 1 || weak >= 2 ? 'bn' : 'en';
    }
  }

  // ------------------------------------------------------------------ greeting
  greeting() {
    const s = this.session;
    if (!s.greeted) {
      s.greeted = true;
      return this.reply(this.T('greetingFull'), { chips: this.homeChips() });
    }
    const dest = s.destination ? locationById(s.destination) : null;
    if (dest && dest.id !== 'reception') {
      s.pending = { type: 'guide', dest: dest.id };
      return this.reply(this.T('remember', this.L(dest.name)), { chips: [this.chip('yes', { send: 'yes' }), this.chip('no', { send: 'no' })] });
    }
    return this.reply(this.T('greetingBack'), { chips: this.homeChips() });
  }

  homeChips() {
    return [
      this.chip('explore', { send: this.session.lang === 'bn' ? 'অফিস ঘুরিয়ে দেখান' : 'Show me around the office' }),
      this.chip('services', { send: this.session.lang === 'bn' ? 'আপনাদের সার্ভিসগুলো কী কী?' : 'What services do you offer?' }),
      this.chip('project', { send: this.session.lang === 'bn' ? 'আমি একটি প্রজেক্ট নিয়ে আলোচনা করতে চাই' : 'I want to discuss a project' }),
      this.chip('teams', { send: this.session.lang === 'bn' ? 'আমি টিম দেখতে চাই' : 'I want to meet a team' }),
    ];
  }

  // ------------------------------------------------------------------ guide hooks (called by the 3D side)
  guideReply(locId, { viaService = false, tour = false } = {}) {
    const s = this.session;
    const loc = locationById(locId);
    s.pending = null;
    s.guiding = loc.id;
    s.destination = loc.id; // remembered for the rest of the visit
    s.tourMode = tour; // auto-visit: she keeps going stop by stop after each full introduction
    const text = tour ? this.T('tourStart', placeAt(loc, this.session.lang)) : this.T('guideStart', placeAt(loc, this.session.lang));
    return this.reply(text, {
      actions: [{ type: 'guide', dest: loc.id, viaService }],
      chips: [this.chip('stop', { send: this.session.lang === 'bn' ? 'এখানেই থামুন' : 'Stop here' })],
    });
  }

  /** Receptionist reached the destination */
  arrived(locId, { viaService = false } = {}) {
    const s = this.session;
    const loc = locationById(locId);
    s.guiding = null;
    s.destination = loc.id;
    s.visited.add(loc.id);
    s.tourQueue = s.tourQueue.filter((id) => id !== loc.id);
    let text = this.L(loc.intro);
    if (viaService) text += ` ${this.T('workspaceNote')}`;
    const next = this.nextStop();
    const chips = [];
    if (next && s.tourMode) {
      // auto-visit: finish this room's introduction, then walk on by herself (the 3D side waits for the speech to end + a short look-around)
      s.pending = null;
      s.guiding = next.id;
      text += ` ${this.T('tourNext', placeAt(next, s.lang))}`;
      chips.push(this.chip('stop', { send: s.lang === 'bn' ? 'এখানেই থামুন' : 'Stop here' }));
      return this.reply(text, { chips, actions: [{ type: 'gesture', name: 'talk' }, { type: 'guide', dest: next.id, tour: true, delay: 400 }] });
    }
    if (next) {
      s.pending = { type: 'guide', dest: next.id };
      text += ` ${this.T('guideNext', this.L(next.name))}`;
      chips.push(this.chip('yes', { send: 'yes' }), this.chip('contact', { send: this.session.lang === 'bn' ? 'যোগাযোগের তথ্য' : 'Contact details' }));
    } else {
      s.tourMode = false;
      s.pending = loc.id === 'reception' ? null : { type: 'guide', dest: 'reception' };
      text += ` ${this.T('guideEnd')}`;
      chips.push(this.chip('backToReception', { send: this.session.lang === 'bn' ? 'রিসিপশনে ফিরুন' : 'Back to Reception' }), ...this.homeChips().slice(1, 3));
    }
    return this.reply(text, { chips, actions: [{ type: 'gesture', name: 'talk' }] });
  }

  nextStop() {
    const s = this.session;
    const queue = s.tourQueue.length ? s.tourQueue : TOUR_ORDER.filter((id) => !s.visited.has(id));
    const id = queue.find((i) => i !== s.destination && i !== 'reception' && locationById(i)?.visitable);
    return id ? locationById(id) : null;
  }

  // ------------------------------------------------------------------ main entry
  /** @returns {object} reply: { text, chips, actions, lang, link } */
  ask(text) {
    const s = this.session;
    s.turns++;
    this.detectLang(text);
    const q = tokenize(text, { stop: false });
    const qSig = tokenize(text);
    if (!q.length) return this.reply(this.T('fallback'), { chips: this.homeChips() });

    // --- language commands
    if (anyPhrase(q, LANG_BN) && q.length <= 5) { this.setLang('bn'); return this.reply(this.T('langSet'), { chips: this.homeChips() }); }
    if (anyPhrase(q, LANG_EN) && q.length <= 5) { this.setLang('en'); return this.reply(this.T('langSet'), { chips: this.homeChips() }); }

    const short = q.length <= 5;
    // --- yes / no / next for a pending offer
    if (s.pending && short) {
      if (anyPhrase(q, YES) || anyPhrase(q, NEXT)) {
        const p = s.pending;
        s.pending = null;
        if (p.type === 'guide') return this.guideReply(p.dest, { viaService: !!p.viaService, tour: false });
      }
      if (anyPhrase(q, NO)) { s.pending = null; return this.reply(this.T('noThanks'), { chips: this.homeChips() }); }
    }
    if (short && s.guiding && /^(stop|wait|halt|থামুন|থামো|এখানেই|stop here)/.test(text.trim().toLowerCase())) {
      s.guiding = null;
      return this.reply(this.T('guideStopped'), { actions: [{ type: 'stopGuide' }], chips: this.homeChips() });
    }

    // --- small talk
    if (short && anyPhrase(q, GREET) && !anyPhrase(q, TOUR)) return s.turns <= 1 ? this.greeting() : this.reply(this.T('hello'), { chips: this.homeChips() });
    if (short && anyPhrase(q, THANKS)) return this.reply(this.T('thanks'), { chips: this.homeChips() });
    if (short && anyPhrase(q, BYE)) return this.reply(this.T('bye'));
    if (short && anyPhrase(q, YES) && !s.pending) return this.reply(this.T('yesNoPending'), { chips: this.homeChips() });
    if (short && anyPhrase(q, NO) && !s.pending) return this.reply(this.T('noThanks'), { chips: this.homeChips() });

    // --- go back to a remembered destination
    if (s.destination && anyPhrase(q, AGAIN) && q.length <= 7) return this.guideReply(s.destination);

    // --- "show me around"
    if (anyPhrase(q, TOUR) && !this.locationHit(text)) {
      s.tourQueue = TOUR_ORDER.filter((id) => id !== 'reception' && locationById(id)?.visitable);
      const first = locationById(s.tourQueue[0]);
      return this.guideReply(first.id, { tour: true });
    }

    // --- speak with a person (custom project)
    if (anyPhrase(q, HUMAN)) {
      return this.reply(this.T('humanContact', COMPANY.email, COMPANY.phone), {
        chips: [this.chip('leave', { action: { type: 'panel', panel: 'enquiry' } }), this.chip('contact', { send: this.session.lang === 'bn' ? 'যোগাযোগের তথ্য' : 'Contact details' }), this.chip('website', { action: { type: 'openUrl', url: COMPANY.pages.contact } })],
        link: COMPANY.pages.contact,
      });
    }

    // --- retrieval
    const res = this.retriever.search(text);
    const best = res[0];
    const wantsGuide = anyPhrase(q, GUIDE_VERB);
    const asksWhere = anyPhrase(q, WHERE);
    const teamWord = anyPhrase(q, TEAMWORD);
    const seeVerb = anyPhrase(q, SEE);

    // the visitor named a place → location answer (or start guiding)
    const locHit = res.find((r) => r.doc.kind === 'location');
    const svcHit = res.find((r) => r.doc.kind === 'service');
    let pick = best;
    if (locHit && (wantsGuide || asksWhere) && locHit.score >= (best?.score ?? 0) * 0.45) pick = locHit;
    // "I want to see the web development team" → service answer + offer to show the workspace
    else if (svcHit && teamWord && (seeVerb || wantsGuide) && svcHit.score >= (best?.score ?? 0) * 0.55) pick = svcHit;

    // the generic "what services do you offer" overview must never beat a specific service the visitor named
    if (pick?.doc.id === 'faq-services' && svcHit) pick = svcHit;

    if (!pick || pick.score < 2.4) return this.fallback();
    return this.answer(pick, { wantsGuide, asksWhere, text, qSig });
  }

  locationHit(text) {
    const r = this.retriever.search(text, { kinds: ['location'] })[0];
    return r && r.score >= 3 ? r : null;
  }

  fallback() {
    this.session.pending = null;
    return this.reply(this.T('fallback'), { chips: [this.chip('contact', { send: this.session.lang === 'bn' ? 'যোগাযোগের তথ্য' : 'Contact details' }), ...this.homeChips().slice(0, 2)] });
  }

  answer(hit, ctx) {
    const { doc, coverage } = hit;
    // hedge when the question mostly isn't covered by the matched document — a capability must never
    // be implied by a loose keyword match ("blockchain app" → mobile apps)
    const topicWords = (hit.unmatched ?? []).filter((t) => t.length >= 4 && !GENERIC.has(t));
    const hedge = ['service', 'role', 'faq'].includes(doc.kind) && coverage < 0.67 && topicWords.length > 0;
    const lead = hedge ? `${this.T('partial')}\n` : '';
    switch (doc.kind) {
      case 'service': return this.serviceAnswer(doc, lead, ctx);
      case 'location': return this.locationAnswer(doc, ctx);
      case 'role': return this.roleAnswer(doc);
      case 'portfolio': return this.portfolioAnswer();
      case 'careers':
        return this.reply(this.L(doc.answer), { chips: [this.chip('website', { action: { type: 'openUrl', url: COMPANY.pages.contact } }), this.chip('contact', { send: this.session.lang === 'bn' ? 'যোগাযোগের তথ্য' : 'Contact details' })], link: doc.link });
      case 'contact':
        return this.reply(lead + this.L(doc.answer), { chips: [this.chip('website', { action: { type: 'openUrl', url: doc.link ?? COMPANY.pages.contact } }), this.chip('services', { send: this.session.lang === 'bn' ? 'আপনাদের সার্ভিসগুলো কী কী?' : 'What services do you offer?' })], link: doc.link });
      case 'faq':
        if (doc.id === 'faq-services') return this.servicesOverview(this.L(doc.answer));
        return this.reply(lead + this.L(doc.answer), { chips: [this.chip('contact', { send: this.session.lang === 'bn' ? 'যোগাযোগের তথ্য' : 'Contact details' }), this.chip('services', { send: this.session.lang === 'bn' ? 'আপনাদের সার্ভিসগুলো কী কী?' : 'What services do you offer?' })], link: doc.link });
      default: // fact
        return this.reply(lead + this.L(doc.answer), { chips: this.homeChips() });
    }
  }

  servicesOverview(intro) {
    const chips = SERVICE_GROUPS.map((g) => ({ label: this.L(g.name), action: { type: 'panel', panel: 'serviceGroup', id: g.id } }));
    return this.reply(`${intro}\n${this.T('servicesIntro')}`, { chips, topic: { type: 'services' } });
  }

  serviceAnswer(svc, lead, ctx) {
    const s = this.session;
    const loc = locationForService(svc.id);
    const lines = [`${this.L(svc.name)}: ${this.L(svc.summary)}`];
    const builds = svc.builds?.[s.lang] ?? svc.builds?.en;
    if (builds?.length) lines.push(`${this.T('typical')} ${builds.slice(0, 3).join('; ')}.`);
    let text = lead + lines.join('\n');
    const chips = [];
    if (loc?.visitable) {
      text += `\n${this.T('guideOfferWorkspace', placeAt(loc, s.lang))}`;
      s.pending = { type: 'guide', dest: loc.id, viaService: true };
      chips.push(this.chip('yes', { send: 'yes' }));
    }
    chips.push(
      this.chip('details', { action: { type: 'panel', panel: 'service', id: svc.id } }),
      this.chip('cases', { send: s.lang === 'bn' ? 'আপনাদের প্রজেক্টগুলো দেখতে পারি?' : 'Can I see your projects?' }),
    );
    return this.reply(text, { chips, topic: { type: 'service', id: svc.id }, link: svc.url });
  }

  locationAnswer(loc, ctx) {
    const s = this.session;
    if (!loc.visitable) {
      s.pending = null;
      const op = locationById('operations');
      return this.reply(`${this.L(loc.where)} ${this.T('cantVisit')}`, {
        chips: [
          { label: this.L(op.name), send: s.lang === 'bn' ? 'আমাকে অপারেশনস এলাকায় নিয়ে যান' : 'Take me to the Operations area' },
          this.chip('services', { send: s.lang === 'bn' ? 'আপনাদের সার্ভিসগুলো কী কী?' : 'What services do you offer?' }),
        ],
      });
    }
    if (ctx.wantsGuide) return this.guideReply(loc.id);
    s.pending = { type: 'guide', dest: loc.id };
    return this.reply(`${this.L(loc.where)} ${this.T('guideOffer', placeAt(loc, s.lang))}`, {
      chips: [this.chip('yes', { send: 'yes' }), this.chip('no', { send: 'no' })],
    });
  }

  roleAnswer(role) {
    const s = this.session;
    const svcs = role.services.map((id) => serviceById(id)).filter(Boolean).map((x) => this.L(x.name));
    const op = locationById('operations');
    s.pending = { type: 'guide', dest: op.id, viaService: true };
    return this.reply(`${this.L(role.name)} — ${this.L(role.does)} (${svcs.join(', ')}). ${this.T('guideOfferWorkspace', placeAt(op, s.lang))}`, {
      chips: [this.chip('yes', { send: 'yes' }), { label: this.L(role.name), action: { type: 'panel', panel: 'role', id: role.id } }],
    });
  }

  portfolioAnswer() {
    const list = approvedProjects();
    if (!list.length) {
      return this.reply(this.T('portfolio'), {
        chips: [this.chip('website', { action: { type: 'openUrl', url: COMPANY.pages.caseStudy } }), this.chip('services', { send: this.session.lang === 'bn' ? 'আপনাদের সার্ভিসগুলো কী কী?' : 'What services do you offer?' })],
        link: COMPANY.pages.caseStudy,
        actions: [],
      });
    }
    return this.reply(list.map((p) => `• ${p.title} — ${p.description}`).join('\n'), {
      chips: [{ label: this.L(CHIPS.cases), action: { type: 'panel', panel: 'portfolio' } }],
      link: COMPANY.pages.caseStudy,
    });
  }
}

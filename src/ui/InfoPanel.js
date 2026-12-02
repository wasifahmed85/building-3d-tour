import gsap from 'gsap';
import { el } from './WelcomeScreen.js';
import { COMPANY, FACTS } from '../knowledge/company.js';
import { SERVICES, SERVICE_GROUPS, serviceById, groupById } from '../knowledge/services.js';
import { ROLES, roleById, ROLE_DISCLAIMER } from '../knowledge/roles.js';
import { approvedProjects } from '../knowledge/portfolio.js';
import { roster, submitEnquiry } from '../knowledge/roster.js';

const UI = {
  close: { en: 'Close', bn: 'বন্ধ করুন' },
  open: { en: 'Open on maktechgroup.com', bn: 'maktechgroup.com-এ খুলুন' },
  ask: { en: 'Ask the receptionist', bn: 'রিসিপশনিস্টকে জিজ্ঞাসা করুন' },
  build: { en: 'Typical work includes', bn: 'সাধারণত যেসব কাজ থাকে' },
  tech: { en: 'Technologies', bn: 'প্রযুক্তি' },
  related: { en: 'Related services', bn: 'সংশ্লিষ্ট সার্ভিস' },
  services: { en: 'Our services', bn: 'আমাদের সার্ভিস' },
  portfolio: { en: 'Projects and case studies', bn: 'প্রজেক্ট ও কেস স্টাডি' },
  roleKicker: { en: 'Role category · illustration', bn: 'পদের ধরন · উদাহরণ' },
  svcKicker: { en: 'MAKTECH service', bn: 'MAKTECH সার্ভিস' },
  noPortfolio: {
    en: `MAKTECH's published case studies are on our website. This virtual tour does not present project results itself — only content that has been verified and approved for display can appear here.`,
    bn: 'MAKTECH-এর প্রকাশিত কেস স্টাডিগুলো আমাদের ওয়েবসাইটে আছে। এই ভার্চুয়াল ট্যুর নিজে কোনো প্রজেক্টের ফলাফল দেখায় না — শুধু যাচাই ও অনুমোদিত কনটেন্টই এখানে আসতে পারে।',
  },
  openCases: { en: 'View case studies on the website', bn: 'ওয়েবসাইটে কেস স্টাডি দেখুন' },
  contactTitle: { en: 'Contact MAKTECH', bn: 'MAKTECH-এর সঙ্গে যোগাযোগ' },
  email: { en: 'Email', bn: 'ইমেইল' },
  phone: { en: 'Phone', bn: 'ফোন' },
  address: { en: 'Office', bn: 'অফিস' },
  careers: { en: 'Careers', bn: 'ক্যারিয়ার' },
  consult: { en: 'Book a free consultation', bn: 'বিনামূল্যে কনসালটেশন বুক করুন' },
  source: { en: 'Source', bn: 'সূত্র' },
};

/** Modal "presentation" panels fed ONLY by /knowledge */
export class InfoPanel {
  constructor(root, { app, getLang, onAsk }) {
    this.app = app;
    this.getLang = getLang;
    this.onAsk = onAsk;
    this.root = root;
    this.node = null;
  }

  get isOpen() { return !!this.node; }
  t(k) { const l = this.getLang(); return UI[k][l] ?? UI[k].en; }
  L(o) { const l = this.getLang(); return typeof o === 'string' ? o : o?.[l] ?? o?.en ?? ''; }

  open(panel, id) {
    this.close(true);
    const build = {
      serviceGroup: () => this.groupView(id),
      service: () => this.serviceView(id),
      role: () => this.roleView(id),
      portfolio: () => this.portfolioView(),
      services: () => this.overviewView(),
      company: () => this.companyView(),
      employee: () => this.employeeView(id),
      enquiry: () => this.enquiryView(),
    }[panel];
    if (!build) return;
    const { kicker, title, html, link, askText, mount } = build();
    this.node = el(`
      <div class="modal-back info-back"><div class="modal glass info-modal" role="dialog" aria-modal="true">
        <div class="tour-head"><span class="info-kicker"></span><button class="icon-btn info-x" aria-label="${this.t('close')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <h3 class="info-title"></h3>
        <div class="info-body"></div>
        <div class="info-actions"></div>
      </div></div>`);
    this.node.querySelector('.info-kicker').textContent = kicker;
    this.node.querySelector('.info-title').textContent = title;
    this.node.querySelector('.info-body').innerHTML = html;
    const actions = this.node.querySelector('.info-actions');
    const add = (label, cls, fn) => { const b = el(`<button class="btn small ${cls}"></button>`); b.textContent = label; b.onclick = fn; actions.appendChild(b); };
    if (link) add(this.t('open'), '', () => window.open(link, '_blank', 'noopener'));
    if (askText) add(this.t('ask'), 'primary', () => { this.close(); this.onAsk?.(askText); });
    add(this.t('close'), '', () => this.close());
    this.node.querySelector('.info-x').onclick = () => this.close();
    this.node.onclick = (e) => { if (e.target === this.node) this.close(); };
    this.node.querySelectorAll('[data-open]').forEach((a) => { a.onclick = () => this.open(a.dataset.open, a.dataset.id); });
    this.root.appendChild(this.node);
    mount?.(this.node);
    this.app.modalOpen = true;
    this.app.releasePointer();
    gsap.from(this.node.querySelector('.modal'), { scale: 0.95, opacity: 0, duration: 0.28, ease: 'power3.out' });
  }

  close(silent = false) {
    if (!this.node) return;
    this.node.remove();
    this.node = null;
    if (!silent) { this.app.modalOpen = false; this.app.capturePointer(); }
  }

  // ------------------------------------------------------------------ views
  serviceBlock(s) {
    const builds = s.builds?.[this.getLang()] ?? s.builds?.en;
    return `<div class="svc"><h4>${this.L(s.name)}</h4><p>${this.L(s.summary)}</p>${builds ? `<div class="svc-sub">${this.t('build')}</div><ul>${builds.map((b) => `<li>${b}</li>`).join('')}</ul>` : ''}${s.tech?.length ? `<div class="svc-tags">${s.tech.map((x) => `<span class="chip">${x}</span>`).join('')}</div>` : ''}</div>`;
  }

  groupView(id) {
    const g = groupById(id);
    return {
      kicker: this.t('svcKicker'), title: this.L(g.name),
      html: `<p class="info-lead">${this.L(g.blurb)}</p>${g.services.map((sid) => this.serviceBlock(serviceById(sid))).join('')}`,
      link: serviceById(g.services[0]).url, askText: this.L(g.name),
    };
  }

  serviceView(id) {
    const s = serviceById(id);
    return { kicker: this.t('svcKicker'), title: this.L(s.name), html: this.serviceBlock(s), link: s.url, askText: this.L(s.name) };
  }

  overviewView() {
    return {
      kicker: 'MAKTECH', title: this.t('services'),
      html: `<div class="grid-links">${SERVICE_GROUPS.map((g) => `<button class="list-btn" data-open="serviceGroup" data-id="${g.id}"><b>${this.L(g.name)}</b><span>${this.L(g.blurb)}</span></button>`).join('')}</div>`,
      link: COMPANY.pages.services, askText: this.t('services'),
    };
  }

  roleView(id) {
    const r = roleById(id);
    const svcs = r.services.map((sid) => serviceById(sid)).filter(Boolean);
    return {
      kicker: this.t('roleKicker'), title: this.L(r.name),
      html: `<p class="info-lead">${this.L(r.does)}</p>
        ${r.tools.length ? `<div class="svc-sub">${this.t('tech')}</div><div class="svc-tags">${r.tools.map((x) => `<span class="chip">${x}</span>`).join('')}</div>` : ''}
        <div class="svc-sub">${this.t('related')}</div><div class="grid-links">${svcs.map((s) => `<button class="list-btn" data-open="service" data-id="${s.id}"><b>${this.L(s.name)}</b></button>`).join('')}</div>
        <p class="info-note">${this.L(ROLE_DISCLAIMER)}</p>`,
      askText: this.L(r.name),
    };
  }

  employeeView(id) {
    const e = roster.byId.get(id);
    if (!e) return this.overviewView();
    const r = roleById(e.roleId);
    const bn = this.getLang() === 'bn';
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return {
      kicker: esc(e.department) || 'MAKTECH', title: e.name,
      html: `<p class="info-lead">${esc(e.title)}</p>${(bn && e.bioBn) || e.bio ? `<p>${esc(bn && e.bioBn ? e.bioBn : e.bio)}</p>` : ''}${r ? `<div class="svc-sub">${this.t('related')}</div><div class="grid-links">${r.services.map((sid) => serviceById(sid)).filter(Boolean).map((s) => `<button class="list-btn" data-open="service" data-id="${s.id}"><b>${this.L(s.name)}</b></button>`).join('')}</div>` : ''}`,
      askText: this.L(r?.name ?? e.title),
    };
  }

  enquiryView() {
    const bn = this.getLang() === 'bn';
    const tx = (en, b) => (bn ? b : en);
    return {
      kicker: 'MAKTECH', title: tx('Leave your details', 'আপনার তথ্য দিন'),
      html: `<p class="info-lead">${tx('Tell our team about your project and we will get back to you. Only the MAKTECH team sees this.', 'আপনার প্রজেক্টের কথা জানান, আমাদের টিম যোগাযোগ করবে। শুধু MAKTECH টিম এটি দেখতে পায়।')}</p>
        <form class="enq" novalidate>
          <input name="name" maxlength="120" placeholder="${tx('Your name *', 'আপনার নাম *')}" required>
          <input name="email" type="email" maxlength="160" placeholder="${tx('Email', 'ইমেইল')}">
          <input name="phone" maxlength="40" placeholder="${tx('Phone', 'ফোন')}">
          <input name="company" maxlength="160" placeholder="${tx('Company (optional)', 'প্রতিষ্ঠান (ঐচ্ছিক)')}">
          <textarea name="message" rows="3" maxlength="1500" placeholder="${tx('What would you like to build or ask?', 'আপনি কী তৈরি করতে বা জানতে চান?')}"></textarea>
          <label class="enq-consent"><input type="checkbox" name="consent"> <span>${tx('I agree that MAKTECH may store these details and contact me about my enquiry.', 'আমি সম্মত যে MAKTECH এই তথ্য সংরক্ষণ করতে এবং আমার অনুসন্ধান নিয়ে যোগাযোগ করতে পারে।')}</span></label>
          <div class="enq-msg" role="status"></div>
          <button class="btn primary small" type="submit">${tx('Send', 'পাঠান')}</button>
        </form>`,
      mount: (node) => {
        const f = node.querySelector('.enq');
        const msg = f.querySelector('.enq-msg');
        f.addEventListener('keydown', (ev) => ev.stopPropagation());
        f.onsubmit = async (ev) => {
          ev.preventDefault();
          const v = Object.fromEntries(new FormData(f));
          if (!v.name?.trim() || (!v.email?.trim() && !v.phone?.trim())) { msg.textContent = tx('Please enter your name and an email or phone.', 'অনুগ্রহ করে নাম এবং ইমেইল বা ফোন দিন।'); return; }
          if (!f.consent.checked) { msg.textContent = tx('Please tick the consent box.', 'অনুগ্রহ করে সম্মতি বক্সে টিক দিন।'); return; }
          msg.textContent = '…';
          try {
            await submitEnquiry({ ...v, consent: true, lang: this.getLang() });
            f.innerHTML = `<p class="info-lead">${tx('Thank you! Our team will contact you soon.', 'ধন্যবাদ! আমাদের টিম শীঘ্রই আপনার সঙ্গে যোগাযোগ করবে।')}</p>`;
          } catch (err) { msg.textContent = err.message; }
        };
        f.name.focus();
      },
    };
  }

  portfolioView() {
    const list = approvedProjects();
    const body = list.length
      ? list.map((p) => `<div class="svc"><h4>${p.title}</h4><p>${p.description}</p>${p.techStack?.length ? `<div class="svc-tags">${p.techStack.map((x) => `<span class="chip">${x}</span>`).join('')}</div>` : ''}<a href="${p.url}" target="_blank" rel="noopener noreferrer">${this.t('source')}: ${p.url}</a></div>`).join('')
      : `<p class="info-lead">${this.t('noPortfolio')}</p>`;
    return { kicker: 'MAKTECH', title: this.t('portfolio'), html: body, link: COMPANY.pages.caseStudy, askText: this.t('portfolio') };
  }

  companyView() {
    const about = FACTS.find((f) => f.id === 'about');
    return {
      kicker: 'MAKTECH', title: this.t('contactTitle'),
      html: `<p class="info-lead">${this.L(about.answer)}</p>
        <dl class="kv"><dt>${this.t('email')}</dt><dd><a href="mailto:${COMPANY.email}">${COMPANY.email}</a></dd>
        <dt>${this.t('phone')}</dt><dd>${COMPANY.phone}</dd>
        <dt>${this.t('address')}</dt><dd>${this.getLang() === 'bn' ? COMPANY.office.addressBn : COMPANY.office.address}</dd>
        <dt>${this.t('careers')}</dt><dd><a href="mailto:${COMPANY.careersEmail}">${COMPANY.careersEmail}</a></dd></dl>`,
      link: COMPANY.pages.contact, askText: this.t('consult'),
    };
  }
}

export { SERVICES, ROLES };

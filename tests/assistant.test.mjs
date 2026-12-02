// Run: node tests/assistant.test.mjs   (pure logic — no browser needed)
import { Assistant } from '../src/assistant/Assistant.js';

const FALLBACK_EN = "I don't have verified information about that yet, but you can contact our team at info@maktechgroup.com.";
let fail = 0;
const a = new Assistant();

function t(q, check, { lang, reset = false } = {}) {
  if (reset) a.reset();
  if (lang) a.setLang(lang);
  const r = a.ask(q);
  const ok = check(r);
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${r.lang}] ${q}\n      → ${r.text.replace(/\n/g, ' ⏎ ').slice(0, 230)}${r.actions.length ? '  actions=' + JSON.stringify(r.actions) : ''}`);
  return r;
}
const has = (s) => (r) => r.text.toLowerCase().includes(s.toLowerCase());
const all = (...fs) => (r) => fs.every((f) => f(r));
const guide = (dest) => (r) => r.actions.some((x) => x.type === 'guide' && (!dest || x.dest === dest));
const pendingGuide = (dest) => () => a.session.pending?.type === 'guide' && (!dest || a.session.pending.dest === dest);

console.log('--- greeting');
const g = a.greeting();
console.log(g.text);
if (!g.text.startsWith("Welcome to MAKTECH! We're a software development and IT services company based in Dhaka, Bangladesh.")) { fail++; console.log('FAIL greeting'); }
const g2 = a.greeting();
if (g2.text === g.text) { fail++; console.log('FAIL repeated greeting'); } else console.log('PASS no repeated full greeting →', g2.text);

console.log('--- brief questions (EN)');
t('What does MAKTECH do?', has('software development'), { reset: true });
t('Do you develop websites?', all(has('Full-Stack Web'), pendingGuide('operations')));
t('Can you build a mobile application?', has('Flutter'));
t('Do you work with WordPress?', has('WordPress'));
t('Can your team develop a Laravel application?', has('Laravel'));
t('Do you offer UI/UX design?', has('UI/UX'));
t('Can I see the development team?', (r) => /operations|workspace|web|full-stack/i.test(r.text));
t('Where is the meeting room?', all(has('behind Reception'), pendingGuide('meeting')));
t('Can I see your projects?', all(has('case-study'), (r) => !/NPS|award|SOC 2|80%/i.test(r.text)));
t('How can I contact your company?', all(has('info@maktechgroup.com'), has('+880 1897-669234')));
t('Do you offer SEO services?', has('SEO'));
t('Can I speak with someone about a custom software project?', all(has('consultation'), has('AI assistant')));
t('I want to see the web development team.', all(has('Web Development'), has('relevant workspace'), pendingGuide('operations')), { reset: true });

console.log('--- guided flow memory');
const y = t('yes', guide('operations'));
a.arrived('operations', { viaService: true });
t('Take me to the meeting room', guide('meeting'));
console.log('   remembered destination =', a.session.destination);

console.log('--- unknown / unsupported must NOT invent');
t('Can you build a blockchain app?', (r) => !/yes/i.test(r.text.split('.')[0]) , { reset: true });
t('What is the capital of France?', (r) => r.text === FALLBACK_EN);
t('How much does a website cost?', all(has('custom quote'), (r) => !/\$\s?\d/.test(r.text)));
t('Do you have an office in London?', (r) => r.text === FALLBACK_EN);
t('Who is your biggest client?', (r) => r.text === FALLBACK_EN || /case-study|verified/.test(r.text));
t('Tell me about the testimonials of Sarah Johnson', (r) => !/Sarah Johnson|TechFlow/.test(r.text));
t('Take me to the CEO room', all(has('private'), (r) => !guide()(r)));
t('Take me to the server room', all(has('restricted'), (r) => !guide()(r)));

console.log('--- Bangla');
t('MAKTECH কী করে?', (r) => r.lang === 'bn' && /MAKTECH/.test(r.text) && /কোম্পানি/.test(r.text), { reset: true });
t('আপনারা কি ওয়েবসাইট বানান?', (r) => r.lang === 'bn' && /ওয়েব/.test(r.text));
t('আমি মোবাইল অ্যাপ বানাতে চাই', (r) => /Flutter/.test(r.text) && r.lang === 'bn');
t('মিটিং রুম কোথায়?', (r) => r.lang === 'bn' && /মিটিং রুম/.test(r.text));
t('আপনাদের ঠিকানা কী?', (r) => /মজিদ টাওয়ার/.test(r.text));
t('যোগাযোগ করব কীভাবে?', (r) => /info@maktechgroup.com/.test(r.text));
t('এসইও সার্ভিস আছে?', (r) => /এসইও/.test(r.text));
t('আমাকে অফিস ঘুরিয়ে দেখান', (r) => guide()(r) && r.lang === 'bn');
t('ধন্যবাদ', (r) => r.lang === 'bn' && /স্বাগত|ধন্যবাদ|সাহায্য/.test(r.text));
t('আপনাদের কয়টা প্রজেক্ট আছে?', (r) => r.lang === 'bn');
t('ব্লকচেইন অ্যাপ বানান?', (r) => r.text.includes('যাচাইকৃত'));

console.log('--- hedging & specificity');
t('Can you build a blockchain app?', (r) => r.text.includes("don't have verified"), { lang: 'en', reset: true });
t('Do you do quantum computing?', (r) => r.text.includes("don't have verified"));
t('Do you offer SEO services?', (r) => /SEO/.test(r.text) && /Digital Marketing/.test(r.text));
t('Do you offer UI/UX design for startups?', (r) => /UI\/UX/.test(r.text));
t('Can you automate my business tasks using AI?', (r) => /automate repetitive tasks/.test(r.text));

console.log('--- Banglish');
t('office kothay?', (r) => /ঠিকানা|মজিদ|Majid/.test(r.text), { reset: true });
t('amar ekta website banate chai', (r) => /ওয়েব|Full-Stack|web/i.test(r.text));

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);

import { COMPANY } from '../knowledge/company.js';

/** Fixed receptionist phrases (EN / BN). Facts never live here — they come from /knowledge. */
export const P = {
  greetingFull: {
    en: "Welcome to MAKTECH! We're a software development and IT services company based in Dhaka, Bangladesh. I'm your virtual receptionist. Are you here to explore our office, learn about our services, discuss a project, or meet one of our teams?",
    bn: 'MAKTECH-এ আপনাকে স্বাগতম! আমরা ঢাকা, বাংলাদেশভিত্তিক একটি সফটওয়্যার ডেভেলপমেন্ট ও আইটি সার্ভিসেস কোম্পানি। আমি আপনার ভার্চুয়াল রিসিপশনিস্ট। আপনি কি আমাদের অফিস ঘুরে দেখতে, আমাদের সার্ভিস সম্পর্কে জানতে, কোনো প্রজেক্ট নিয়ে আলোচনা করতে, নাকি আমাদের কোনো টিমের সঙ্গে দেখা করতে এসেছেন?',
  },
  greetingBack: {
    en: 'Welcome back! How can I help you?',
    bn: 'আবার স্বাগতম! আমি কীভাবে সাহায্য করতে পারি?',
  },
  hello: {
    en: 'Hello! How can I help you today?',
    bn: 'হ্যালো! আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?',
  },
  fallback: {
    en: `I don't have verified information about that yet, but you can contact our team at ${COMPANY.email}.`,
    bn: `এই বিষয়ে আমার কাছে এখনো যাচাইকৃত তথ্য নেই, তবে আপনি আমাদের টিমের সঙ্গে ${COMPANY.email} ঠিকানায় যোগাযোগ করতে পারেন।`,
  },
  partial: {
    en: "I don't have verified information about that exact request, but here is related information:",
    bn: 'এই নির্দিষ্ট অনুরোধ সম্পর্কে আমার কাছে যাচাইকৃত তথ্য নেই, তবে সংশ্লিষ্ট তথ্য এখানে দিচ্ছি:',
  },
  thanks: { en: "You're welcome! Is there anything else I can help you with?", bn: 'আপনাকে ধন্যবাদ! আর কিছুতে কি আমি সাহায্য করতে পারি?' },
  bye: { en: 'Thank you for visiting MAKTECH! Have a wonderful day.', bn: 'MAKTECH-এ আসার জন্য ধন্যবাদ! আপনার দিনটি ভালো কাটুক।' },
  yesNoPending: { en: 'Great — what would you like to explore?', bn: 'চমৎকার — আপনি কী দেখতে বা জানতে চান?' },
  noThanks: { en: 'No problem. Ask me anything whenever you like.', bn: 'কোনো সমস্যা নেই। যখন ইচ্ছা আমাকে যেকোনো কিছু জিজ্ঞাসা করতে পারেন।' },
  langSet: { en: 'Sure — I will continue in English.', bn: 'অবশ্যই — আমি এখন থেকে বাংলায় কথা বলব।' },
  guideOffer: {
    en: (name) => `Would you like me to guide you to the ${name}?`,
    bn: (name) => `আপনি কি চান আমি আপনাকে ${name} নিয়ে যাই?`,
  },
  guideOfferWorkspace: {
    en: (name) => `Would you like me to guide you to the relevant workspace — the ${name}?`,
    bn: (name) => `আপনি কি চান আমি আপনাকে সংশ্লিষ্ট ওয়ার্কস্পেসে — ${name} — নিয়ে যাই?`,
  },
  guideStart: {
    en: (name) => `Of course — please follow me to the ${name}.`,
    bn: (name) => `অবশ্যই — অনুগ্রহ করে আমার সঙ্গে ${name} আসুন।`,
  },
  guideBusy: {
    en: (name) => `We're already on our way to the ${name} — please follow me.`,
    bn: (name) => `আমরা ইতিমধ্যে ${name} যাওয়ার পথে আছি — অনুগ্রহ করে আমার সঙ্গে আসুন।`,
  },
  guideWait: {
    en: "I'll wait for you here — take your time.",
    bn: 'আমি এখানে আপনার জন্য অপেক্ষা করছি — ধীরেসুস্থে আসুন।',
  },
  guideStopped: {
    en: "No problem, I'll stay here. Tell me where you'd like to go next.",
    bn: 'কোনো সমস্যা নেই, আমি এখানেই থাকছি। এরপর কোথায় যেতে চান বলুন।',
  },
  tourNext: {
    en: (name) => `Now let's continue to the ${name} — please follow me.`,
    bn: (name) => `এবার চলুন ${name} যাই — অনুগ্রহ করে আমার সঙ্গে আসুন।`,
  },
  guideNext: {
    en: (name) => `Would you like to see the ${name} next, or do you have a question?`,
    bn: (name) => `আপনি কি এরপর ${name} দেখতে চান, নাকি কোনো প্রশ্ন আছে?`,
  },
  guideEnd: {
    en: 'That was the last stop on this route. Would you like to go back to Reception, or ask me something?',
    bn: 'এই রুটের এটিই শেষ স্টপ। আপনি কি রিসিপশনে ফিরে যেতে চান, নাকি আমাকে কিছু জিজ্ঞাসা করবেন?',
  },
  tourStart: {
    en: (name) => `I'd be happy to show you around. Our first stop is the ${name} — please follow me.`,
    bn: (name) => `আমি আনন্দের সঙ্গে আপনাকে ঘুরিয়ে দেখাব। আমাদের প্রথম স্টপ ${name} — অনুগ্রহ করে আমার সঙ্গে আসুন।`,
  },
  cantVisit: {
    en: 'It is not part of the visitor route, so I can’t take you inside. I can show you the main open workspace, or tell you about our services instead.',
    bn: 'এটি অতিথিদের রুটের অংশ নয়, তাই আপনাকে ভেতরে নিয়ে যেতে পারছি না। বরং আমি প্রধান ওপেন ওয়ার্কস্পেস দেখাতে পারি, অথবা আমাদের সার্ভিস সম্পর্কে বলতে পারি।',
  },
  notInScene: {
    en: `That isn't represented in this virtual office, so I can't walk you there. You can find our published case studies and services at ${COMPANY.website}.`,
    bn: `এটি এই ভার্চুয়াল অফিসে দেখানো হয়নি, তাই আপনাকে সেখানে নিয়ে যেতে পারছি না। আমাদের প্রকাশিত কেস স্টাডি ও সার্ভিস দেখতে পারেন ${COMPANY.website} ঠিকানায়।`,
  },
  portfolio: {
    en: `You can explore MAKTECH's published case studies on our website: ${COMPANY.pages.caseStudy}. I'm not able to present detailed project results in this virtual tour yet.`,
    bn: `MAKTECH-এর প্রকাশিত কেস স্টাডিগুলো আমাদের ওয়েবসাইটে দেখতে পারেন: ${COMPANY.pages.caseStudy}। এই ভার্চুয়াল ট্যুরে আমি এখনো বিস্তারিত প্রজেক্ট ফলাফল উপস্থাপন করতে পারছি না।`,
  },
  servicesIntro: {
    en: 'Here are the areas we work in. Pick one and I can tell you more or show you the workspace:',
    bn: 'আমরা যেসব ক্ষেত্রে কাজ করি সেগুলো এখানে। একটি বেছে নিন — আমি আরও বলতে পারব অথবা ওয়ার্কস্পেস দেখাতে পারব:',
  },
  askWhichTeam: {
    en: 'Which area are you interested in? I can take you to the main open workspace and tell you about the related services.',
    bn: 'কোন ক্ষেত্রে আপনি আগ্রহী? আমি আপনাকে প্রধান ওপেন ওয়ার্কস্পেসে নিয়ে যেতে এবং সংশ্লিষ্ট সার্ভিস সম্পর্কে বলতে পারি।',
  },
  humanContact: {
    en: (email, phone) => `Of course. For a custom software project the best next step is a free consultation: tell our team about your idea at ${email} or ${phone}, or book through ${COMPANY.pages.contact}. I'm an AI assistant, so I can't connect you to a person from here.`,
    bn: (email, phone) => `অবশ্যই। কাস্টম সফটওয়্যার প্রজেক্টের জন্য সবচেয়ে ভালো পরবর্তী ধাপ হলো বিনামূল্যে কনসালটেশন: আপনার আইডিয়ার কথা আমাদের টিমকে জানান ${email} বা ${phone}-এ, অথবা ${COMPANY.pages.contact} থেকে বুক করুন। আমি একটি এআই অ্যাসিস্ট্যান্ট, তাই এখান থেকে সরাসরি কোনো ব্যক্তির সঙ্গে সংযোগ করিয়ে দিতে পারছি না।`,
  },
  workspaceNote: {
    en: 'This virtual office shows the real floor plan; it does not assign service teams to specific rooms.',
    bn: 'এই ভার্চুয়াল অফিসে প্রকৃত ফ্লোর প্ল্যান দেখানো হয়েছে; নির্দিষ্ট রুমে কোন সার্ভিস টিম বসে তা এখানে নির্ধারণ করা হয়নি।',
  },
  remember: {
    en: (name) => `Earlier you chose the ${name}. Shall I take you there again?`,
    bn: (name) => `আগে আপনি ${name} বেছে নিয়েছিলেন। আমি কি আবার আপনাকে সেখানে নিয়ে যাব?`,
  },
  typical: { en: 'Typical work includes:', bn: 'সাধারণত যেসব কাজ থাকে:' },
  more: { en: 'More details:', bn: 'আরও বিস্তারিত:' },
};

/** Quick-reply chip labels */
export const CHIPS = {
  explore: { en: 'Explore the office', bn: 'অফিস ঘুরে দেখুন' },
  services: { en: 'Our services', bn: 'আমাদের সার্ভিস' },
  project: { en: 'Discuss a project', bn: 'প্রজেক্ট নিয়ে আলোচনা' },
  teams: { en: 'Meet a team', bn: 'টিম দেখুন' },
  contact: { en: 'Contact details', bn: 'যোগাযোগের তথ্য' },
  yes: { en: 'Yes, please', bn: 'হ্যাঁ, অবশ্যই' },
  no: { en: 'Not now', bn: 'এখন নয়' },
  details: { en: 'Service details', bn: 'সার্ভিসের বিস্তারিত' },
  cases: { en: 'Case studies', bn: 'কেস স্টাডি' },
  next: { en: 'Next stop', bn: 'পরের স্টপ' },
  backToReception: { en: 'Back to Reception', bn: 'রিসিপশনে ফিরুন' },
  stop: { en: 'Stop here', bn: 'এখানেই থামুন' },
  careers: { en: 'Careers', bn: 'ক্যারিয়ার' },
  website: { en: 'Open website', bn: 'ওয়েবসাইট খুলুন' },
  leave: { en: 'Leave my details', bn: 'আমার তথ্য দিন' },
};

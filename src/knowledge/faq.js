import { SITE } from './company.js';

/**
 * First-party FAQ — the answers are the company's own published FAQ
 * (https://maktechgroup.com, "Frequently Asked Questions"), with Bangla translations.
 * No prices, delivery times or guarantees are added here on purpose.
 */
export const FAQ = [
  {
    id: 'faq-what-is',
    q: { en: 'What is MAKTECH?', bn: 'MAKTECH কী?' },
    answer: {
      en: 'MAKTECH is an AI-powered digital solutions company helping businesses build, improve, and grow through technology.',
      bn: 'MAKTECH একটি এআই-চালিত ডিজিটাল সলিউশন কোম্পানি, যা প্রযুক্তির মাধ্যমে ব্যবসাকে গড়ে তুলতে, উন্নত করতে ও বড় করতে সাহায্য করে।',
    },
    keywords: ['what is maktech', 'maktech kya', 'maktech ki', 'MAKTECH কী', 'মাকটেক কী'],
  },
  {
    id: 'faq-services',
    q: { en: 'What services does MAKTECH offer?', bn: 'MAKTECH কী কী সার্ভিস দেয়?' },
    answer: {
      en: 'We offer web and mobile app development, custom software development, UI/UX design, eCommerce solutions, digital marketing, SEO, and AI automation.',
      bn: 'আমরা ওয়েব ও মোবাইল অ্যাপ ডেভেলপমেন্ট, কাস্টম সফটওয়্যার ডেভেলপমেন্ট, ইউআই/ইউএক্স ডিজাইন, ই-কমার্স সলিউশন, ডিজিটাল মার্কেটিং, এসইও এবং এআই অটোমেশন সার্ভিস দিই।',
    },
    keywords: ['what services', 'your services', 'our services', 'the services', 'services you offer', 'services do you', 'what do you offer', 'what can you build', 'what can you do', 'what else do you do', 'all services', 'offerings', 'capabilities', 'কী কী সার্ভিস', 'কি কি সার্ভিস', 'সার্ভিসগুলো', 'সার্ভিস গুলো', 'সার্ভিসসমূহ', 'কী কী করেন', 'কি কি করেন', 'service gulo', 'ki ki service'],
    followUp: 'services-overview',
  },
  {
    id: 'faq-cost',
    q: { en: 'How much does it cost to build a website, app, or software?', bn: 'ওয়েবসাইট, অ্যাপ বা সফটওয়্যার বানাতে কত খরচ হয়?' },
    answer: {
      en: `The cost depends on your project requirements, features, and complexity. Share your needs with us and we'll provide a custom quote. I can't give a price here — you can start with a free consultation (${SITE}/contact) or see ${SITE}/pricing.`,
      bn: `খরচ নির্ভর করে আপনার প্রজেক্টের চাহিদা, ফিচার ও জটিলতার ওপর। আপনার প্রয়োজনের কথা জানালে আমরা কাস্টম কোট দেব। আমি এখানে কোনো মূল্য বলতে পারছি না — বিনামূল্যে কনসালটেশন দিয়ে শুরু করতে পারেন (${SITE}/contact) অথবা দেখুন ${SITE}/pricing।`,
    },
    keywords: ['cost', 'price', 'pricing', 'how much', 'quote', 'budget', 'charge', 'fee', 'rate', 'expensive', 'cheap', 'খরচ', 'দাম', 'মূল্য', 'কত টাকা', 'কত খরচ', 'বাজেট', 'কোট', 'ফি', 'koto taka', 'koto khoroch', 'dam koto'],
    link: `${SITE}/pricing`,
  },
  {
    id: 'faq-time',
    q: { en: 'How long does it take to complete a project?', bn: 'একটি প্রজেক্ট শেষ করতে কত সময় লাগে?' },
    answer: {
      en: "Project timelines depend on the scope and complexity of your requirements. We'll discuss the estimated timeline with you before starting. I can't promise a delivery date here.",
      bn: 'প্রজেক্টের সময় নির্ভর করে আপনার চাহিদার পরিধি ও জটিলতার ওপর। কাজ শুরুর আগে আমরা আনুমানিক সময় আপনার সঙ্গে আলোচনা করব। এখানে আমি ডেলিভারির তারিখের কোনো প্রতিশ্রুতি দিতে পারছি না।',
    },
    keywords: ['how long', 'timeline', 'time', 'duration', 'delivery', 'deadline', 'how many days', 'how many weeks', 'turnaround', 'সময়', 'কতদিন', 'কত সময়', 'ডেলিভারি', 'ডেডলাইন', 'কত দিন', 'koto din', 'koto somoy'],
  },
  {
    id: 'faq-tailored',
    q: { en: 'Can MAKTECH build a solution tailored to my business?', bn: 'MAKTECH কি আমার ব্যবসার জন্য উপযোগী সলিউশন বানাতে পারে?' },
    answer: {
      en: 'Yes! We develop customised digital solutions based on your business goals, needs, and challenges.',
      bn: 'হ্যাঁ! আপনার ব্যবসার লক্ষ্য, চাহিদা ও চ্যালেঞ্জ অনুযায়ী আমরা কাস্টমাইজড ডিজিটাল সলিউশন তৈরি করি।',
    },
    keywords: ['tailored', 'customised', 'customized', 'custom solution', 'for my business', 'my business', 'my idea', 'my startup', 'startup', 'business problem', 'আমার ব্যবসা', 'আমার ব্যবসার জন্য', 'কাস্টমাইজড', 'স্টার্টআপ', 'আমার আইডিয়া', 'amar business', 'amar byabsha'],
  },
  {
    id: 'faq-improve',
    q: { en: 'Can you improve my existing website, app, or software?', bn: 'আপনারা কি আমার বিদ্যমান ওয়েবসাইট, অ্যাপ বা সফটওয়্যার উন্নত করতে পারেন?' },
    answer: {
      en: 'Yes! We can redesign, upgrade, and improve your existing digital products to better meet your business needs.',
      bn: 'হ্যাঁ! আপনার ব্যবসার প্রয়োজন আরও ভালোভাবে মেটাতে আমরা বিদ্যমান ডিজিটাল প্রোডাক্ট রিডিজাইন, আপগ্রেড ও উন্নত করতে পারি।',
    },
    keywords: ['improve existing', 'existing website', 'existing app', 'existing software', 'redesign my', 'upgrade my', 'improve my', 'fix my', 'my website is slow', 'slow website', 'old website', 'বিদ্যমান', 'আগের ওয়েবসাইট', 'পুরনো ওয়েবসাইট', 'রিডিজাইন', 'আপগ্রেড', 'উন্নত', 'ওয়েবসাইট ধীর'],
  },
  {
    id: 'faq-ai-automation',
    q: { en: 'Can MAKTECH automate my business tasks using AI?', bn: 'MAKTECH কি এআই দিয়ে আমার ব্যবসার কাজ অটোমেট করতে পারে?' },
    answer: {
      en: 'Yes! We help businesses automate repetitive tasks using AI to save time, reduce manual work, and improve efficiency.',
      bn: 'হ্যাঁ! সময় বাঁচাতে, ম্যানুয়াল কাজ কমাতে ও দক্ষতা বাড়াতে আমরা ব্যবসাকে এআই দিয়ে পুনরাবৃত্তিমূলক কাজ অটোমেট করতে সাহায্য করি।',
    },
    keywords: ['automate', 'automation', 'automate my business', 'repetitive tasks', 'ai automation', 'manual work', 'অটোমেট', 'অটোমেশন', 'পুনরাবৃত্তিমূলক', 'ম্যানুয়াল কাজ'],
  },
  {
    id: 'faq-support',
    q: { en: 'Does MAKTECH provide support after project delivery?', bn: 'প্রজেক্ট ডেলিভারির পরে MAKTECH কি সাপোর্ট দেয়?' },
    answer: {
      en: 'Yes! We offer ongoing maintenance and support based on your project requirements and agreed service terms.',
      bn: 'হ্যাঁ! আপনার প্রজেক্টের চাহিদা ও সম্মত সার্ভিস শর্ত অনুযায়ী আমরা চলমান মেইনটেন্যান্স ও সাপোর্ট দিই।',
    },
    keywords: ['support after', 'after delivery', 'after project', 'after launch', 'maintenance', 'post launch', 'ongoing support', 'warranty', 'সাপোর্ট', 'ডেলিভারির পরে', 'মেইনটেন্যান্স', 'লঞ্চের পরে'],
  },
  {
    id: 'faq-start',
    q: { en: 'How can I start a project with MAKTECH?', bn: 'MAKTECH-এর সঙ্গে কীভাবে প্রজেক্ট শুরু করব?' },
    answer: {
      en: `Book a free consultation and tell us about your project. Our team will understand your needs and help you plan the next steps. You can start at ${SITE}/contact or write to info@maktechgroup.com.`,
      bn: `বিনামূল্যে কনসালটেশন বুক করে আপনার প্রজেক্ট সম্পর্কে জানান। আমাদের টিম আপনার চাহিদা বুঝে পরবর্তী ধাপ পরিকল্পনা করতে সাহায্য করবে। শুরু করতে পারেন ${SITE}/contact পেজে অথবা info@maktechgroup.com ঠিকানায় লিখে।`,
    },
    keywords: ['start a project', 'start project', 'begin', 'get started', 'free consultation', 'consultation', 'book a meeting', 'book meeting', 'discuss a project', 'discuss project', 'new project', 'hire', 'work together', 'প্রজেক্ট শুরু', 'কনসালটেশন', 'মিটিং বুক', 'প্রজেক্ট নিয়ে আলোচনা', 'নতুন প্রজেক্ট', 'কাজ করাতে চাই', 'project shuru', 'project korte chai'],
    link: `${SITE}/contact`,
  },
];

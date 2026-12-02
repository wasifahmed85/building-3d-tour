import { SITE } from './company.js';

/**
 * MAKTECH service catalogue. Wording follows the official service pages
 * (https://maktechgroup.com/services and /services/<slug>); items marked
 * source:'brief' come from the project brief's verified category list.
 * A service category is NOT a physical department — see locations.js.
 */
export const SERVICES = [
  {
    id: 'web-fullstack', group: 'web', source: 'brief + site:/services',
    name: { en: 'Full-Stack Web Development', bn: 'ফুল-স্ট্যাক ওয়েব ডেভেলপমেন্ট' },
    summary: {
      en: 'Full-stack websites and web applications — the user-facing frontend and the backend systems behind it — including MERN and Laravel solutions.',
      bn: 'ফুল-স্ট্যাক ওয়েবসাইট ও ওয়েব অ্যাপ্লিকেশন — ব্যবহারকারীর সামনের ফ্রন্টএন্ড এবং তার পেছনের ব্যাকএন্ড সিস্টেম — MERN ও Laravel সলিউশনসহ।',
    },
    keywords: ['website', 'websites', 'web', 'web development', 'web app', 'web application', 'full stack', 'fullstack', 'full-stack', 'frontend', 'front end', 'backend', 'web design and development', 'build a website', 'ওয়েবসাইট', 'ওয়েব', 'ওয়েব ডেভেলপমেন্ট', 'ওয়েব অ্যাপ', 'ফুল স্ট্যাক', 'ফ্রন্টএন্ড', 'ব্যাকএন্ড', 'website banate', 'web site'],
    url: `${SITE}/services`,
  },
  {
    id: 'mern', group: 'web', source: 'site:/services/mern',
    name: { en: 'MERN Stack Development', bn: 'MERN স্ট্যাক ডেভেলপমেন্ট' },
    summary: {
      en: 'High-traffic applications engineered with MongoDB, Express.js, React.js and Node.js — built for speed, security and reliability.',
      bn: 'MongoDB, Express.js, React.js ও Node.js দিয়ে তৈরি হাই-ট্রাফিক অ্যাপ্লিকেশন — গতি, নিরাপত্তা ও নির্ভরযোগ্যতার কথা মাথায় রেখে।',
    },
    builds: {
      en: ['End-to-end full-stack development process', 'MongoDB database architecture & optimization', 'Express.js REST API & middleware development', 'React.js component systems & state management', 'Node.js server-side logic & performance tuning', 'JWT authentication & role-based access control', 'Cloud deployment, CI/CD & scalability setup'],
      bn: ['এন্ড-টু-এন্ড ফুল-স্ট্যাক ডেভেলপমেন্ট প্রসেস', 'MongoDB ডাটাবেস আর্কিটেকচার ও অপ্টিমাইজেশন', 'Express.js REST API ও মিডলওয়্যার ডেভেলপমেন্ট', 'React.js কম্পোনেন্ট সিস্টেম ও স্টেট ম্যানেজমেন্ট', 'Node.js সার্ভার-সাইড লজিক ও পারফরম্যান্স টিউনিং', 'JWT অথেন্টিকেশন ও রোল-বেসড অ্যাক্সেস কন্ট্রোল', 'ক্লাউড ডিপ্লয়মেন্ট, CI/CD ও স্কেলেবিলিটি সেটআপ'],
    },
    tech: ['MongoDB', 'Express.js', 'React.js', 'Node.js', 'JWT', 'CI/CD'],
    keywords: ['mern', 'mern stack', 'mongodb', 'mongo', 'express', 'expressjs', 'mongo db', 'মার্ন', 'মঙ্গোডিবি', 'এক্সপ্রেস'],
    url: `${SITE}/services/mern`,
  },
  {
    id: 'react-node', group: 'web', source: 'brief + site:/services/mern',
    name: { en: 'React.js and Node.js Development', bn: 'React.js ও Node.js ডেভেলপমেন্ট' },
    summary: {
      en: 'React.js component systems with clean state management on the frontend, and Node.js server-side logic with performance tuning on the backend.',
      bn: 'ফ্রন্টএন্ডে পরিচ্ছন্ন স্টেট ম্যানেজমেন্টসহ React.js কম্পোনেন্ট সিস্টেম, আর ব্যাকএন্ডে পারফরম্যান্স টিউনিংসহ Node.js সার্ভার-সাইড লজিক।',
    },
    tech: ['React.js', 'Node.js'],
    keywords: ['react', 'reactjs', 'react.js', 'node', 'nodejs', 'node.js', 'javascript', 'js', 'next', 'রিঅ্যাক্ট', 'নোড', 'জাভাস্ক্রিপ্ট', 'react developer', 'node developer'],
    url: `${SITE}/services/mern`,
  },
  {
    id: 'laravel', group: 'web', source: 'site:/services/laravel',
    name: { en: 'Laravel and Backend Development', bn: 'Laravel ও ব্যাকএন্ড ডেভেলপমেন্ট' },
    summary: {
      en: 'Robust, secure, enterprise-grade web applications and scalable backend systems built on Laravel, the PHP framework.',
      bn: 'PHP ফ্রেমওয়ার্ক Laravel-এ তৈরি মজবুত, নিরাপদ, এন্টারপ্রাইজ-গ্রেড ওয়েব অ্যাপ্লিকেশন ও স্কেলেবল ব্যাকএন্ড সিস্টেম।',
    },
    builds: {
      en: ['Database design & Eloquent ORM optimization', 'RESTful API development & third-party integrations', 'Authentication, authorization & role management', 'Queue management, caching & performance tuning', 'Admin panel development with Filament or Nova', 'Server configuration, deployment & ongoing support', 'Custom web apps, CRM & dashboards, e-commerce solutions', 'Migration & upgrades of legacy PHP systems'],
      bn: ['ডাটাবেস ডিজাইন ও Eloquent ORM অপ্টিমাইজেশন', 'RESTful API ডেভেলপমেন্ট ও থার্ড-পার্টি ইন্টিগ্রেশন', 'অথেন্টিকেশন, অথোরাইজেশন ও রোল ম্যানেজমেন্ট', 'কিউ ম্যানেজমেন্ট, ক্যাশিং ও পারফরম্যান্স টিউনিং', 'Filament বা Nova দিয়ে অ্যাডমিন প্যানেল ডেভেলপমেন্ট', 'সার্ভার কনফিগারেশন, ডিপ্লয়মেন্ট ও চলমান সাপোর্ট', 'কাস্টম ওয়েব অ্যাপ, CRM ও ড্যাশবোর্ড, ই-কমার্স সলিউশন', 'পুরনো PHP সিস্টেম মাইগ্রেশন ও আপগ্রেড'],
    },
    tech: ['Laravel', 'PHP', 'Eloquent ORM', 'REST APIs', 'Filament / Nova', 'AWS, Stripe, Twilio integrations'],
    keywords: ['laravel', 'php', 'backend', 'back end', 'api', 'rest api', 'eloquent', 'crm', 'dashboard', 'admin panel', 'filament', 'nova', 'লারাভেল', 'পিএইচপি', 'এপিআই', 'ব্যাকএন্ড', 'ড্যাশবোর্ড', 'অ্যাডমিন প্যানেল', 'laravel developer'],
    url: `${SITE}/services/laravel`,
  },
  {
    id: 'flutter', group: 'mobile', source: 'site:/services',
    name: { en: 'Flutter Mobile Application Development', bn: 'Flutter মোবাইল অ্যাপ ডেভেলপমেন্ট' },
    summary: {
      en: 'Native-quality iOS and Android applications delivered from a single, scalable codebase.',
      bn: 'একটি স্কেলেবল কোডবেস থেকে নেটিভ-মানের iOS ও Android অ্যাপ্লিকেশন।',
    },
    tech: ['Flutter'],
    keywords: ['flutter', 'mobile', 'mobile app', 'mobile application', 'app', 'apps', 'android', 'ios', 'iphone', 'cross platform', 'cross-platform', 'application', 'dart', 'ফ্লাটার', 'মোবাইল', 'মোবাইল অ্যাপ', 'অ্যাপ', 'অ্যান্ড্রয়েড', 'আইওএস', 'অ্যাপ্লিকেশন', 'mobile application banate', 'app banate'],
    url: `${SITE}/services/flutter`,
  },
  {
    id: 'cms', group: 'cms', source: 'brief + site:/services',
    name: { en: 'CMS and eCommerce Development', bn: 'সিএমএস ও ই-কমার্স ডেভেলপমেন্ট' },
    summary: {
      en: 'Custom-tailored CMS solutions with WordPress that combine ease of use with flexible functionality, and eCommerce storefronts on platforms such as Shopify and WooCommerce — plus Wix development.',
      bn: 'ওয়ার্ডপ্রেসে কাস্টম সিএমএস সলিউশন, যেখানে ব্যবহারের সহজতা ও নমনীয় ফাংশনালিটি একসঙ্গে থাকে; Shopify ও WooCommerce-এর মতো প্ল্যাটফর্মে ই-কমার্স স্টোরফ্রন্ট; সঙ্গে Wix ডেভেলপমেন্ট।',
    },
    tech: ['WordPress', 'WooCommerce', 'Shopify', 'Wix'],
    keywords: ['wordpress', 'wp', 'cms', 'content management', 'woocommerce', 'woo commerce', 'shopify', 'wix', 'ecommerce', 'e-commerce', 'online store', 'online shop', 'store', 'shop', 'sell online', 'webshop', 'ওয়ার্ডপ্রেস', 'সিএমএস', 'ই-কমার্স', 'ইকমার্স', 'অনলাইন শপ', 'অনলাইন স্টোর', 'শপিফাই', 'উইক্স', 'উকমার্স', 'wordpress developer', 'online dokan'],
    url: `${SITE}/services/wordpress`,
  },
  {
    id: 'custom-saas', group: 'custom', source: 'brief + site:/services',
    name: { en: 'Custom Software and SaaS Solutions', bn: 'কাস্টম সফটওয়্যার ও SaaS সলিউশন' },
    summary: {
      en: 'Customised digital solutions built around your business goals, needs and challenges — including SaaS products and data analytics and reporting pipelines that turn raw data into decisions.',
      bn: 'আপনার ব্যবসার লক্ষ্য, চাহিদা ও চ্যালেঞ্জ অনুযায়ী কাস্টম ডিজিটাল সলিউশন — SaaS প্রোডাক্ট এবং ডেটা অ্যানালিটিক্স ও রিপোর্টিং পাইপলাইনসহ, যা কাঁচা ডেটাকে সিদ্ধান্তে রূপ দেয়।',
    },
    keywords: ['custom software', 'custom', 'software', 'saas', 'erp', 'business software', 'management system', 'system', 'tailored', 'bespoke', 'software development', 'product', 'analytics', 'reporting', 'কাস্টম সফটওয়্যার', 'সফটওয়্যার', 'সাস', 'সিস্টেম', 'ম্যানেজমেন্ট সিস্টেম', 'সফটওয়্যার ডেভেলপমেন্ট', 'software banate', 'custom software project'],
    url: `${SITE}/services/sas-product`,
  },
  {
    id: 'uiux', group: 'design', source: 'site:/services/ui-ux',
    name: { en: 'UI/UX Design', bn: 'ইউআই/ইউএক্স ডিজাইন' },
    summary: {
      en: 'User-centred interfaces designed to convert, engage and scale — from discovery and wireframing to visual systems and final delivery.',
      bn: 'কনভার্ট, এনগেজ ও স্কেল করার জন্য ব্যবহারকারীকেন্দ্রিক ইন্টারফেস — ডিসকভারি ও ওয়্যারফ্রেমিং থেকে ভিজ্যুয়াল সিস্টেম ও চূড়ান্ত ডেলিভারি পর্যন্ত।',
    },
    tech: ['Figma', 'Wireframes & user flows', 'Interactive prototypes'],
    keywords: ['ui', 'ux', 'ui/ux', 'ui ux', 'design', 'designer', 'user interface', 'user experience', 'figma', 'wireframe', 'prototype', 'app design', 'website design', 'redesign', 'ইউআই', 'ইউএক্স', 'ডিজাইন', 'ডিজাইনার', 'ফিগমা', 'ইন্টারফেস', 'ui ux design'],
    url: `${SITE}/services/ui-ux`,
  },
  {
    id: 'graphic', group: 'design', source: 'brief + site:/services',
    name: { en: 'Graphic Design and Branding', bn: 'গ্রাফিক ডিজাইন ও ব্র্যান্ডিং' },
    summary: {
      en: 'Graphic design and branding services. Our website also lists AI-powered video production for ads, product stories and social content.',
      bn: 'গ্রাফিক ডিজাইন ও ব্র্যান্ডিং সার্ভিস। আমাদের ওয়েবসাইটে বিজ্ঞাপন, প্রোডাক্ট স্টোরি ও সোশ্যাল কনটেন্টের জন্য এআই-চালিত ভিডিও প্রোডাকশনও তালিকাভুক্ত আছে।',
    },
    keywords: ['graphic', 'graphics', 'graphic design', 'logo', 'branding', 'brand', 'brand identity', 'poster', 'banner', 'video', 'ai video', 'গ্রাফিক', 'গ্রাফিক ডিজাইন', 'লোগো', 'ব্র্যান্ডিং', 'ব্র্যান্ড', 'পোস্টার', 'ভিডিও'],
    url: `${SITE}/services/graphic-design`,
  },
  {
    id: 'marketing', group: 'marketing', source: 'brief + site:/ and FAQ',
    name: { en: 'Digital Marketing and SEO', bn: 'ডিজিটাল মার্কেটিং ও এসইও' },
    summary: {
      en: 'Marketing linked directly to business outcomes — digital marketing, SEO and online growth services.',
      bn: 'ব্যবসায়িক ফলাফলের সঙ্গে সরাসরি যুক্ত মার্কেটিং — ডিজিটাল মার্কেটিং, এসইও ও অনলাইন গ্রোথ সার্ভিস।',
    },
    keywords: ['seo', 'marketing', 'digital marketing', 'search engine', 'google ranking', 'ranking', 'ads', 'advertising', 'social media marketing', 'campaign', 'online growth', 'traffic', 'promotion', 'এসইও', 'মার্কেটিং', 'ডিজিটাল মার্কেটিং', 'বিজ্ঞাপন', 'ক্যাম্পেইন', 'গুগল', 'র‍্যাঙ্কিং', 'সার্চ ইঞ্জিন', 'digital marketing korte'],
    url: `${SITE}/services/digital-marketing`,
  },
  {
    id: 'ai', group: 'custom', source: 'site:/services/ai-ml and FAQ',
    name: { en: 'AI-Based Solutions and Automation', bn: 'এআই-ভিত্তিক সলিউশন ও অটোমেশন' },
    summary: {
      en: 'Intelligent solutions powered by machine learning, automation and data insights — we help businesses automate repetitive tasks using AI to save time, reduce manual work and improve efficiency.',
      bn: 'মেশিন লার্নিং, অটোমেশন ও ডেটা ইনসাইটনির্ভর বুদ্ধিমান সলিউশন — আমরা এআই দিয়ে পুনরাবৃত্তিমূলক কাজ অটোমেট করতে সাহায্য করি, যাতে সময় বাঁচে, ম্যানুয়াল কাজ কমে ও দক্ষতা বাড়ে।',
    },
    builds: {
      en: ['Use-case discovery, data audit & success metrics', 'Rapid prototyping and model training & evaluation', 'MLOps pipelines for versioning, CI/CD & monitoring', 'API endpoints and microservices for inference', 'Analytics dashboards and human-in-the-loop tooling', 'Post-launch monitoring, drift detection & retraining'],
      bn: ['ইউজ-কেস ডিসকভারি, ডেটা অডিট ও সাকসেস মেট্রিক্স', 'র‍্যাপিড প্রোটোটাইপিং এবং মডেল ট্রেইনিং ও ইভালুয়েশন', 'ভার্সনিং, CI/CD ও মনিটরিংয়ের জন্য MLOps পাইপলাইন', 'ইনফারেন্সের জন্য API এন্ডপয়েন্ট ও মাইক্রোসার্ভিস', 'অ্যানালিটিক্স ড্যাশবোর্ড ও হিউম্যান-ইন-দ্য-লুপ টুলিং', 'লঞ্চ-পরবর্তী মনিটরিং, ড্রিফট ডিটেকশন ও রিট্রেইনিং'],
    },
    tech: ['Machine learning', 'LLMs & computer vision', 'MLOps'],
    keywords: ['ai', 'artificial intelligence', 'machine learning', 'ml', 'automation', 'automate', 'chatbot', 'chat bot', 'gpt', 'llm', 'intelligent', 'ai solution', 'ai automation', 'এআই', 'কৃত্রিম বুদ্ধিমত্তা', 'অটোমেশন', 'অটোমেট', 'চ্যাটবট', 'মেশিন লার্নিং', 'ai diye'],
    url: `${SITE}/services/ai-ml`,
  },
  {
    id: 'support', group: 'custom', source: 'site:FAQ and /services/mern',
    name: { en: 'Software Deployment, Maintenance and Support', bn: 'সফটওয়্যার ডিপ্লয়মেন্ট, মেইনটেন্যান্স ও সাপোর্ট' },
    summary: {
      en: 'Cloud deployment, CI/CD, monitoring and ongoing maintenance and support after delivery, based on your project requirements and agreed service terms. We can also redesign, upgrade and improve existing websites, apps and software.',
      bn: 'ক্লাউড ডিপ্লয়মেন্ট, CI/CD, মনিটরিং এবং ডেলিভারির পরে চলমান মেইনটেন্যান্স ও সাপোর্ট — আপনার প্রজেক্টের চাহিদা ও সম্মত সার্ভিস শর্ত অনুযায়ী। বিদ্যমান ওয়েবসাইট, অ্যাপ ও সফটওয়্যার রিডিজাইন, আপগ্রেড ও উন্নত করতেও আমরা পারি।',
    },
    keywords: ['maintenance', 'support', 'after delivery', 'after launch', 'deployment', 'deploy', 'hosting', 'devops', 'ci/cd', 'cloud', 'improve existing', 'upgrade', 'existing website', 'redesign my', 'fix', 'slow website', 'মেইনটেন্যান্স', 'সাপোর্ট', 'ডিপ্লয়', 'ডিপ্লয়মেন্ট', 'হোস্টিং', 'ক্লাউড', 'আপগ্রেড', 'বিদ্যমান', 'ঠিক করা', 'ধীর'],
    url: `${SITE}/services/mern`,
  },
];

/** Presentation groups used by the in-office displays (§6 of the brief) */
export const SERVICE_GROUPS = [
  { id: 'web', name: { en: 'Web Development', bn: 'ওয়েব ডেভেলপমেন্ট' }, blurb: { en: 'React.js, Node.js, MERN, Laravel, frontend & backend engineering, APIs and deployment.', bn: 'React.js, Node.js, MERN, Laravel, ফ্রন্টএন্ড ও ব্যাকএন্ড ইঞ্জিনিয়ারিং, API ও ডিপ্লয়মেন্ট।' }, services: ['web-fullstack', 'mern', 'react-node', 'laravel'] },
  { id: 'cms', name: { en: 'CMS and eCommerce', bn: 'সিএমএস ও ই-কমার্স' }, blurb: { en: 'WordPress, WooCommerce, Shopify, Wix and eCommerce platform development.', bn: 'ওয়ার্ডপ্রেস, WooCommerce, Shopify, Wix ও ই-কমার্স প্ল্যাটফর্ম ডেভেলপমেন্ট।' }, services: ['cms'] },
  { id: 'mobile', name: { en: 'Mobile App Development', bn: 'মোবাইল অ্যাপ ডেভেলপমেন্ট' }, blurb: { en: 'Flutter application development for iOS and Android from one codebase.', bn: 'একটি কোডবেস থেকে iOS ও Android-এর জন্য Flutter অ্যাপ ডেভেলপমেন্ট।' }, services: ['flutter'] },
  { id: 'design', name: { en: 'UI/UX and Graphic Design', bn: 'ইউআই/ইউএক্স ও গ্রাফিক ডিজাইন' }, blurb: { en: 'User interface design, user experience, prototyping, graphic design and branding.', bn: 'ইউজার ইন্টারফেস ডিজাইন, ইউজার এক্সপেরিয়েন্স, প্রোটোটাইপিং, গ্রাফিক ডিজাইন ও ব্র্যান্ডিং।' }, services: ['uiux', 'graphic'] },
  { id: 'marketing', name: { en: 'Digital Marketing', bn: 'ডিজিটাল মার্কেটিং' }, blurb: { en: 'SEO, digital campaigns and online growth services.', bn: 'এসইও, ডিজিটাল ক্যাম্পেইন ও অনলাইন গ্রোথ সার্ভিস।' }, services: ['marketing'] },
  { id: 'custom', name: { en: 'Custom Software and AI', bn: 'কাস্টম সফটওয়্যার ও এআই' }, blurb: { en: 'Custom business systems, SaaS development, AI-powered products, automation, deployment and support.', bn: 'কাস্টম বিজনেস সিস্টেম, SaaS ডেভেলপমেন্ট, এআই-চালিত প্রোডাক্ট, অটোমেশন, ডিপ্লয়মেন্ট ও সাপোর্ট।' }, services: ['custom-saas', 'ai', 'support'] },
];

export const serviceById = (id) => SERVICES.find((s) => s.id === id);
export const groupById = (id) => SERVICE_GROUPS.find((g) => g.id === id);

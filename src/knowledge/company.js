/**
 * MAKTECH — verified company profile.
 *
 * RULE: nothing in this folder may be invented. Every fact carries its source:
 *   'brief'  = supplied by the project owner in the project brief
 *   'site:…' = read from the official website (https://maktechgroup.com) on 2026-10-29
 * Edit this file (not the 3D scene) to update what the receptionist knows.
 */
export const SITE = 'https://maktechgroup.com';

export const COMPANY = {
  brand: 'MAKTECH',
  previousBrand: 'MAK Tech Solution', // source: brief
  industry: { en: 'Software Development and IT Services', bn: 'সফটওয়্যার ডেভেলপমেন্ট ও আইটি সার্ভিসেস' },
  website: SITE,
  office: {
    address: '8th Floor, A, Majid Tower, Ka-24 Progati Sarani Road, Dhaka 1229, Bangladesh', // brief; site: "…Progati Sarani Rd, Dhaka 1229"
    addressBn: '৮ম তলা, এ, মজিদ টাওয়ার, কা-২৪ প্রগতি সরণি রোড, ঢাকা ১২২৯, বাংলাদেশ',
    floor: 8,
  },
  email: 'info@maktechgroup.com',
  careersEmail: 'career@maktechgroup.com',
  /**
   * ⚠ OWNER TO CONFIRM: the project brief says +880 1897-669233, but the live website shows
   * +880 1897-669234 in both the contact section and the footer. The website value is used.
   */
  phone: '+880 1897-669234',
  phoneBriefValue: '+880 1897-669233',
  social: {
    Facebook: 'https://www.facebook.com/maktechgroup',
    LinkedIn: 'https://www.linkedin.com/company/maktechgroup/',
    Instagram: 'https://www.instagram.com/maktechgroup/',
    YouTube: 'https://www.youtube.com/@maktech_group',
    'X (Twitter)': 'https://x.com/MakTechSolution',
    TikTok: 'https://www.tiktok.com/@maktechgroup',
    Pinterest: 'https://www.pinterest.com/maktech_group/',
    Threads: 'https://www.threads.com/@maktechgroup',
  },
  pages: {
    home: SITE,
    about: `${SITE}/about`,
    services: `${SITE}/services`,
    pricing: `${SITE}/pricing`,
    caseStudy: `${SITE}/case-study`,
    contact: `${SITE}/contact`,
  },
};

/** Statements published by the company itself (about page / home page). */
export const FACTS = [
  {
    id: 'about',
    title: { en: 'About MAKTECH', bn: 'MAKTECH সম্পর্কে' },
    answer: {
      en: 'MAKTECH is a software development and IT services company based in Dhaka, Bangladesh. Our website describes it as an AI-powered digital solutions company that helps businesses build, improve and grow through technology — a full-stack IT company where planning, technology and delivery work together as a single system.',
      bn: 'MAKTECH ঢাকা, বাংলাদেশভিত্তিক একটি সফটওয়্যার ডেভেলপমেন্ট ও আইটি সার্ভিসেস কোম্পানি। আমাদের ওয়েবসাইটে বলা হয়েছে, এটি একটি এআই-চালিত ডিজিটাল সলিউশন কোম্পানি, যা প্রযুক্তির মাধ্যমে ব্যবসাকে গড়ে তুলতে, উন্নত করতে ও বড় করতে সাহায্য করে। প্ল্যানিং, টেকনোলজি ও ডেলিভারি এখানে একটি একক সিস্টেম হিসেবে কাজ করে।',
    },
    keywords: ['maktech', 'about', 'company', 'who are you', 'what do you do', 'what does maktech do', 'what is maktech', 'introduce', 'overview', 'আপনারা কারা', 'কোম্পানি', 'সম্পর্কে', 'কী করে', 'কি করে', 'পরিচয়', 'kara', 'ki kore', 'about us'],
    source: `${SITE}/about`,
  },
  {
    id: 'previous-brand',
    title: { en: 'Previous brand name', bn: 'আগের ব্র্যান্ড নাম' },
    answer: {
      en: 'MAKTECH was previously known as MAK Tech Solution.',
      bn: 'MAKTECH আগে MAK Tech Solution নামে পরিচিত ছিল।',
    },
    keywords: ['previous name', 'old name', 'formerly', 'previously', 'mak tech solution', 'rebrand', 'আগের নাম', 'পুরনো নাম'],
    source: 'brief',
  },
  {
    id: 'mission',
    title: { en: 'Mission, vision and values', bn: 'মিশন, ভিশন ও মূল্যবোধ' },
    answer: {
      en: 'Our mission is to build scalable digital systems that turn ambition into measurable outcomes. Our vision is to become a globally trusted full-stack IT company known for disciplined delivery and lasting partnerships. Our core values are Skill, Speed, Innovation and Accountability.',
      bn: 'আমাদের মিশন হলো স্কেলেবল ডিজিটাল সিস্টেম তৈরি করা, যা উচ্চাকাঙ্ক্ষাকে পরিমাপযোগ্য ফলাফলে রূপ দেয়। আমাদের ভিশন হলো শৃঙ্খলাবদ্ধ ডেলিভারি ও দীর্ঘস্থায়ী অংশীদারিত্বের জন্য বিশ্বব্যাপী বিশ্বস্ত একটি ফুল-স্ট্যাক আইটি কোম্পানি হয়ে ওঠা। আমাদের মূল মূল্যবোধ: দক্ষতা (Skill), গতি (Speed), উদ্ভাবন (Innovation) ও জবাবদিহিতা (Accountability)।',
    },
    keywords: ['mission', 'vision', 'values', 'core values', 'culture', 'goal', 'মিশন', 'ভিশন', 'মূল্যবোধ', 'লক্ষ্য'],
    source: `${SITE}/about`,
  },
  {
    id: 'team-size',
    title: { en: 'Team size', bn: 'টিমের আকার' },
    answer: {
      en: 'According to our website, 180+ full-time professionals work together as one structured team at MAKTECH.',
      bn: 'আমাদের ওয়েবসাইট অনুযায়ী, MAKTECH-এ ১৮০+ ফুল-টাইম পেশাজীবী একটি সুসংগঠিত টিম হিসেবে কাজ করেন।',
    },
    keywords: ['team size', 'how many employees', 'how many people', 'how many staff', 'employees', 'staff', 'headcount', 'professionals', 'কতজন', 'কর্মী', 'কর্মচারী', 'স্টাফ', 'এমপ্লয়ি', 'koyjon', 'kormi'],
    source: `${SITE}/ (Why Choose Us)`,
    needsOwnerConfirmation: true,
  },
  {
    id: 'leadership',
    title: { en: 'Leadership', bn: 'নেতৃত্ব' },
    answer: {
      en: 'Our About page lists: Mohammad Alamgir Kabir (Chief Executive Officer); Nasrin Akter Pinky (Director, HR & Admin); Toufiq Ahmed Akash (Director, Finance); Mukabber Hossain (Director, Sales & Business Development); Md. Firoj Mia (Director, Operations); and Md. Mustafizur Rahman (Director, Training & Development).',
      bn: 'আমাদের About পেজে উল্লেখ আছে: মোহাম্মদ আলমগীর কবির (চিফ এক্সিকিউটিভ অফিসার); নাসরিন আক্তার পিংকি (ডিরেক্টর, এইচআর ও অ্যাডমিন); তৌফিক আহমেদ আকাশ (ডিরেক্টর, ফাইন্যান্স); মুকাব্বির হোসেন (ডিরেক্টর, সেলস ও বিজনেস ডেভেলপমেন্ট); মো. ফিরোজ মিয়া (ডিরেক্টর, অপারেশনস); মো. মোস্তাফিজুর রহমান (ডিরেক্টর, ট্রেনিং ও ডেভেলপমেন্ট)।',
    },
    keywords: ['leadership', 'ceo', 'chief executive', 'director', 'directors', 'founder', 'management', 'who runs', 'who leads', 'owner', 'সিইও', 'পরিচালক', 'ডিরেক্টর', 'নেতৃত্ব', 'ম্যানেজমেন্ট', 'প্রতিষ্ঠাতা'],
    source: `${SITE}/about`,
    needsOwnerConfirmation: true,
  },
];

export const CONTACT_DOCS = [
  {
    id: 'contact',
    title: { en: 'Contact MAKTECH', bn: 'যোগাযোগ' },
    answer: {
      en: `You can reach MAKTECH at ${COMPANY.email}, or call ${COMPANY.phone}. Our office is at ${COMPANY.office.address}. You can also book a free consultation through the contact page: ${COMPANY.pages.contact}`,
      bn: `আপনি ${COMPANY.email} ঠিকানায় ইমেইল করতে পারেন অথবা ${COMPANY.phone} নম্বরে ফোন করতে পারেন। আমাদের অফিস: ${COMPANY.office.addressBn}। কন্টাক্ট পেজ থেকে বিনামূল্যে কনসালটেশনও বুক করতে পারেন: ${COMPANY.pages.contact}`,
    },
    keywords: ['contact', 'email', 'phone', 'call', 'number', 'reach', 'mail', 'whatsapp', 'get in touch', 'talk to someone', 'speak with someone', 'speak to someone', 'যোগাযোগ', 'ইমেইল', 'ফোন', 'নম্বর', 'কল', 'হোয়াটসঅ্যাপ', 'jogajog', 'jogajug', 'phone number', 'contact number'],
    source: `${SITE}/contact`,
    link: COMPANY.pages.contact,
  },
  {
    id: 'address',
    title: { en: 'Office address', bn: 'অফিসের ঠিকানা' },
    answer: {
      en: `MAKTECH's office is at ${COMPANY.office.address}. You are standing on the 8th floor right now in this virtual tour.`,
      bn: `MAKTECH-এর অফিস: ${COMPANY.office.addressBn}। এই ভার্চুয়াল ট্যুরে আপনি এখন ৮ম তলায় আছেন।`,
    },
    keywords: ['address', 'location', 'where is the office', 'where are you', 'where is maktech', 'office address', 'majid tower', 'progati sarani', 'dhaka', 'map', 'directions to office', 'ঠিকানা', 'অফিস কোথায়', 'কোথায়', 'মজিদ টাওয়ার', 'প্রগতি সরণি', 'ঢাকা', 'thikana', 'office kothay'],
    source: `${SITE}/contact`,
    link: COMPANY.pages.contact,
  },
  {
    id: 'social',
    title: { en: 'Social media', bn: 'সোশ্যাল মিডিয়া' },
    answer: {
      en: 'MAKTECH is on Facebook (facebook.com/maktechgroup), LinkedIn (linkedin.com/company/maktechgroup), Instagram, YouTube, X, TikTok, Pinterest and Threads — the links are on our website.',
      bn: 'MAKTECH আছে ফেসবুক (facebook.com/maktechgroup), লিংকডইন (linkedin.com/company/maktechgroup), ইনস্টাগ্রাম, ইউটিউব, এক্স, টিকটক, পিন্টারেস্ট ও থ্রেডসে — লিংকগুলো আমাদের ওয়েবসাইটে আছে।',
    },
    keywords: ['social', 'facebook', 'linkedin', 'instagram', 'youtube', 'twitter', 'tiktok', 'social media', 'ফেসবুক', 'লিংকডইন', 'ইনস্টাগ্রাম', 'ইউটিউব', 'সোশ্যাল'],
    source: SITE,
  },
  {
    id: 'careers',
    title: { en: 'Careers', bn: 'ক্যারিয়ার' },
    answer: {
      en: `Interested in joining MAKTECH? Our website invites people to bring their skills and grow with us. Please send your enquiry to ${COMPANY.careersEmail}. I don't have a verified list of current openings here.`,
      bn: `MAKTECH-এ যোগ দিতে আগ্রহী? আমাদের ওয়েবসাইটে দক্ষতা নিয়ে আমাদের সঙ্গে বেড়ে ওঠার আমন্ত্রণ জানানো হয়েছে। অনুগ্রহ করে ${COMPANY.careersEmail} ঠিকানায় আপনার আবেদন পাঠান। বর্তমান খালি পদের যাচাইকৃত তালিকা আমার কাছে নেই।`,
    },
    keywords: ['career', 'careers', 'job', 'jobs', 'hiring', 'vacancy', 'vacancies', 'apply', 'recruitment', 'internship', 'intern', 'join', 'work for maktech', 'work at maktech', 'opening', 'চাকরি', 'ক্যারিয়ার', 'নিয়োগ', 'ইন্টার্নশিপ', 'আবেদন', 'ভ্যাকেন্সি', 'চাকুরি', 'job ache', 'cakri', 'chakri'],
    source: `${SITE} (footer: career@maktechgroup.com)`,
    link: COMPANY.pages.contact,
  },
  {
    id: 'hours',
    title: { en: 'Office hours', bn: 'অফিস সময়' },
    answer: {
      en: "I don't have verified information about office hours yet, but you can contact our team at info@maktechgroup.com. (Our website mentions that consultation times are shown in Dhaka time, GMT+6.)",
      bn: 'অফিস সময় সম্পর্কে আমার কাছে এখনো যাচাইকৃত তথ্য নেই, তবে আপনি info@maktechgroup.com ঠিকানায় আমাদের টিমের সঙ্গে যোগাযোগ করতে পারেন। (আমাদের ওয়েবসাইটে কনসালটেশনের সময় ঢাকার সময় অনুযায়ী, GMT+6, দেখানো হয়।)',
    },
    keywords: ['hours', 'office hours', 'open', 'opening hours', 'timing', 'working hours', 'closed', 'when open', 'অফিস সময়', 'খোলা', 'সময়সূচি', 'কখন খোলা', 'office time'],
    source: `${SITE}/contact`,
  },
];

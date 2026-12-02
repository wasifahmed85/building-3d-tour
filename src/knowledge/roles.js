/**
 * Workstation role CATEGORIES shown on the in-scene employee hotspots.
 * These describe kinds of work done in a software company. They are NOT claims about
 * any individual employee, seat or team — the UI always says so. Responsibilities only
 * restate what MAKTECH's official service pages say.
 */
export const ROLES = [
  { id: 'frontend', name: { en: 'Frontend Developer', bn: 'ফ্রন্টএন্ড ডেভেলপার' },
    does: { en: 'Builds the part of a product people see and use — for example React.js component systems with clean state management.', bn: 'প্রোডাক্টের যে অংশ মানুষ দেখে ও ব্যবহার করে তা তৈরি করেন — যেমন পরিচ্ছন্ন স্টেট ম্যানেজমেন্টসহ React.js কম্পোনেন্ট সিস্টেম।' },
    services: ['react-node', 'mern', 'web-fullstack'], tools: ['React.js'] },
  { id: 'backend', name: { en: 'Backend Developer', bn: 'ব্যাকএন্ড ডেভেলপার' },
    does: { en: 'Builds the server side — APIs, databases, authentication and performance — for example with Node.js/Express or Laravel.', bn: 'সার্ভার সাইড তৈরি করেন — API, ডাটাবেস, অথেন্টিকেশন ও পারফরম্যান্স — যেমন Node.js/Express বা Laravel দিয়ে।' },
    services: ['laravel', 'mern', 'react-node'], tools: ['Node.js', 'Express.js', 'Laravel', 'MongoDB'] },
  { id: 'fullstack', name: { en: 'Full-Stack Developer', bn: 'ফুল-স্ট্যাক ডেভেলপার' },
    does: { en: 'Works across frontend and backend of a web product, from database design to the user interface and deployment.', bn: 'ওয়েব প্রোডাক্টের ফ্রন্টএন্ড ও ব্যাকএন্ড উভয় দিকেই কাজ করেন — ডাটাবেস ডিজাইন থেকে ইউজার ইন্টারফেস ও ডিপ্লয়মেন্ট পর্যন্ত।' },
    services: ['web-fullstack', 'mern'], tools: ['MERN stack'] },
  { id: 'laravel', name: { en: 'Laravel Developer', bn: 'Laravel ডেভেলপার' },
    does: { en: 'Builds robust, secure web applications, APIs, admin panels and dashboards on the Laravel PHP framework.', bn: 'Laravel PHP ফ্রেমওয়ার্কে মজবুত, নিরাপদ ওয়েব অ্যাপ্লিকেশন, API, অ্যাডমিন প্যানেল ও ড্যাশবোর্ড তৈরি করেন।' },
    services: ['laravel'], tools: ['Laravel', 'PHP', 'Eloquent ORM'] },
  { id: 'cms', name: { en: 'WordPress / CMS Developer', bn: 'ওয়ার্ডপ্রেস / সিএমএস ডেভেলপার' },
    does: { en: 'Creates custom CMS-based websites and online stores that are easy to manage — WordPress, WooCommerce, Shopify or Wix.', bn: 'ব্যবস্থাপনায় সহজ কাস্টম সিএমএস-ভিত্তিক ওয়েবসাইট ও অনলাইন স্টোর তৈরি করেন — WordPress, WooCommerce, Shopify বা Wix।' },
    services: ['cms'], tools: ['WordPress', 'WooCommerce', 'Shopify', 'Wix'] },
  { id: 'mobile', name: { en: 'Mobile App Developer', bn: 'মোবাইল অ্যাপ ডেভেলপার' },
    does: { en: 'Builds iOS and Android apps from a single Flutter codebase.', bn: 'একটি Flutter কোডবেস থেকে iOS ও Android অ্যাপ তৈরি করেন।' },
    services: ['flutter'], tools: ['Flutter'] },
  { id: 'uiux', name: { en: 'UI/UX Designer', bn: 'ইউআই/ইউএক্স ডিজাইনার' },
    does: { en: 'Designs user-centred interfaces — from discovery and wireframes to visual systems and developer hand-off.', bn: 'ব্যবহারকারীকেন্দ্রিক ইন্টারফেস ডিজাইন করেন — ডিসকভারি ও ওয়্যারফ্রেম থেকে ভিজ্যুয়াল সিস্টেম ও ডেভেলপার হ্যান্ড-অফ পর্যন্ত।' },
    services: ['uiux', 'graphic'], tools: ['Figma'] },
  { id: 'qa', name: { en: 'QA Engineer', bn: 'কিউএ ইঞ্জিনিয়ার' },
    does: { en: 'Tests software to help catch problems before release. (General description of the role.)', bn: 'রিলিজের আগে সমস্যা ধরতে সফটওয়্যার টেস্ট করেন। (পদটির সাধারণ বর্ণনা।)' },
    services: ['web-fullstack', 'support'], tools: [] },
  { id: 'marketing', name: { en: 'Digital Marketing Specialist', bn: 'ডিজিটাল মার্কেটিং বিশেষজ্ঞ' },
    does: { en: 'Plans SEO and digital campaigns linked to business outcomes.', bn: 'ব্যবসায়িক ফলাফলের সঙ্গে যুক্ত এসইও ও ডিজিটাল ক্যাম্পেইন পরিকল্পনা করেন।' },
    services: ['marketing'], tools: ['SEO'] },
  { id: 'pm', name: { en: 'Project Manager', bn: 'প্রজেক্ট ম্যানেজার' },
    does: { en: 'Keeps every moving part aligned — on scope, on time, and on purpose.', bn: 'প্রতিটি অংশকে একই লক্ষ্যে সাজিয়ে রাখেন — পরিধি, সময় ও উদ্দেশ্য ঠিক রেখে।' },
    services: ['custom-saas'], tools: [] },
];

export const ROLE_DISCLAIMER = {
  en: 'Role category shown for illustration. This virtual office does not show real employees, names or seating.',
  bn: 'পদের ধরনটি উদাহরণ হিসেবে দেখানো হয়েছে। এই ভার্চুয়াল অফিসে প্রকৃত কর্মী, নাম বা বসার জায়গা দেখানো হয় না।',
};

export const roleById = (id) => ROLES.find((r) => r.id === id);

/**
 * Scene destinations the receptionist can walk visitors to. They map to rooms of the real
 * 8th-floor plan (config/officeLayout.js) — never to invented departments.
 *
 *  point     – world (x, z) where the guide stops (must be walkable; checked at start-up)
 *  visitable – false = private / restricted: described, but visitors are not taken inside
 *
 * SERVICE_LOCATION maps service categories to a *workspace to show*. The company has not
 * supplied which team sits where, so every service points to the main open workspace and the
 * receptionist words it that way ("the main open workspace"), never "the X team sits here".
 */
export const LOCATIONS = [
  {
    id: 'reception', room: 'reception', visitable: true, point: { x: 24.7, z: 12.3 },
    at: { bn: 'রিসিপশনে' },
    name: { en: 'Reception', bn: 'রিসিপশন' },
    keywords: ['reception', 'front desk', 'lobby', 'entrance', 'রিসিপশন', 'ফ্রন্ট ডেস্ক', 'লবি', 'প্রবেশপথ'],
    where: { en: 'You are in it — Reception is just inside the 8th-floor office entrance.', bn: 'আপনি এখন সেখানেই আছেন — ৮ম তলার অফিসের প্রবেশপথের ঠিক ভেতরেই রিসিপশন।' },
    intro: { en: 'This is our Reception area, where visitors are welcomed.', bn: 'এটি আমাদের রিসিপশন এলাকা, যেখানে অতিথিদের স্বাগত জানানো হয়।' },
  },
  {
    id: 'sales', room: 'sales', visitable: true, point: { x: 13.8, z: 11.95 },
    at: { bn: 'সেলস ডিপার্টমেন্টে' },
    name: { en: 'Sales Department', bn: 'সেলস ডিপার্টমেন্ট' },
    keywords: ['sales', 'sales room', 'sales department', 'sales team', 'business development', 'সেলস', 'সেলস রুম', 'সেলস টিম', 'বিজনেস ডেভেলপমেন্ট'],
    where: { en: 'The Sales Department is to the right of Reception as you come in, past the Playground.', bn: 'ভেতরে ঢুকে রিসিপশনের ডানদিকে, প্লেগ্রাউন্ড পেরিয়ে সেলস ডিপার্টমেন্ট।' },
    intro: { en: 'This is the Sales Department room.', bn: 'এটি সেলস ডিপার্টমেন্টের রুম।' },
  },
  {
    id: 'workstation', room: 'workstation', visitable: true, point: { x: 17.6, z: 7.3 },
    at: { bn: 'ওয়ার্কস্টেশন এলাকায়' },
    name: { en: 'Workstation Area', bn: 'ওয়ার্কস্টেশন এলাকা' },
    keywords: ['workstation', 'workstations', 'open area', 'open space', 'workspace', 'ওয়ার্কস্টেশন', 'ওপেন এরিয়া', 'ওপেন স্পেস'],
    where: { en: 'The open Workstation Area is on the same side as Sales, just beyond the Playground.', bn: 'ওপেন ওয়ার্কস্টেশন এলাকা সেলসের একই পাশে, প্লেগ্রাউন্ডের ঠিক পরেই।' },
    intro: { en: 'This is the open Workstation Area — 39 workstations.', bn: 'এটি ওপেন ওয়ার্কস্টেশন এলাকা — ৩৯টি ওয়ার্কস্টেশন।' },
  },
  {
    id: 'operations', room: 'operations', visitable: true, point: { x: 35.8, z: 18.9 },
    at: { bn: 'অপারেশনস এলাকায়' },
    name: { en: 'Operations Area', bn: 'অপারেশনস এলাকা' },
    keywords: ['operations', 'operation', 'operations room', 'operations area', 'main office', 'development team', 'dev team', 'developers', 'engineering', 'workspace', 'অপারেশনস', 'অপারেশন', 'ডেভেলপমেন্ট টিম', 'ডেভেলপার'],
    where: { en: 'The Operations area is our large open-plan workspace, through the glass door on the east side of Reception.', bn: 'অপারেশনস এলাকা আমাদের বড় ওপেন-প্ল্যান ওয়ার্কস্পেস, রিসিপশনের পূর্ব পাশের কাচের দরজা দিয়ে।' },
    intro: { en: 'This is the Operations area — our main open workspace, with around 120 workstations.', bn: 'এটি অপারেশনস এলাকা — আমাদের প্রধান ওপেন ওয়ার্কস্পেস, যেখানে প্রায় ১২০টি ওয়ার্কস্টেশন আছে।' },
  },
  {
    id: 'meeting', room: 'meeting', visitable: true, point: { x: 22.6, z: 15.2 },
    at: { bn: 'মিটিং রুমে' },
    name: { en: 'Meeting Room', bn: 'মিটিং রুম' },
    keywords: ['meeting', 'meeting room', 'conference', 'conference room', 'boardroom', 'মিটিং', 'মিটিং রুম', 'কনফারেন্স'],
    where: { en: 'The Meeting Room is right behind Reception.', bn: 'মিটিং রুম রিসিপশনের ঠিক পেছনেই।' },
    intro: { en: 'This is our main Meeting Room, with seating for 18 according to our floor plan.', bn: 'এটি আমাদের প্রধান মিটিং রুম; ফ্লোর প্ল্যান অনুযায়ী এখানে ১৮ জনের বসার ব্যবস্থা আছে।' },
  },
  {
    id: 'pantry', room: 'pantry', visitable: true, point: { x: 18.6, z: 15.9 },
    at: { bn: 'প্যান্ট্রি এলাকায়' },
    name: { en: 'Pantry Area', bn: 'প্যান্ট্রি এলাকা' },
    keywords: ['pantry', 'dining', 'cafeteria', 'canteen', 'lunch', 'tea', 'coffee', 'প্যান্ট্রি', 'ক্যান্টিন', 'খাবার', 'চা', 'কফি'],
    where: { en: 'The Pantry Area is south of the Playground, towards the back of the office.', bn: 'প্যান্ট্রি এলাকা প্লেগ্রাউন্ডের দক্ষিণে, অফিসের পেছনের দিকে।' },
    intro: { en: 'This is the Pantry Area — a dining space with seating for 12 according to our floor plan.', bn: 'এটি প্যান্ট্রি এলাকা — ফ্লোর প্ল্যান অনুযায়ী ১২ জনের বসার খাবারের জায়গা।' },
  },
  {
    id: 'kitchen', room: 'kitchen', visitable: true, point: { x: 16.2, z: 21.2 },
    at: { bn: 'কিচেনে' },
    name: { en: 'Kitchen', bn: 'কিচেন' },
    keywords: ['kitchen', 'কিচেন', 'রান্নাঘর'],
    where: { en: 'The Kitchen is next to the Pantry Area.', bn: 'কিচেন প্যান্ট্রি এলাকার পাশেই।' },
    intro: { en: 'This is the office Kitchen.', bn: 'এটি অফিসের কিচেন।' },
  },
  {
    id: 'playground', room: 'playground', visitable: true, point: { x: 17.2, z: 11.0 },
    at: { bn: 'প্লেগ্রাউন্ডে' },
    name: { en: 'Playground', bn: 'প্লেগ্রাউন্ড' },
    keywords: ['playground', 'play area', 'recreation', 'game', 'games', 'foosball', 'প্লেগ্রাউন্ড', 'খেলা', 'গেম'],
    where: { en: 'The Playground is between Reception and the Sales Department.', bn: 'প্লেগ্রাউন্ড রিসিপশন ও সেলস ডিপার্টমেন্টের মাঝখানে।' },
    intro: { en: 'This is the Playground, a recreation corner.', bn: 'এটি প্লেগ্রাউন্ড, একটি বিনোদনের কোণ।' },
  },
  // ---- private / restricted — described only
  {
    id: 'server', room: 'server', visitable: false,
    name: { en: 'Server Room', bn: 'সার্ভার রুম' },
    keywords: ['server', 'server room', 'servers', 'সার্ভার', 'সার্ভার রুম'],
    where: { en: 'The Server Room is behind the Meeting Room. It is a restricted area, so visitors are not taken inside.', bn: 'সার্ভার রুম মিটিং রুমের পেছনে। এটি সংরক্ষিত এলাকা, তাই অতিথিদের ভেতরে নেওয়া হয় না।' },
  },
  {
    id: 'ceo', room: 'ceo', visitable: false,
    name: { en: 'CEO Room', bn: 'সিইও রুম' },
    keywords: ['ceo room', 'ceo office', 'ceo', 'সিইও রুম', 'সিইও'],
    where: { en: 'The CEO Room is in the north-east corner of the office. It is a private office, so visitors are not taken inside.', bn: 'সিইও রুম অফিসের উত্তর-পূর্ব কোণে। এটি একটি ব্যক্তিগত অফিস, তাই অতিথিদের ভেতরে নেওয়া হয় না।' },
  },
  {
    id: 'private-rooms', room: 'private', visitable: false,
    name: { en: 'Director and team rooms', bn: 'ডিরেক্টর ও টিম রুম' },
    keywords: ['director room', 'director office', 'pr team', 'pr team room', 'business development room', 'finance room', 'ডিরেক্টর রুম', 'পিআর টিম', 'ফাইন্যান্স রুম'],
    where: { en: 'The director offices and team rooms around the Operations area are private, so visitors are not taken inside.', bn: 'অপারেশনস এলাকার চারপাশের ডিরেক্টর অফিস ও টিম রুমগুলো ব্যক্তিগত, তাই অতিথিদের ভেতরে নেওয়া হয় না।' },
  },
  {
    id: 'washroom', room: 'washroom', visitable: false,
    name: { en: 'Washrooms', bn: 'ওয়াশরুম' },
    keywords: ['washroom', 'washrooms', 'toilet', 'restroom', 'bathroom', 'wc', 'ওয়াশরুম', 'টয়লেট', 'বাথরুম'],
    where: { en: 'There are washrooms near the lift lobby side of the office and along the east corridor beside the Server Room; the signs on the doors will help you.', bn: 'অফিসের লিফট লবির পাশে এবং সার্ভার রুমের পাশের পূর্ব করিডোরে ওয়াশরুম আছে; দরজার সাইন দেখে নিতে পারবেন।' },
  },
];

/**
 * Stops of the office tour in front of the private rooms around Operations. The visitor views
 * each one through its glass front from the corridor — never inside. Kept out of LOCATIONS so
 * questions about these rooms are still answered by the private-room entries above.
 *  look – the point the visitor turns to (into the room)
 */
export const TOUR_VIEWS = [
  {
    id: 'view-opDirector', room: 'opDirector', visitable: true, point: { x: 36.0, z: 25.95 }, look: { x: 33.6, z: 28.6 }, // at the foot of the aisle from Operations: no walk round the desks
    name: { en: 'Operation Director Room', bn: 'অপারেশন ডিরেক্টর রুম' }, at: { bn: 'অপারেশন ডিরেক্টর রুমে' },
    intro: { en: "This is the Operation Director's room. It is a private office, so we view it from the corridor.", bn: 'এটি অপারেশন ডিরেক্টরের রুম। এটি একটি ব্যক্তিগত অফিস, তাই আমরা করিডোর থেকে দেখছি।' },
  },
  {
    id: 'view-bizDev', room: 'bizDev', visitable: true, point: { x: 38.7, z: 25.95 }, look: { x: 38.7, z: 29 },
    name: { en: 'Business Development Room', bn: 'বিজনেস ডেভেলপমেন্ট রুম' }, at: { bn: 'বিজনেস ডেভেলপমেন্ট রুমে' },
    intro: { en: 'Next door is the Business Development room.', bn: 'পাশেই বিজনেস ডেভেলপমেন্ট রুম।' },
  },
  {
    id: 'view-finance', room: 'finance', visitable: true, point: { x: 49.3, z: 25.95 }, look: { x: 49.3, z: 29 },
    name: { en: 'Finance & BD Director Room', bn: 'ফাইন্যান্স ও বিডি ডিরেক্টর রুম' }, at: { bn: 'ফাইন্যান্স ও বিডি ডিরেক্টর রুমে' },
    intro: { en: 'At the end of this side is the room of our Finance Director and Business Development Director.', bn: 'এই পাশের শেষে আমাদের ফাইন্যান্স ডিরেক্টর ও বিজনেস ডেভেলপমেন্ট ডিরেক্টরের রুম।' },
  },
  {
    id: 'view-ceo', room: 'ceo', visitable: true, point: { x: 46.9, z: 5.5 }, look: { x: 46.9, z: 2 },
    name: { en: 'CEO Room', bn: 'সিইও রুম' }, at: { bn: 'সিইও রুমে' },
    intro: { en: "On the north side, in the corner, is the CEO's office. It is a private office, so we view it from outside.", bn: 'উত্তর পাশের কোণে সিইও-র অফিস। এটি একটি ব্যক্তিগত অফিস, তাই আমরা বাইরে থেকে দেখছি।' },
  },
  {
    id: 'view-prTeam', room: 'prTeam', visitable: true, point: { x: 40.9, z: 5.5 }, look: { x: 40.9, z: 2 },
    name: { en: 'PR Team Room', bn: 'পিআর টিম রুম' }, at: { bn: 'পিআর টিম রুমে' },
    intro: { en: 'This is the PR Team room.', bn: 'এটি পিআর টিমের রুম।' },
  },
  {
    id: 'view-makteck', room: 'makteck', visitable: true, point: { x: 35.1, z: 5.5 }, look: { x: 35.1, z: 2 },
    name: { en: 'MAKTECH Innovative Director Room', bn: 'মেকটেক ইনোভেটিভ ডিরেক্টর রুম' }, at: { bn: 'মেকটেক ইনোভেটিভ ডিরেক্টর রুমে' },
    intro: { en: 'And this is the room of the MAKTECH Innovative Director.', bn: 'আর এটি মেকটেক ইনোভেটিভ ডিরেক্টরের রুম।' },
  },
];

/** Where each service category is shown. Configurable; see header note. */
export const SERVICE_LOCATION = {
  default: 'operations',
};

/** place name in the form used after "to / at" (Bangla needs the locative case) */
export const placeAt = (loc, lang) => (lang === 'bn' && loc.at?.bn) || (typeof loc.name === 'string' ? loc.name : (loc.name?.[lang] ?? loc.name.en));
export const locationById = (id) => LOCATIONS.find((l) => l.id === id) ?? TOUR_VIEWS.find((l) => l.id === id);
export const locationForService = (serviceId) => locationById(SERVICE_LOCATION[serviceId] ?? SERVICE_LOCATION.default);

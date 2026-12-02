import { COMPANY } from './company.js';

/**
 * Portfolio content collection.
 *
 * A project is shown to visitors ONLY when `approved === true` AND it has real evidence:
 * an approved description, a service category and an official case-study URL.
 * Everything the website publishes is recorded here, but unverified / template-looking
 * material stays `approved:false` until the company owner signs it off.
 *
 * Review of https://maktechgroup.com on 2026-10-29:
 *  - /case-study lists 4 projects. Their detail pages name the CEO ("Md Alamgir Kabir") as the
 *    client of every project, repeat the same "14 weeks" timeline, and quote metrics / an award /
 *    certifications that cannot be verified (e.g. "NPS 32 → 78", "Best Banking App UX 2024",
 *    "SOC 2 Type II"). That reads as sample content, so they are NOT approved.
 *  - The home page "Our Work" cards add other titles with a "handles 80% of support queries" claim.
 *  - The "Client Stories" testimonials use template names/companies and are never used here.
 *
 * To publish a project: fill `description` (approved wording), `techStack`, `asset`, then set
 * `approved: true` and `status: 'approved'`.
 */
export const PORTFOLIO = [
  {
    id: 'fintech-mobile-banking-app',
    title: 'FinTech Mobile Banking App',
    description: null,
    serviceCategory: 'uiux',
    techStack: [],
    asset: null,
    url: `${COMPANY.pages.caseStudy}/fintech-mobile-banking-app`,
    status: 'pending-verification',
    approved: false,
    reviewNote: 'Published on the website, but the page lists the CEO as client and includes unverified metrics and an award claim.',
  },
  {
    id: 'healthcare-patient-portal',
    title: 'Healthcare Patient Portal',
    description: null,
    serviceCategory: 'uiux',
    techStack: [],
    asset: null,
    url: `${COMPANY.pages.caseStudy}/healthcare-patient-portal`,
    status: 'pending-verification',
    approved: false,
    reviewNote: 'Lists the CEO as client; includes unverified results and compliance/certification claims.',
  },
  {
    id: 'elearning-platform-redesign',
    title: 'E-Learning Platform Redesign',
    description: null,
    serviceCategory: 'uiux',
    techStack: [],
    asset: null,
    url: `${COMPANY.pages.caseStudy}/elearning-platform-redesign`,
    status: 'pending-verification',
    approved: false,
    reviewNote: 'Not reviewed in detail; same template structure as the other case studies.',
  },
  {
    id: 'restaurant-ordering-system',
    title: 'Restaurant Ordering System',
    description: null,
    serviceCategory: 'uiux',
    techStack: [],
    asset: null,
    url: `${COMPANY.pages.caseStudy}/restaurant-ordering-system`,
    status: 'pending-verification',
    approved: false,
    reviewNote: 'Not reviewed in detail; same template structure as the other case studies.',
  },
  {
    id: 'home-customer-support-ai-chatbot',
    title: 'Customer Support AI Chatbot',
    description: null,
    serviceCategory: 'ai',
    techStack: [],
    asset: null,
    url: null,
    status: 'pending-verification',
    approved: false,
    reviewNote: 'Home-page card only; its description contains an unverified performance statistic and it has no case-study page.',
  },
];

const hasEvidence = (p) => !!(p.url && p.description && p.serviceCategory);

/** Projects that may be shown to visitors */
export const approvedProjects = () => PORTFOLIO.filter((p) => p.approved && p.status === 'approved' && hasEvidence(p));

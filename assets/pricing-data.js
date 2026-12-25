/* ============================================================
   SyncReach pricing: the single source of truth.
   Every price on /pricing (cards, lists and calculator) comes from
   this file. Prices are whole Canadian dollars, before GST/HST/QST/PST.
   After editing, run `npm run pricing` to refresh the static HTML in
   pricing.html, then `npm test`.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SR_PRICING = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var ONBOARDING = 249;          // Visibility, Growth and Scale only
  var BUNDLE = [ { min: 5, rate: 0.08 }, { min: 3, rate: 0.05 } ];

  /* Monthly growth plans. Exactly one (or none) can be chosen. */
  var plans = [
    {
      id: 'visibility', name: 'Visibility', price: 249, onboarding: true,
      term: 'Month-to-month',
      best: 'For businesses that need to look credible and stay visible locally.',
      includes: [
        'One location',
        'Up to three core services',
        'Google Business Profile optimization and monitoring',
        'Local listing and citation monitoring',
        'Review monitoring and a review-request system',
        'Google, Maps and AI-answer visibility checks',
        'Basic website and technical-SEO checks',
        'A monthly plain-language report',
        'Email support'
      ],
      excludes: [
        'Articles or service-page writing',
        'Ongoing SEO implementation beyond minor corrections',
        'Social media management',
        'Advertising management or ad spend'
      ]
    },
    {
      id: 'growth', name: 'Growth', price: 799, onboarding: true, popular: true,
      term: '90-day initial term, then month-to-month',
      best: 'For businesses that want a steady flow of local inquiries.',
      inherits: 'Everything in Visibility, plus:',
      includes: [
        'Up to six core services',
        'Ongoing local and on-page SEO implementation',
        'Two articles, service pages or location pages a month',
        'Four Google Business Profile posts a month',
        'Competitor and AI-visibility monitoring',
        'A review-generation strategy',
        'Lead and call-tracking setup and reporting',
        'One 30-minute strategy and review call a month'
      ]
    },
    {
      id: 'scale', name: 'Scale', price: 1599, onboarding: true,
      term: '90-day initial term, then month-to-month',
      best: 'For competitive markets, broader service ranges or two locations.',
      inherits: 'Everything in Growth, plus:',
      includes: [
        'Up to two locations',
        'Up to ten core services',
        'Four articles, service pages or location pages a month',
        'Authority and outreach support',
        'Landing-page and conversion improvements',
        'Advanced lead and campaign reporting',
        'One 60-minute strategy and review call a month',
        'Priority support'
      ]
    },
    {
      id: 'custom', name: 'Custom', price: 2499, from: true, onboarding: false,
      term: 'Set in your written proposal',
      best: 'For businesses that need more than Scale.',
      includes: [
        'Three or more locations',
        'Highly competitive markets',
        'Bilingual English/French programs',
        'E-commerce growth programs',
        'A fractional digital team'
      ],
      note: 'Scope and price are confirmed in a written proposal after a consultation.'
    }
  ];

  /* Monthly add-ons and standalone channels.
     group: one choice per group (radio); otherwise any number.
     qty: quantity item (counts once toward the bundle discount).
     requires / hiddenWith: double-counting rules used by the calculator. */
  var monthly = [
    { section: 'Content and local growth', items: [
      { id: 'blog', name: 'Blog content', price: 349, desc: 'Two articles a month.', hiddenWith: ['growth', 'scale'] },
      { id: 'extraArticle', name: 'Additional article', price: 199, unit: 'each', qty: true, desc: 'One more article a month.', requires: ['growth', 'scale', 'blog'] },
      { id: 'extraLocation', name: 'Additional office location', price: 199, unit: 'each', qty: true, desc: 'One more location covered by your plan.', requires: ['visibility', 'growth', 'scale', 'custom'] },
      { id: 'outreach', name: 'Authority and outreach support', price: 399, desc: 'Earned mentions and links from relevant Canadian sites.', requires: ['visibility', 'growth'], hiddenWith: ['scale'] }
    ]},
    { section: 'Social media', items: [
      { id: 'linkedin', name: 'LinkedIn', price: 209, desc: 'Two text posts and two carousels a month.' },
      { id: 'youtube', name: 'YouTube', price: 249, desc: 'Four Shorts a month.' },
      { id: 'facebook', name: 'Facebook', price: 349, desc: 'Four short-form videos and four carousels a month.' },
      { id: 'instagram', name: 'Instagram', price: 549, desc: 'Eight Reels a month.' },
      { id: 'tiktok', name: 'TikTok', price: 549, desc: 'Eight short-form videos a month.' },
      { id: 'stories', name: 'Instagram Stories', price: 69, unit: 'per pack of four', qty: true, desc: 'Four Stories per pack, every month.' }
    ]},
    { section: 'Email and SMS', items: [
      { id: 'newsletter', name: 'Monthly email newsletter', price: 249, desc: 'One branded newsletter a month, CASL-ready.' },
      { id: 'emailCampaign', name: 'Additional email campaign', price: 199, desc: 'One more campaign each month.' },
      { id: 'smsReminder', name: 'Appointment-reminder SMS', price: 149, desc: 'Automated confirmations and reminders.' },
      { id: 'smsFollow', name: 'Lead-follow-up SMS', price: 149, desc: 'An instant text to every new lead.' },
      { id: 'smsAdvanced', name: 'Advanced SMS automation', price: 549, desc: 'Multi-step text workflows across your customer journey.' }
    ]},
    { section: 'Website care', group: 'care', items: [
      { id: 'careEssential', name: 'Essential Care', price: 129, desc: 'Keeps a small site safe and online.',
        spec: { updates: 'Weekly software, plugin and theme updates', backups: 'Daily backups, kept 30 days', monitoring: 'Uptime checks every 5 minutes and a monthly security scan', response: 'Reply within 2 business days', changes: 'No content-change time included', hosting: 'Managed hosting for one standard site' } },
      { id: 'careGrowth', name: 'Growth Care', price: 249, desc: 'For a site you change often.',
        spec: { updates: 'Weekly updates, checked on your live site afterwards', backups: 'Daily backups, kept 60 days, with an off-site copy', monitoring: 'Uptime checks every minute and a weekly malware scan', response: 'Reply within 1 business day', changes: '1 hour of content changes a month', hosting: 'Managed hosting for one standard site' } },
      { id: 'carePriority', name: 'Priority Care', price: 449, desc: 'For a site your business depends on.',
        spec: { updates: 'Weekly updates, tested on a staging copy first', backups: 'Daily backups, kept 90 days, plus one before every update', monitoring: 'Uptime checks every minute, weekly malware scan and a monthly speed check', response: 'Reply within 4 business hours', changes: '3 hours of content changes a month and a quarterly conversion review', hosting: 'Managed hosting for one standard site' } }
    ]},
    { section: 'Automation support', group: 'autoSupport', items: [
      { id: 'sysMaint', name: 'System Maintenance', price: 129, desc: 'We watch your workflows and fix what breaks.' },
      { id: 'sysOpt', name: 'System Optimization', price: 199, desc: 'Maintenance, plus a monthly improvement to one workflow.' }
    ]}
  ];

  /* One-time projects. group: one choice per group. from: starting price. */
  var oneTime = [
    { section: 'Websites', group: 'website', items: [
      { id: 'landing', name: 'Landing Page', price: 399,
        desc: 'A focused one-page website. It is not a full business website.',
        spec: { pages: 'One page, up to five sections', design: 'A proven layout adapted to your brand', copy: 'You supply the text; we edit it for clarity', revisions: 'Two rounds', integrations: 'Contact form set up for CASL, analytics and basic on-page SEO' } },
      { id: 'starter', name: 'Starter Business Website', price: 1799,
        desc: 'A complete small-business site.',
        spec: { pages: 'Up to 5 pages', design: 'A proven layout, customized to your brand', copy: 'You supply the text; we edit and structure it', revisions: 'Two rounds', integrations: 'Contact form, Google Business Profile link, analytics and basic SEO structure' } },
      { id: 'growthSite', name: 'Growth Business Website', price: 3499,
        desc: 'More pages and stronger search structure.',
        spec: { pages: 'Up to 10 pages, with a blog, team profiles and service pages', design: 'Semi-custom design', copy: 'We write the home page and up to three key pages; you supply the rest', revisions: 'Three rounds', integrations: 'Contact and quote forms, newsletter signup, analytics and on-page SEO' } },
      { id: 'authority', name: 'Authority Business Website', price: 5999,
        desc: 'For businesses that compete on content and trust.',
        spec: { pages: 'Up to 20 pages, including a resource centre', design: 'Fully custom design', copy: 'We write up to six key pages; you supply the rest', revisions: 'Three rounds', integrations: 'Advanced lead capture, online booking, analytics and on-page SEO, ready for a CRM' } }
    ]},
    { section: 'Website add-ons', items: [
      { id: 'customLanding', name: 'Fully custom landing-page design', price: 399 },
      { id: 'blogSection', name: 'Blog and article section', price: 349 },
      { id: 'extraPage', name: 'Additional standard page', price: 129, unit: 'each', qty: true },
      { id: 'seoPage', name: 'SEO service or location page with original copy', price: 349, unit: 'each', qty: true },
      { id: 'teamPage', name: 'Team-member profile page', price: 249, unit: 'each', qty: true },
      { id: 'copywriting', name: 'Website copywriting', price: 199, from: true, unit: 'per page', qty: true },
      { id: 'quoteForm', name: 'Advanced lead or quote form', price: 349 },
      { id: 'booking', name: 'Online booking integration', price: 199 },
      { id: 'crm', name: 'CRM integration', price: 499 },
      { id: 'bilingual', name: 'Bilingual English/French website framework', price: 499, desc: 'Structure only. Professional translation is quoted separately.' },
      { id: 'a11y', name: 'Accessibility review and corrections', price: 299 },
      { id: 'privacy', name: 'Privacy and consent setup', price: 399 }
    ]},
    { section: 'Plan add-on pages', items: [
      { id: 'planPage', name: 'Additional service or location page for a plan client', price: 299, unit: 'each', qty: true,
        desc: 'A one-time page added to your live site while you are on a monthly plan.', requires: ['visibility', 'growth', 'scale', 'custom'] }
    ]},
    { section: 'Search projects', items: [
      { id: 'audit', name: 'Initial SEO audit', price: 399, hiddenWith: ['visibility', 'growth', 'scale'],
        desc: 'Start Visibility, Growth or Scale within 30 days and the $249 onboarding fee is waived, because the audit is already done.' },
      { id: 'citations', name: 'Citation cleanup project', price: 349 }
    ]},
    { section: 'Automation, CRM and AI', group: 'automation', items: [
      { id: 'basicLead', name: 'Basic Lead Capture System', price: 299, desc: 'One inquiry form, email alerts and routing.' },
      { id: 'leadBooking', name: 'Lead Capture and Booking System', price: 499, desc: 'Lead capture plus online booking.' },
      { id: 'crmLead', name: 'CRM-Connected Lead System', price: 899, desc: 'Leads flow into your CRM with follow-up tasks.' },
      { id: 'advWorkflow', name: 'Advanced Workflow', price: 1299, from: true, desc: 'Multi-step workflows, scoped in writing.' }
    ]},
    { section: 'Automation add-ons', items: [
      { id: 'integration', name: 'Additional software integration', price: 399 },
      { id: 'esign', name: 'Electronic-signature integration', price: 349 },
      { id: 'docUpload', name: 'Document-upload workflow', price: 299 },
      { id: 'routing', name: 'Advanced lead routing', price: 299 },
      { id: 'emailSeq', name: 'Additional email sequence', price: 349 },
      { id: 'smsSeq', name: 'Additional SMS sequence', price: 449 },
      { id: 'callTracking', name: 'Call-tracking integration', price: 299 },
      { id: 'advEmail', name: 'Advanced email automation setup', price: 599 },
      { id: 'segments', name: 'Advanced audience segmentation', price: 249 },
      { id: 'smsWorkflow', name: 'Additional SMS workflow', price: 199, monthly: 99, desc: '$199 setup, then $99 a month.' }
    ]},
    { section: 'Branding and design', group: 'brand', items: [
      { id: 'logoRefresh', name: 'Logo Refresh', price: 199 },
      { id: 'newLogo', name: 'New Logo', price: 399 },
      { id: 'identity', name: 'Visual Identity', price: 799 },
      { id: 'brandSystem', name: 'Complete Brand System', price: 3999, from: true }
    ]},
    { section: 'Brand extras', items: [
      { id: 'stationery', name: 'Business-card and stationery set', price: 399 },
      { id: 'socialKit', name: 'Social-media template kit', price: 199 },
      { id: 'brochure', name: 'Four-page digital brochure', price: 199 },
      { id: 'messaging', name: 'Brand messaging and positioning', price: 799 }
    ]},
    { section: 'Custom implementation', items: [
      { id: 'discovery', name: 'Strategy and Discovery Session', price: 349 }
    ]},
    { section: 'Implementation blocks', group: 'blocks', items: [
      { id: 'block10', name: 'Ten-Hour Implementation Block', price: 1499 },
      { id: 'block20', name: 'Twenty-Hour Implementation Block', price: 2799 },
      { id: 'block40', name: 'Forty-Hour Implementation Block', price: 4999 }
    ]}
  ];

  /* Starting prices used in headlines across the site. */
  var startingPrices = { website: 399, plan: 249, social: 209, automation: 299, search: 249 };

  return { currency: 'CAD', onboarding: ONBOARDING, bundle: BUNDLE, plans: plans, monthly: monthly, oneTime: oneTime, startingPrices: startingPrices };
});

const COMPETITIVE_SITES = {
  taxplaniq: {
    name: 'TaxPlanIQ',
    baseUrl: 'https://taxplaniq.com',
    pages: [
      {
        path: '/',
        name: 'Homepage',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content, .text-content',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/features',
        name: 'Features',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/pricing',
        name: 'Pricing',
        selectors: {
          headlines: 'h1, h2, h3',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          copyBody: 'p, .description'
        }
      }
    ],
    excludeSelectors: [
      '.blog', '.news', 'article', '.post', '[class*="blog"]', '[class*="article"]'
    ]
  },
  rightcapital: {
    name: 'RightCapital',
    baseUrl: 'https://rightcapital.com',
    pages: [
      {
        path: '/',
        name: 'Homepage',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content, .text-content',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/features',
        name: 'Features',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/pricing',
        name: 'Pricing',
        selectors: {
          headlines: 'h1, h2, h3',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          copyBody: 'p, .description'
        }
      }
    ],
    excludeSelectors: [
      '.blog', '.news', 'article', '.post', '[class*="blog"]', '[class*="article"]'
    ]
  },
  fpalpha: {
    name: 'FP Alpha',
    baseUrl: 'https://fpalpha.com',
    pages: [
      {
        path: '/',
        name: 'Homepage',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content, .text-content',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/features',
        name: 'Features',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/pricing',
        name: 'Pricing',
        selectors: {
          headlines: 'h1, h2, h3',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          copyBody: 'p, .description'
        }
      }
    ],
    excludeSelectors: [
      '.blog', '.news', 'article', '.post', '[class*="blog"]', '[class*="article"]'
    ]
  },
  taxstatus: {
    name: 'TaxStatus',
    baseUrl: 'https://taxstatus.com',
    pages: [
      {
        path: '/',
        name: 'Homepage',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content, .text-content',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/features',
        name: 'Features',
        selectors: {
          headlines: 'h1, h2, h3',
          subheadings: 'h4, h5, h6',
          copyBody: 'p, .description, .content',
          features: '.feature, .features, [class*="feature"]'
        }
      },
      {
        path: '/pricing',
        name: 'Pricing',
        selectors: {
          headlines: 'h1, h2, h3',
          pricing: '.price, .pricing, [class*="price"], [data-price]',
          copyBody: 'p, .description'
        }
      }
    ],
    excludeSelectors: [
      '.blog', '.news', 'article', '.post', '[class*="blog"]', '[class*="article"]'
    ]
  }
};

module.exports = { COMPETITIVE_SITES };
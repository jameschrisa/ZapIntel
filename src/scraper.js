const puppeteer = require('puppeteer');
const cheerio = require('cheerio');
const fs = require('fs-extra');
const path = require('path');
const { COMPETITIVE_SITES } = require('./config/sites');

class CompetitiveScraper {
  constructor(options = {}) {
    this.userAgent = options.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
    this.dataDir = options.dataDir || './data';
    this.delay = options.delay || 2000;
    this.timeout = options.timeout || 30000;
  }

  async init() {
    await fs.ensureDir(this.dataDir);
    this.browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async scrapePage(url, selectors, excludeSelectors = []) {
    const page = await this.browser.newPage();

    try {
      await page.setUserAgent(this.userAgent);
      await page.goto(url, {
        waitUntil: 'networkidle0',
        timeout: this.timeout
      });

      await page.waitForTimeout(this.delay);

      const content = await page.content();
      const $ = cheerio.load(content);

      // Remove excluded content (blog articles, etc.)
      excludeSelectors.forEach(selector => {
        $(selector).remove();
      });

      const scrapedData = {};

      for (const [contentType, selector] of Object.entries(selectors)) {
        scrapedData[contentType] = [];

        $(selector).each((index, element) => {
          const text = $(element).text().trim();
          if (text && text.length > 0) {
            scrapedData[contentType].push({
              text: text,
              html: $(element).html(),
              selector: element.tagName
            });
          }
        });
      }

      return {
        url,
        timestamp: new Date().toISOString(),
        content: scrapedData,
        pageTitle: $('title').text(),
        metaDescription: $('meta[name="description"]').attr('content') || ''
      };

    } catch (error) {
      console.error(`Error scraping ${url}:`, error.message);
      return {
        url,
        timestamp: new Date().toISOString(),
        error: error.message,
        content: null
      };
    } finally {
      await page.close();
    }
  }

  async scrapeCompetitor(siteKey) {
    const site = COMPETITIVE_SITES[siteKey];
    if (!site) {
      throw new Error(`Unknown site: ${siteKey}`);
    }

    console.log(`Scraping ${site.name}...`);
    const results = [];

    for (const pageConfig of site.pages) {
      const url = `${site.baseUrl}${pageConfig.path}`;
      console.log(`  - Scraping ${pageConfig.name}: ${url}`);

      const pageData = await this.scrapePage(
        url,
        pageConfig.selectors,
        site.excludeSelectors
      );

      pageData.siteName = site.name;
      pageData.siteKey = siteKey;
      pageData.pageName = pageConfig.name;

      results.push(pageData);

      // Add delay between pages
      await new Promise(resolve => setTimeout(resolve, this.delay));
    }

    return results;
  }

  async scrapeAllCompetitors() {
    const allResults = {};

    for (const siteKey of Object.keys(COMPETITIVE_SITES)) {
      try {
        allResults[siteKey] = await this.scrapeCompetitor(siteKey);
      } catch (error) {
        console.error(`Failed to scrape ${siteKey}:`, error.message);
        allResults[siteKey] = { error: error.message };
      }
    }

    return allResults;
  }

  async saveResults(results, filename = null) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = filename || `scrape-results-${timestamp}.json`;
    const filePath = path.join(this.dataDir, fileName);

    await fs.writeJson(filePath, results, { spaces: 2 });
    console.log(`Results saved to: ${filePath}`);

    return filePath;
  }

  async loadPreviousResults(filename) {
    const filePath = path.join(this.dataDir, filename);

    try {
      return await fs.readJson(filePath);
    } catch (error) {
      console.error(`Could not load previous results from ${filePath}:`, error.message);
      return null;
    }
  }

  extractContentText(results) {
    const extracted = {};

    for (const [siteKey, siteData] of Object.entries(results)) {
      if (siteData.error) continue;

      extracted[siteKey] = {};

      for (const pageData of siteData) {
        if (!pageData.content) continue;

        const pageKey = `${pageData.pageName}`;
        extracted[siteKey][pageKey] = {};

        for (const [contentType, contentArray] of Object.entries(pageData.content)) {
          extracted[siteKey][pageKey][contentType] = contentArray.map(item => item.text);
        }
      }
    }

    return extracted;
  }
}

module.exports = CompetitiveScraper;
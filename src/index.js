#!/usr/bin/env node

require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cron = require('node-cron');

const CompetitiveScraper = require('./scraper');
const DiffDetector = require('./diff-detector');
const DataManager = require('./data-manager');
const ZapierWebhook = require('./zapier-webhook');

class CompetitiveIntelligenceApp {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3000;
    this.dataDir = process.env.DATA_DIR || './data';
    this.backupDir = process.env.BACKUP_DIR || './backups';

    this.scraper = new CompetitiveScraper({
      dataDir: this.dataDir,
      userAgent: process.env.USER_AGENT
    });

    this.diffDetector = new DiffDetector(this.dataDir);
    this.dataManager = new DataManager(this.dataDir, this.backupDir);
    this.zapierWebhook = new ZapierWebhook(process.env.ZAPIER_WEBHOOK_URL);

    this.setupExpress();
    this.setupCronJobs();
  }

  setupExpress() {
    this.app.use(helmet());
    this.app.use(cors());
    this.app.use(express.json());

    // API Routes
    this.app.get('/health', (req, res) => {
      res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    });

    this.app.get('/api/status', async (req, res) => {
      try {
        const summary = await this.dataManager.getDataSummary();
        res.json(summary);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.post('/api/scrape', async (req, res) => {
      try {
        console.log('Manual scrape triggered via API');
        const result = await this.runScrapeAndDiff();
        res.json(result);
      } catch (error) {
        console.error('Manual scrape failed:', error.message);
        res.status(500).json({ error: error.message });
      }
    });

    this.app.post('/api/test-webhook', async (req, res) => {
      try {
        const result = await this.zapierWebhook.testWebhook();
        res.json(result);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.get('/api/latest-results', async (req, res) => {
      try {
        const latest = await this.dataManager.loadLatestResults();
        if (!latest) {
          return res.status(404).json({ error: 'No results found' });
        }
        res.json(latest);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.get('/api/changes/:filename?', async (req, res) => {
      try {
        const { filename } = req.params;

        if (filename) {
          const changes = await this.dataManager.loadResults(filename);
          if (!changes) {
            return res.status(404).json({ error: 'Changes file not found' });
          }
          res.json(changes);
        } else {
          const changeFiles = await this.dataManager.getChangeFiles();
          res.json({ files: changeFiles });
        }
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.post('/api/export/zapier', async (req, res) => {
      try {
        const latest = await this.dataManager.loadLatestResults();
        if (!latest) {
          return res.status(404).json({ error: 'No results to export' });
        }

        const zapierFormat = this.zapierWebhook.formatForZapier(latest.data);
        const exported = await this.dataManager.exportForZapier(zapierFormat);

        res.json(exported);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });
  }

  setupCronJobs() {
    const scrapeInterval = process.env.SCRAPE_INTERVAL_HOURS || 24;
    const cronExpression = `0 */${scrapeInterval} * * *`; // Every N hours

    console.log(`Setting up cron job to run every ${scrapeInterval} hours`);

    cron.schedule(cronExpression, async () => {
      console.log('Running scheduled scrape...');
      try {
        await this.runScrapeAndDiff();
      } catch (error) {
        console.error('Scheduled scrape failed:', error.message);
      }
    });

    // Weekly cleanup job
    cron.schedule('0 2 * * 0', async () => {
      console.log('Running weekly cleanup...');
      try {
        await this.dataManager.backupData();
        const deletedCount = await this.dataManager.cleanupOldFiles(20);
        console.log(`Cleanup completed. Deleted ${deletedCount} old files.`);
      } catch (error) {
        console.error('Cleanup failed:', error.message);
      }
    });
  }

  async runScrapeAndDiff() {
    console.log('Starting competitive intelligence scrape...');

    // Load previous results for comparison
    const previousResults = await this.dataManager.loadLatestResults();

    // Run the scrape
    const currentResults = await this.scraper.scrapeAllCompetitors();

    // Save current results
    const savedResults = await this.dataManager.saveResults(currentResults);

    // Detect changes
    const changes = await this.diffDetector.detectChanges(
      currentResults,
      previousResults?.fileName
    );

    // Save changes
    const savedChanges = await this.dataManager.saveChanges(changes);

    // Send to Zapier if there are changes
    let webhookResult = null;
    if (!changes.isFirstRun && changes.totalChanges > 0) {
      const zapierData = this.zapierWebhook.formatForZapier(changes);
      webhookResult = await this.zapierWebhook.sendChanges(zapierData);
    }

    return {
      scrapeResults: savedResults,
      changes: savedChanges,
      webhookSent: webhookResult,
      summary: changes.summary,
      totalChanges: changes.totalChanges || 0
    };
  }

  async start() {
    try {
      // Initialize components
      await this.scraper.init();
      await this.dataManager.init();

      // Start the server
      this.app.listen(this.port, () => {
        console.log(`Competitive Intelligence Scraper running on port ${this.port}`);
        console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`Data directory: ${this.dataDir}`);
        console.log(`Zapier webhook configured: ${!!process.env.ZAPIER_WEBHOOK_URL}`);
      });

      // Run initial scrape if no previous data exists
      const existingResults = await this.dataManager.getResultFiles();
      if (existingResults.length === 0) {
        console.log('No previous data found. Running initial scrape...');
        setTimeout(() => this.runScrapeAndDiff(), 5000);
      }

    } catch (error) {
      console.error('Failed to start application:', error.message);
      process.exit(1);
    }
  }

  async stop() {
    console.log('Shutting down...');
    await this.scraper.close();
    process.exit(0);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('Received SIGINT. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Received SIGTERM. Shutting down gracefully...');
  process.exit(0);
});

// Start the application
if (require.main === module) {
  const app = new CompetitiveIntelligenceApp();
  app.start();
}

module.exports = CompetitiveIntelligenceApp;
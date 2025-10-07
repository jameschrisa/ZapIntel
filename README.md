# Competitive Intelligence Scraper

An automated system that monitors competitor websites for content and pricing changes, with seamless Zapier integration for workflow automation.

## 🎯 Overview

This application continuously monitors:
- **taxplaniq.com** - Tax planning software
- **rightcapital.com** - Financial planning platform
- **fpalpha.com** - Investment research tools
- **taxstatus.com** - Tax status tracking

**Key Features:**
- ✅ Smart content filtering (excludes blog articles)
- ✅ Headlines, subheadings, pricing, and feature tracking
- ✅ Intelligent diff detection with similarity matching
- ✅ Real-time Zapier webhook integration
- ✅ RESTful API for external integrations
- ✅ Automated scheduling and data management
- ✅ Ready-to-import Zapier configurations

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- Zapier account
- 2GB RAM minimum

### Installation

1. **Clone and install:**
```bash
git clone <repository-url>
cd competitive-intelligence-scraper
npm install
```

2. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your settings
```

3. **Start the application:**
```bash
npm start
```

4. **Verify it's running:**
```bash
curl http://localhost:3000/health
```

## ⚙️ Configuration

### Environment Variables (.env)

```env
# Server Configuration
PORT=3000
NODE_ENV=production

# Zapier Integration
ZAPIER_WEBHOOK_URL=https://hooks.zapier.com/hooks/catch/YOUR_WEBHOOK_ID/

# Scraping Configuration
SCRAPE_INTERVAL_HOURS=24
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36

# Storage
DATA_DIR=./data
BACKUP_DIR=./backups

# Security (optional)
API_KEY=your-secure-api-key-here
```

### Monitored Content Types

The scraper focuses on business-critical content:

- **Headlines** (`h1, h2, h3`) - Major announcements and positioning
- **Subheadings** (`h4, h5, h6`) - Feature highlights and sections
- **Copy Body** (`p, .description, .content`) - Main marketing copy
- **Pricing** (`.price, .pricing, [data-price]`) - All pricing information
- **Features** (`.feature, .features`) - Product capabilities

**Excluded Content:**
- Blog articles and news posts
- Navigation and footer content
- User-generated content
- Date/timestamp elements

## 🔧 Zapier Setup

### Step 1: Create Webhook in Zapier

1. Go to [Zapier](https://zapier.com) → Create new Zap
2. Choose "Webhooks by Zapier" → "Catch Hook"
3. Copy the webhook URL
4. Add to your `.env` file as `ZAPIER_WEBHOOK_URL`

### Step 2: Test the Connection

```bash
# Start your scraper
npm start

# Test webhook
curl -X POST http://localhost:3000/api/test-webhook
```

Check your Zapier webhook history to confirm data receipt.

### Step 3: Import Ready-Made Zaps

Use the pre-built configurations in `zapier-configs/`:

- **example-zaps.json** - 5 complete Zap templates
- **webhook-setup.md** - Detailed setup instructions
- **zapier-app-definition.json** - Custom app definition

### Popular Zap Ideas

**Immediate Alerts:**
- Webhook → Slack channel notification
- Webhook → Email to stakeholders
- Webhook → SMS for pricing changes

**Data Collection:**
- Webhook → Google Sheets logging
- Webhook → Airtable database
- Webhook → Trello cards for analysis

**Advanced Workflows:**
- Webhook → Filter → Multiple actions
- Webhook → Delay → Follow-up actions
- Schedule → Fetch data → Weekly reports

## 📊 API Reference

### Core Endpoints

```bash
# Health check
GET /health

# Application status and metrics
GET /api/status

# Trigger manual scrape
POST /api/scrape

# Get latest results
GET /api/latest-results

# Get change history
GET /api/changes
GET /api/changes/{filename}

# Test webhook integration
POST /api/test-webhook

# Export data for Zapier
POST /api/export/zapier
```

### Webhook Payload Example

When changes are detected, this structure is sent to Zapier:

```json
{
  "summary": "3 changes detected across 2 sites",
  "timestamp": "2024-01-15T10:30:00Z",
  "totalChanges": 3,
  "hasChanges": true,
  "sites": [
    {
      "siteKey": "taxplaniq",
      "siteName": "TaxPlanIQ",
      "siteUrl": "https://taxplaniq.com",
      "status": "changed",
      "pages": [
        {
          "pageName": "Homepage",
          "status": "changed",
          "changes": [
            {
              "type": "addition",
              "contentType": "headlines",
              "content": "New AI-Powered Tax Planning Features",
              "summary": "New headlines: New AI-Powered..."
            },
            {
              "type": "modification",
              "contentType": "pricing",
              "previousContent": "$299/month",
              "newContent": "$349/month",
              "similarity": 0.8
            }
          ]
        }
      ]
    }
  ]
}
```

## 🔍 How It Works

### 1. Intelligent Web Scraping
- Uses Puppeteer for JavaScript-rendered content
- Applies CSS selectors specific to each site
- Filters out blog content and irrelevant sections
- Extracts clean text and preserves HTML structure

### 2. Smart Change Detection
- Compares current scrape with previous results
- Uses fuzzy text matching for modifications (60%+ similarity)
- Categorizes changes as additions, removals, or modifications
- Generates human-readable summaries

### 3. Zapier Integration
- Real-time webhook notifications for changes
- Structured data format optimized for Zapier processing
- Retry logic with exponential backoff
- Test endpoints for connection verification

### 4. Data Management
- JSON storage with timestamps
- Automatic cleanup of old files
- Backup system for data protection
- Export capabilities for external analysis

## 🛠️ Customization

### Adding New Competitors

Edit `src/config/sites.js`:

```javascript
newcompetitor: {
  name: 'New Competitor',
  baseUrl: 'https://newcompetitor.com',
  pages: [
    {
      path: '/',
      name: 'Homepage',
      selectors: {
        headlines: 'h1, h2, h3',
        pricing: '.price, .cost'
      }
    }
  ],
  excludeSelectors: ['.blog', '.news']
}
```

### Modifying Content Selectors

Update the `selectors` object for each page to target specific content areas on competitor sites.

### Custom Webhook Formatting

Modify `src/zapier-webhook.js` → `formatForZapier()` method to customize the data structure sent to Zapier.

## 📋 Deployment

### Local Development
```bash
npm run dev  # Uses nodemon for auto-restart
```

### Production Deployment

**Using PM2:**
```bash
npm install -g pm2
pm2 start src/index.js --name competitive-scraper
pm2 startup  # Auto-start on system boot
```

**Using Docker:**
```bash
docker build -t competitive-scraper .
docker run -d -p 3000:3000 --env-file .env competitive-scraper
```

**Environment Considerations:**
- Ensure outbound HTTPS access for scraping and webhooks
- Configure firewall rules for API access
- Set up monitoring for application health
- Consider using a process manager for production

## 🔧 Troubleshooting

### Common Issues

**No changes detected:**
- Verify this isn't the first run (needs baseline data)
- Check CSS selectors in site configurations
- Ensure target sites are accessible

**Webhook failures:**
- Confirm webhook URL is correct in `.env`
- Check network connectivity and firewall rules
- Verify Zapier webhook is active

**Scraping errors:**
- Sites may block automated access - adjust `USER_AGENT`
- Rate limiting - increase delays between requests
- JavaScript errors - check browser console output

**Performance:**
- Large sites - optimize CSS selectors
- Memory usage - adjust cleanup frequency
- CPU usage - increase delay between scrapes

### Debug Mode

Enable detailed logging:
```bash
NODE_ENV=development npm start
```

### Manual Testing

```bash
# Test individual site scraping
node -e "
const Scraper = require('./src/scraper');
const scraper = new Scraper();
scraper.init().then(() =>
  scraper.scrapeCompetitor('taxplaniq')
    .then(console.log)
    .finally(() => scraper.close())
);
"
```

## 📈 Monitoring & Analytics

### Application Metrics
- Scrape success/failure rates
- Change detection frequency
- Webhook delivery status
- Data storage usage

### Business Intelligence
- Competitor update patterns
- Content change trends
- Pricing change frequency
- Feature release timing

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Implement changes with tests
4. Submit a pull request

### Development Setup
```bash
npm run test     # Run test suite
npm run lint     # Check code style
npm run dev      # Development mode
```

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

- **Issues**: Create GitHub issues for bugs/features
- **Documentation**: Check `zapier-configs/` for detailed guides
- **API**: Full API documentation at `/api/docs` when running

---

**Ready to start monitoring your competition?** Follow the Quick Start guide and you'll be tracking competitive changes within minutes! 🚀
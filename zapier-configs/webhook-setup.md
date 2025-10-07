# Zapier Webhook Setup Guide

This guide will help you set up webhooks to connect your Competitive Intelligence Scraper with Zapier.

## Quick Setup

### 1. Create a Zapier Webhook (Catch Hook)

1. Go to [Zapier](https://zapier.com) and create a new Zap
2. Choose "Webhooks by Zapier" as your trigger app
3. Select "Catch Hook" as the trigger event
4. Copy the webhook URL provided by Zapier
5. Paste this URL into your `.env` file as `ZAPIER_WEBHOOK_URL`

### 2. Configure Your Environment

Update your `.env` file:
```env
ZAPIER_WEBHOOK_URL=https://hooks.zapier.com/hooks/catch/YOUR_WEBHOOK_ID/
PORT=3000
SCRAPE_INTERVAL_HOURS=24
```

### 3. Test the Connection

1. Start your scraper application: `npm start`
2. Test the webhook: `curl -X POST http://localhost:3000/api/test-webhook`
3. Check your Zapier webhook history to confirm data was received

## Webhook Payload Structure

When changes are detected, the following data structure is sent to Zapier:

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
      "hasChanges": true,
      "pages": [
        {
          "pageName": "Homepage",
          "status": "changed",
          "hasChanges": true,
          "changes": [
            {
              "type": "addition",
              "contentType": "headlines",
              "content": "New AI-Powered Features",
              "summary": "New headlines: New AI-Powered Features..."
            },
            {
              "type": "modification",
              "contentType": "pricing",
              "previousContent": "$299/month",
              "newContent": "$349/month",
              "similarity": 0.8,
              "summary": "Modified pricing: $349/month..."
            }
          ]
        }
      ]
    }
  ],
  "metadata": {
    "source": "competitive-intelligence-scraper",
    "version": "1.0.0"
  }
}
```

## Common Zapier Actions

### Send Email Notifications
- **Trigger**: Webhook (changes detected)
- **Action**: Email by Zapier → Send Outbound Email
- **Setup**: Use `summary` field for email subject, format site changes in email body

### Create Slack Messages
- **Trigger**: Webhook (changes detected)
- **Action**: Slack → Send Channel Message
- **Setup**:
  - Channel: #competitive-intel
  - Message: "🚨 Changes detected: {{summary}}"
  - Include site details in thread

### Add to Google Sheets
- **Trigger**: Webhook (changes detected)
- **Action**: Google Sheets → Create Spreadsheet Row
- **Setup**: Create columns for timestamp, site, page, change type, content

### Create Trello Cards
- **Trigger**: Webhook (changes detected)
- **Action**: Trello → Create Card
- **Setup**:
  - Board: Competitive Intelligence
  - List: New Changes
  - Card name: "{{siteName}} - {{pageName}} Changes"

## Advanced Webhook Patterns

### Filter for Pricing Changes Only
Use Zapier's Filter step to only process webhooks where:
- `sites.pages.changes.contentType` contains "pricing"

### Multiple Webhook Endpoints
You can configure multiple webhook URLs for different types of alerts:

```env
ZAPIER_WEBHOOK_URL=https://hooks.zapier.com/hooks/catch/general/
ZAPIER_PRICING_WEBHOOK_URL=https://hooks.zapier.com/hooks/catch/pricing/
ZAPIER_FEATURES_WEBHOOK_URL=https://hooks.zapier.com/hooks/catch/features/
```

### Delayed Actions
Set up Zapier delays to:
- Wait 5 minutes before sending notifications (in case of multiple rapid changes)
- Schedule follow-up actions for the next business day

## Testing Your Setup

1. **Manual Test**: POST to `/api/test-webhook`
2. **Trigger Scrape**: POST to `/api/scrape` to force a comparison
3. **Check Logs**: Monitor your application logs for webhook send confirmations
4. **Zapier History**: Check your Zap history in Zapier dashboard

## Troubleshooting

### Webhook Not Received
- Verify webhook URL is correct in your `.env` file
- Check that your scraper application is running and accessible
- Confirm firewall/network settings allow outbound HTTPS

### No Changes Detected
- Ensure this isn't the first run (no baseline for comparison)
- Check site configurations in `src/config/sites.js`
- Verify sites are accessible and selectors are correct

### Rate Limiting
- Zapier has rate limits - space out your scrapes appropriately
- Consider using the delay feature in your scraper configuration

## Security Considerations

- Keep your webhook URLs private - they act as authentication
- Consider implementing webhook signatures for additional security
- Use HTTPS for your scraper application in production
- Rotate webhook URLs periodically
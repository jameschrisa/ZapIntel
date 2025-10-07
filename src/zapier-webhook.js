const axios = require('axios');

class ZapierWebhook {
  constructor(webhookUrl, options = {}) {
    this.webhookUrl = webhookUrl;
    this.timeout = options.timeout || 30000;
    this.retries = options.retries || 3;
    this.retryDelay = options.retryDelay || 1000;
  }

  async sendChanges(changesData, metadata = {}) {
    if (!this.webhookUrl) {
      console.log('No Zapier webhook URL configured - skipping webhook notification');
      return { success: false, reason: 'No webhook URL configured' };
    }

    const payload = {
      ...changesData,
      metadata: {
        source: 'competitive-intelligence-scraper',
        version: '1.0.0',
        ...metadata
      }
    };

    return this.sendWithRetry(payload);
  }

  async sendWithRetry(payload, attempt = 1) {
    try {
      console.log(`Sending webhook to Zapier (attempt ${attempt}/${this.retries + 1})...`);

      const response = await axios.post(this.webhookUrl, payload, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'competitive-intelligence-scraper/1.0.0'
        }
      });

      console.log('Webhook sent successfully:', response.status);
      return {
        success: true,
        status: response.status,
        data: response.data
      };

    } catch (error) {
      console.error(`Webhook attempt ${attempt} failed:`, error.message);

      if (attempt <= this.retries) {
        console.log(`Retrying in ${this.retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this.sendWithRetry(payload, attempt + 1);
      }

      return {
        success: false,
        error: error.message,
        status: error.response?.status
      };
    }
  }

  async testWebhook() {
    const testPayload = {
      test: true,
      message: 'Test webhook from competitive intelligence scraper',
      timestamp: new Date().toISOString()
    };

    console.log('Testing Zapier webhook...');
    return this.sendWithRetry(testPayload);
  }

  formatForZapier(changesData) {
    // Flatten the data structure for easier processing in Zapier
    const flattened = {
      summary: changesData.summary,
      timestamp: changesData.timestamp,
      totalChanges: changesData.totalChanges || 0,
      hasChanges: (changesData.totalChanges || 0) > 0,
      sites: []
    };

    if (!changesData.changes) {
      return flattened;
    }

    for (const [siteKey, siteChanges] of Object.entries(changesData.changes)) {
      const siteData = {
        siteKey,
        siteName: this.getSiteName(siteKey),
        siteUrl: this.getSiteUrl(siteKey),
        status: siteChanges.status || 'changed',
        hasChanges: true,
        pages: []
      };

      for (const [pageName, pageChanges] of Object.entries(siteChanges.pages || {})) {
        const pageData = {
          pageName,
          status: pageChanges.status,
          hasChanges: pageChanges.status === 'changed',
          changes: []
        };

        for (const [contentType, contentChanges] of Object.entries(pageChanges.changes || {})) {
          // Add individual changes for easier processing
          if (contentChanges.additions) {
            contentChanges.additions.forEach(addition => {
              pageData.changes.push({
                type: 'addition',
                contentType,
                content: addition,
                summary: `New ${contentType}: ${addition.substring(0, 100)}...`
              });
            });
          }

          if (contentChanges.removals) {
            contentChanges.removals.forEach(removal => {
              pageData.changes.push({
                type: 'removal',
                contentType,
                content: removal,
                summary: `Removed ${contentType}: ${removal.substring(0, 100)}...`
              });
            });
          }

          if (contentChanges.modifications) {
            contentChanges.modifications.forEach(modification => {
              pageData.changes.push({
                type: 'modification',
                contentType,
                previousContent: modification.previous,
                newContent: modification.current,
                similarity: modification.similarity,
                summary: `Modified ${contentType}: ${modification.current.substring(0, 100)}...`
              });
            });
          }
        }

        siteData.pages.push(pageData);
      }

      flattened.sites.push(siteData);
    }

    return flattened;
  }

  getSiteName(siteKey) {
    const siteNames = {
      taxplaniq: 'TaxPlanIQ',
      rightcapital: 'RightCapital',
      fpalpha: 'FP Alpha',
      taxstatus: 'TaxStatus'
    };
    return siteNames[siteKey] || siteKey;
  }

  getSiteUrl(siteKey) {
    const siteUrls = {
      taxplaniq: 'https://taxplaniq.com',
      rightcapital: 'https://rightcapital.com',
      fpalpha: 'https://fpalpha.com',
      taxstatus: 'https://taxstatus.com'
    };
    return siteUrls[siteKey] || '';
  }

  // Helper method to send immediate notifications for high-priority changes
  async sendPriorityAlert(siteKey, pageName, changeType, content) {
    const alertPayload = {
      alertType: 'priority',
      site: this.getSiteName(siteKey),
      siteUrl: this.getSiteUrl(siteKey),
      page: pageName,
      changeType,
      content: content.substring(0, 500),
      timestamp: new Date().toISOString(),
      metadata: {
        source: 'competitive-intelligence-scraper',
        priority: 'high'
      }
    };

    return this.sendWithRetry(alertPayload);
  }
}

module.exports = ZapierWebhook;
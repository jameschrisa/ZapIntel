const diff = require('diff');
const fs = require('fs-extra');
const path = require('path');
const _ = require('lodash');

class DiffDetector {
  constructor(dataDir = './data') {
    this.dataDir = dataDir;
  }

  async detectChanges(currentResults, previousResultsFile) {
    if (!previousResultsFile) {
      return {
        isFirstRun: true,
        changes: {},
        summary: 'First scrape - no previous data to compare'
      };
    }

    const previousResults = await this.loadPreviousResults(previousResultsFile);
    if (!previousResults) {
      return {
        isFirstRun: true,
        changes: {},
        summary: 'Could not load previous results'
      };
    }

    const changes = {};
    let totalChanges = 0;

    for (const [siteKey, siteData] of Object.entries(currentResults)) {
      if (siteData.error) continue;

      const previousSiteData = previousResults[siteKey];
      if (!previousSiteData || previousSiteData.error) {
        changes[siteKey] = { status: 'new_site', pages: {} };
        continue;
      }

      changes[siteKey] = { pages: {} };

      for (const pageData of siteData) {
        if (!pageData.content) continue;

        const previousPageData = this.findPreviousPageData(previousSiteData, pageData.pageName);
        if (!previousPageData || !previousPageData.content) {
          changes[siteKey].pages[pageData.pageName] = {
            status: 'new_page',
            changes: {}
          };
          continue;
        }

        const pageChanges = this.comparePageContent(
          pageData.content,
          previousPageData.content,
          pageData.pageName
        );

        if (Object.keys(pageChanges).length > 0) {
          changes[siteKey].pages[pageData.pageName] = {
            status: 'changed',
            changes: pageChanges
          };
          totalChanges += Object.keys(pageChanges).length;
        }
      }

      // Clean up empty page objects
      if (Object.keys(changes[siteKey].pages).length === 0) {
        delete changes[siteKey];
      }
    }

    return {
      isFirstRun: false,
      changes,
      totalChanges,
      summary: this.generateChangeSummary(changes, totalChanges),
      timestamp: new Date().toISOString()
    };
  }

  findPreviousPageData(siteData, pageName) {
    return siteData.find(page => page.pageName === pageName);
  }

  comparePageContent(currentContent, previousContent, pageName) {
    const changes = {};

    for (const [contentType, currentItems] of Object.entries(currentContent)) {
      const previousItems = previousContent[contentType] || [];

      const currentTexts = currentItems.map(item => item.text);
      const previousTexts = previousItems.map(item => item.text);

      // Check for additions
      const additions = currentTexts.filter(text => !previousTexts.includes(text));

      // Check for removals
      const removals = previousTexts.filter(text => !currentTexts.includes(text));

      // Check for modifications using fuzzy matching
      const modifications = this.detectModifications(currentTexts, previousTexts);

      if (additions.length > 0 || removals.length > 0 || modifications.length > 0) {
        changes[contentType] = {
          additions,
          removals,
          modifications,
          summary: this.generateContentChangeSummary(additions, removals, modifications)
        };
      }
    }

    return changes;
  }

  detectModifications(currentTexts, previousTexts) {
    const modifications = [];

    for (const currentText of currentTexts) {
      for (const previousText of previousTexts) {
        // Skip if texts are identical
        if (currentText === previousText) continue;

        // Calculate similarity ratio
        const similarity = this.calculateSimilarity(currentText, previousText);

        // If texts are 60% similar but not identical, consider it a modification
        if (similarity > 0.6 && similarity < 1.0) {
          const textDiff = diff.diffWords(previousText, currentText);
          modifications.push({
            previous: previousText,
            current: currentText,
            similarity: similarity,
            diff: textDiff,
            diffSummary: this.generateDiffSummary(textDiff)
          });
        }
      }
    }

    return modifications;
  }

  calculateSimilarity(text1, text2) {
    const words1 = text1.toLowerCase().split(/\s+/);
    const words2 = text2.toLowerCase().split(/\s+/);

    const intersection = words1.filter(word => words2.includes(word));
    const union = [...new Set([...words1, ...words2])];

    return intersection.length / union.length;
  }

  generateDiffSummary(textDiff) {
    const changes = {
      added: [],
      removed: []
    };

    textDiff.forEach(part => {
      if (part.added) {
        changes.added.push(part.value.trim());
      } else if (part.removed) {
        changes.removed.push(part.value.trim());
      }
    });

    return changes;
  }

  generateContentChangeSummary(additions, removals, modifications) {
    const parts = [];

    if (additions.length > 0) {
      parts.push(`${additions.length} new item(s)`);
    }

    if (removals.length > 0) {
      parts.push(`${removals.length} removed item(s)`);
    }

    if (modifications.length > 0) {
      parts.push(`${modifications.length} modified item(s)`);
    }

    return parts.join(', ');
  }

  generateChangeSummary(changes, totalChanges) {
    if (totalChanges === 0) {
      return 'No changes detected across all monitored sites';
    }

    const sitesWithChanges = Object.keys(changes).length;
    return `${totalChanges} change(s) detected across ${sitesWithChanges} site(s)`;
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

  formatChangesForZapier(changes, summary) {
    const zapierData = {
      summary,
      timestamp: new Date().toISOString(),
      totalSites: Object.keys(changes).length,
      sites: []
    };

    for (const [siteKey, siteChanges] of Object.entries(changes)) {
      const siteData = {
        siteKey,
        siteName: siteKey,
        status: siteChanges.status || 'changed',
        pages: []
      };

      for (const [pageName, pageChanges] of Object.entries(siteChanges.pages || {})) {
        const pageData = {
          pageName,
          status: pageChanges.status,
          contentTypes: []
        };

        for (const [contentType, contentChanges] of Object.entries(pageChanges.changes || {})) {
          pageData.contentTypes.push({
            type: contentType,
            summary: contentChanges.summary,
            additions: contentChanges.additions || [],
            removals: contentChanges.removals || [],
            modifications: contentChanges.modifications || []
          });
        }

        siteData.pages.push(pageData);
      }

      zapierData.sites.push(siteData);
    }

    return zapierData;
  }
}

module.exports = DiffDetector;
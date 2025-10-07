const fs = require('fs-extra');
const path = require('path');

class DataManager {
  constructor(dataDir = './data', backupDir = './backups') {
    this.dataDir = dataDir;
    this.backupDir = backupDir;
  }

  async init() {
    await fs.ensureDir(this.dataDir);
    await fs.ensureDir(this.backupDir);
  }

  async saveResults(data, filename = null) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = filename || `scrape-results-${timestamp}.json`;
    const filePath = path.join(this.dataDir, fileName);

    await fs.writeJson(filePath, data, { spaces: 2 });
    console.log(`Results saved to: ${filePath}`);

    return {
      filePath,
      fileName,
      timestamp
    };
  }

  async saveChanges(changes, filename = null) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = filename || `changes-${timestamp}.json`;
    const filePath = path.join(this.dataDir, fileName);

    await fs.writeJson(filePath, changes, { spaces: 2 });
    console.log(`Changes saved to: ${filePath}`);

    return {
      filePath,
      fileName,
      timestamp
    };
  }

  async loadLatestResults() {
    const files = await this.getResultFiles();
    if (files.length === 0) {
      return null;
    }

    const latestFile = files[0]; // Files are sorted by modification time (newest first)
    const filePath = path.join(this.dataDir, latestFile);

    try {
      const data = await fs.readJson(filePath);
      return {
        data,
        fileName: latestFile,
        filePath
      };
    } catch (error) {
      console.error(`Error loading latest results:`, error.message);
      return null;
    }
  }

  async loadResults(fileName) {
    const filePath = path.join(this.dataDir, fileName);

    try {
      const data = await fs.readJson(filePath);
      return {
        data,
        fileName,
        filePath
      };
    } catch (error) {
      console.error(`Error loading results from ${fileName}:`, error.message);
      return null;
    }
  }

  async getResultFiles() {
    try {
      const files = await fs.readdir(this.dataDir);
      const resultFiles = files.filter(file =>
        file.startsWith('scrape-results-') && file.endsWith('.json')
      );

      // Sort by modification time (newest first)
      const filesWithStats = await Promise.all(
        resultFiles.map(async file => {
          const stat = await fs.stat(path.join(this.dataDir, file));
          return {
            name: file,
            mtime: stat.mtime
          };
        })
      );

      return filesWithStats
        .sort((a, b) => b.mtime - a.mtime)
        .map(file => file.name);
    } catch (error) {
      console.error('Error reading data directory:', error.message);
      return [];
    }
  }

  async getChangeFiles() {
    try {
      const files = await fs.readdir(this.dataDir);
      const changeFiles = files.filter(file =>
        file.startsWith('changes-') && file.endsWith('.json')
      );

      // Sort by modification time (newest first)
      const filesWithStats = await Promise.all(
        changeFiles.map(async file => {
          const stat = await fs.stat(path.join(this.dataDir, file));
          return {
            name: file,
            mtime: stat.mtime
          };
        })
      );

      return filesWithStats
        .sort((a, b) => b.mtime - a.mtime)
        .map(file => file.name);
    } catch (error) {
      console.error('Error reading data directory:', error.message);
      return [];
    }
  }

  async backupData() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(this.backupDir, `backup-${timestamp}`);

    try {
      await fs.copy(this.dataDir, backupPath);
      console.log(`Data backed up to: ${backupPath}`);
      return backupPath;
    } catch (error) {
      console.error('Error creating backup:', error.message);
      throw error;
    }
  }

  async cleanupOldFiles(maxFiles = 10) {
    const resultFiles = await this.getResultFiles();
    const changeFiles = await this.getChangeFiles();

    // Keep only the latest maxFiles
    const filesToDelete = [
      ...resultFiles.slice(maxFiles),
      ...changeFiles.slice(maxFiles)
    ];

    for (const file of filesToDelete) {
      try {
        await fs.remove(path.join(this.dataDir, file));
        console.log(`Deleted old file: ${file}`);
      } catch (error) {
        console.error(`Error deleting ${file}:`, error.message);
      }
    }

    return filesToDelete.length;
  }

  async getDataSummary() {
    const resultFiles = await this.getResultFiles();
    const changeFiles = await this.getChangeFiles();

    const summary = {
      totalResultFiles: resultFiles.length,
      totalChangeFiles: changeFiles.length,
      latestScrape: resultFiles[0] || null,
      latestChanges: changeFiles[0] || null,
      dataDir: this.dataDir,
      backupDir: this.backupDir
    };

    if (summary.latestScrape) {
      try {
        const stat = await fs.stat(path.join(this.dataDir, summary.latestScrape));
        summary.latestScrapeTime = stat.mtime;
      } catch (error) {
        // Ignore stat errors
      }
    }

    return summary;
  }

  async exportForZapier(data, format = 'json') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `zapier-export-${timestamp}.${format}`;
    const filePath = path.join(this.dataDir, fileName);

    if (format === 'json') {
      await fs.writeJson(filePath, data, { spaces: 2 });
    } else if (format === 'csv') {
      // Simple CSV export for basic data
      const csv = this.convertToCSV(data);
      await fs.writeFile(filePath, csv);
    }

    console.log(`Zapier export saved to: ${filePath}`);
    return {
      filePath,
      fileName,
      format
    };
  }

  convertToCSV(data) {
    if (!data.sites || data.sites.length === 0) {
      return 'No data to export';
    }

    const headers = ['Timestamp', 'Site', 'Page', 'Content Type', 'Change Type', 'Content'];
    const rows = [headers.join(',')];

    data.sites.forEach(site => {
      site.pages.forEach(page => {
        page.contentTypes.forEach(contentType => {
          if (contentType.additions) {
            contentType.additions.forEach(addition => {
              rows.push([
                data.timestamp,
                site.siteName,
                page.pageName,
                contentType.type,
                'addition',
                `"${addition.replace(/"/g, '""')}"`
              ].join(','));
            });
          }

          if (contentType.removals) {
            contentType.removals.forEach(removal => {
              rows.push([
                data.timestamp,
                site.siteName,
                page.pageName,
                contentType.type,
                'removal',
                `"${removal.replace(/"/g, '""')}"`
              ].join(','));
            });
          }
        });
      });
    });

    return rows.join('\n');
  }
}

module.exports = DataManager;
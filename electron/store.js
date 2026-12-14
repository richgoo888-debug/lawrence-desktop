const fs = require('fs');
const path = require('path');

class LocalStore {
  constructor(userDataDir, filename = 'lawrence-state.json') {
    this.dir = userDataDir;
    this.filePath = path.join(userDataDir, filename);
    this.tmpPath = path.join(userDataDir, `${filename}.tmp`);
  }

  ensureDir() {
    if (!fs.existsSync(this.dir)) {
      fs.mkdirSync(this.dir, { recursive: true });
    }
  }

  load() {
    try {
      if (!fs.existsSync(this.filePath)) {
        return null;
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      if (!raw || !raw.trim()) return null;
      return JSON.parse(raw);
    } catch (err) {
      console.error('[LocalStore] Failed to load state:', err);
      return null;
    }
  }

  save(state) {
    try {
      this.ensureDir();
      const serialized = JSON.stringify(state, null, 2);
      fs.writeFileSync(this.tmpPath, serialized, 'utf-8');
      fs.renameSync(this.tmpPath, this.filePath);
      return { ok: true, path: this.filePath };
    } catch (err) {
      console.error('[LocalStore] Failed to save state:', err);
      return { ok: false, error: err.message };
    }
  }

  reset() {
    try {
      if (fs.existsSync(this.filePath)) {
        fs.unlinkSync(this.filePath);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }
}

module.exports = { LocalStore };

/**
 * Simplified Pages Manager for CDP Debugger
 * Tracks all browser pages/tabs
 */
class PagesManager {
  constructor() {
    this.pages = new Map();
  }

  add = (pageId, targetId, page) => {
    this.pages.set(`${pageId}`, {
      targetId,
      page,
      pageId: `${pageId}`,
      client: page._client()
    });
  }

  get = (pageId) => {
    return this.pages.get(`${pageId}`);
  }

  delete = (pageId) => {
    this.pages.delete(`${pageId}`);
  }

  getByTargetId = (targetId) => {
    for (let [k, v] of this.pages) {
      if (v.targetId === targetId) {
        return v;
      }
    }
  }

  getAll = () => {
    return Array.from(this.pages.values());
  }

  flush = () => {
    this.pages.clear();
  }
}

export default PagesManager;

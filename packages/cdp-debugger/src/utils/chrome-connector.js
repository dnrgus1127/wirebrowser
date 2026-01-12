import puppeteer from 'puppeteer-core';

/**
 * Chrome Connector - Connects to running Chrome instance via CDP
 */
class ChromeConnector {
  constructor() {
    this.browser = null;
    this.wsEndpoint = null;
  }

  /**
   * Detect running Chrome instance on common debugging ports
   */
  async detectChrome(ports = [9222, 9223, 9224]) {
    for (const port of ports) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/json/version`);
        if (response.ok) {
          const data = await response.json();
          return {
            port,
            wsEndpoint: data.webSocketDebuggerUrl,
            browser: data.Browser,
            protocol: data['Protocol-Version']
          };
        }
      } catch (e) {
        // Port not accessible, try next
        continue;
      }
    }
    return null;
  }

  /**
   * Connect to Chrome via WebSocket endpoint
   */
  async connect(wsEndpoint) {
    if (this.browser) {
      await this.disconnect();
    }

    try {
      this.browser = await puppeteer.connect({
        browserWSEndpoint: wsEndpoint,
        defaultViewport: null
      });

      this.wsEndpoint = wsEndpoint;

      // Handle disconnect
      this.browser.on('disconnected', () => {
        console.log('Browser disconnected');
        this.browser = null;
        this.wsEndpoint = null;
      });

      return this.browser;
    } catch (error) {
      throw new Error(`Failed to connect to Chrome: ${error.message}`);
    }
  }

  /**
   * Auto-detect and connect to Chrome
   */
  async autoConnect(ports) {
    const chromeInfo = await this.detectChrome(ports);
    if (!chromeInfo) {
      throw new Error(
        'No running Chrome instance detected. Please start Chrome with:\n' +
        'chrome --remote-debugging-port=9222'
      );
    }

    await this.connect(chromeInfo.wsEndpoint);
    return chromeInfo;
  }

  /**
   * Get all pages/tabs
   */
  async getPages() {
    if (!this.browser) {
      throw new Error('Not connected to browser');
    }

    const targets = this.browser.targets();
    const pages = [];

    for (const target of targets) {
      if (target.type() === 'page') {
        try {
          const page = await target.page();
          if (page && !page.url().startsWith('devtools://')) {
            const targetId = await this.getTargetId(target);
            pages.push({
              target,
              page,
              targetId,
              url: page.url(),
              title: await page.title()
            });
          }
        } catch (e) {
          // Skip pages that can't be accessed
        }
      }
    }

    return pages;
  }

  /**
   * Get target ID from target
   */
  async getTargetId(target) {
    try {
      const cdpSession = await target.createCDPSession();
      const { targetInfo } = await cdpSession.send('Target.getTargetInfo');
      await cdpSession.detach();
      return targetInfo.targetId;
    } catch (e) {
      return null;
    }
  }

  /**
   * Disconnect from browser
   */
  async disconnect() {
    if (this.browser) {
      try {
        await this.browser.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.browser = null;
      this.wsEndpoint = null;
    }
  }

  /**
   * Check if connected
   */
  isConnected() {
    return this.browser !== null && this.browser.isConnected();
  }
}

export default ChromeConnector;

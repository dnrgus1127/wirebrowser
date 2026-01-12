import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import ChromeConnector from './utils/chrome-connector.js';
import PagesManager from './utils/pages-manager.js';
import ObjectSearch from './utils/object-search.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let chromeConnector;
let pagesManager;
let currentSearchEngine;

/**
 * Create the main window
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'ui', 'index.html'));

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Initialize application
 */
app.whenReady().then(() => {
  chromeConnector = new ChromeConnector();
  pagesManager = new PagesManager();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

/**
 * Clean up on quit
 */
app.on('before-quit', async () => {
  if (chromeConnector) {
    await chromeConnector.disconnect();
  }
});

// ============================================================================
// IPC Handlers
// ============================================================================

/**
 * Detect Chrome
 */
ipcMain.handle('detect-chrome', async () => {
  try {
    const chromeInfo = await chromeConnector.detectChrome();
    return {
      success: true,
      data: chromeInfo
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * Connect to Chrome
 */
ipcMain.handle('connect-chrome', async (event, wsEndpoint) => {
  try {
    if (!wsEndpoint) {
      // Auto-detect and connect
      const chromeInfo = await chromeConnector.autoConnect();
      return {
        success: true,
        data: chromeInfo
      };
    } else {
      // Connect to specific endpoint
      await chromeConnector.connect(wsEndpoint);
      return {
        success: true,
        data: { wsEndpoint }
      };
    }
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * Disconnect from Chrome
 */
ipcMain.handle('disconnect-chrome', async () => {
  try {
    await chromeConnector.disconnect();
    pagesManager.flush();
    currentSearchEngine = null;
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * Get connection status
 */
ipcMain.handle('get-connection-status', async () => {
  return {
    success: true,
    data: {
      connected: chromeConnector.isConnected(),
      wsEndpoint: chromeConnector.wsEndpoint
    }
  };
});

/**
 * Get all pages/tabs
 */
ipcMain.handle('get-pages', async () => {
  try {
    if (!chromeConnector.isConnected()) {
      throw new Error('Not connected to Chrome');
    }

    const pages = await chromeConnector.getPages();

    // Update pages manager
    pagesManager.flush();
    pages.forEach((pageInfo, index) => {
      pagesManager.add(index, pageInfo.targetId, pageInfo.page);
    });

    // Return simplified page info
    const pageList = pages.map((p, index) => ({
      id: index,
      targetId: p.targetId,
      url: p.url,
      title: p.title
    }));

    return {
      success: true,
      data: pageList
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * Search objects in a page
 */
ipcMain.handle('search-objects', async (event, pageId, searchOptions) => {
  try {
    if (!chromeConnector.isConnected()) {
      throw new Error('Not connected to Chrome');
    }

    const pageInfo = pagesManager.get(pageId);
    if (!pageInfo) {
      throw new Error(`Page ${pageId} not found`);
    }

    // Create search engine for this page
    currentSearchEngine = new ObjectSearch(pageInfo.page);

    // Perform search
    const results = await currentSearchEngine.search(searchOptions);

    return {
      success: true,
      data: results
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * Get object properties
 */
ipcMain.handle('get-object-properties', async (event, objectId) => {
  try {
    if (!currentSearchEngine) {
      throw new Error('No active search session');
    }

    const properties = await currentSearchEngine.getObjectProperties(objectId);

    return {
      success: true,
      data: properties
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * Renderer Process - UI Logic
 */

// State
let selectedPageId = null;
let currentResults = [];

// DOM Elements
const elements = {
  connectBtn: document.getElementById('connectBtn'),
  disconnectBtn: document.getElementById('disconnectBtn'),
  connectionStatus: document.getElementById('connectionStatus'),
  connectionInfo: document.getElementById('connectionInfo'),
  pagesSection: document.getElementById('pagesSection'),
  searchSection: document.getElementById('searchSection'),
  resultsSection: document.getElementById('resultsSection'),
  refreshPagesBtn: document.getElementById('refreshPagesBtn'),
  pagesList: document.getElementById('pagesList'),
  searchBtn: document.getElementById('searchBtn'),
  propertyName: document.getElementById('propertyName'),
  propertyValue: document.getElementById('propertyValue'),
  className: document.getElementById('className'),
  isRegex: document.getElementById('isRegex'),
  isCaseSensitive: document.getElementById('isCaseSensitive'),
  resultsInfo: document.getElementById('resultsInfo'),
  results: document.getElementById('results'),
  loadingOverlay: document.getElementById('loadingOverlay')
};

// Utility Functions
function showLoading() {
  elements.loadingOverlay.style.display = 'flex';
}

function hideLoading() {
  elements.loadingOverlay.style.display = 'none';
}

function showError(message) {
  alert(`Error: ${message}`);
}

function updateConnectionStatus(connected, info = null) {
  if (connected) {
    elements.connectionStatus.textContent = 'Connected';
    elements.connectionStatus.className = 'status connected';
    elements.connectBtn.disabled = true;
    elements.disconnectBtn.disabled = false;
    elements.pagesSection.style.display = 'block';

    if (info) {
      elements.connectionInfo.style.display = 'block';
      elements.connectionInfo.innerHTML = `
        <strong>Browser:</strong> ${info.browser || 'Unknown'}<br>
        <strong>WebSocket:</strong> ${info.wsEndpoint || 'N/A'}<br>
        <strong>Protocol Version:</strong> ${info.protocol || 'N/A'}
      `;
    }
  } else {
    elements.connectionStatus.textContent = 'Not connected';
    elements.connectionStatus.className = 'status disconnected';
    elements.connectBtn.disabled = false;
    elements.disconnectBtn.disabled = true;
    elements.pagesSection.style.display = 'none';
    elements.searchSection.style.display = 'none';
    elements.resultsSection.style.display = 'none';
    elements.connectionInfo.style.display = 'none';
    selectedPageId = null;
  }
}

// Event Handlers
elements.connectBtn.addEventListener('click', async () => {
  try {
    showLoading();
    const result = await window.cdpDebugger.connectChrome();

    if (result.success) {
      updateConnectionStatus(true, result.data);
      await loadPages();
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError(error.message);
  } finally {
    hideLoading();
  }
});

elements.disconnectBtn.addEventListener('click', async () => {
  try {
    showLoading();
    const result = await window.cdpDebugger.disconnectChrome();

    if (result.success) {
      updateConnectionStatus(false);
      elements.pagesList.innerHTML = '';
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError(error.message);
  } finally {
    hideLoading();
  }
});

elements.refreshPagesBtn.addEventListener('click', async () => {
  await loadPages();
});

elements.searchBtn.addEventListener('click', async () => {
  if (selectedPageId === null) {
    showError('Please select a tab first');
    return;
  }

  const searchOptions = {
    propertyName: elements.propertyName.value,
    propertyValue: elements.propertyValue.value,
    className: elements.className.value,
    isRegex: elements.isRegex.checked,
    isCaseSensitive: elements.isCaseSensitive.checked,
    maxResults: 100
  };

  // Check if at least one search criteria is provided
  if (!searchOptions.propertyName && !searchOptions.propertyValue && !searchOptions.className) {
    showError('Please provide at least one search criteria');
    return;
  }

  try {
    showLoading();
    const result = await window.cdpDebugger.searchObjects(selectedPageId, searchOptions);

    if (result.success) {
      displayResults(result.data);
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError(error.message);
  } finally {
    hideLoading();
  }
});

// Load Pages
async function loadPages() {
  try {
    showLoading();
    const result = await window.cdpDebugger.getPages();

    if (result.success) {
      displayPages(result.data);
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError(error.message);
  } finally {
    hideLoading();
  }
}

// Display Pages
function displayPages(pages) {
  if (pages.length === 0) {
    elements.pagesList.innerHTML = '<p>No tabs found. Please open some tabs in Chrome.</p>';
    return;
  }

  elements.pagesList.innerHTML = '';

  pages.forEach(page => {
    const pageItem = document.createElement('div');
    pageItem.className = 'page-item';
    pageItem.dataset.pageId = page.id;

    pageItem.innerHTML = `
      <div class="page-title">${escapeHtml(page.title || 'Untitled')}</div>
      <div class="page-url">${escapeHtml(page.url)}</div>
    `;

    pageItem.addEventListener('click', () => {
      // Remove selection from all items
      document.querySelectorAll('.page-item').forEach(item => {
        item.classList.remove('selected');
      });

      // Select this item
      pageItem.classList.add('selected');
      selectedPageId = page.id;

      // Show search section
      elements.searchSection.style.display = 'block';
    });

    elements.pagesList.appendChild(pageItem);
  });
}

// Display Results
function displayResults(data) {
  currentResults = data.results || [];

  elements.resultsSection.style.display = 'block';

  // Show info
  let infoText = `Found ${currentResults.length} objects`;
  if (data.totalObjects) {
    infoText += ` (searched ${data.totalObjects} total objects)`;
  }
  if (data.resultsLimitReached) {
    infoText += ` - Result limit reached, showing first ${currentResults.length} results`;
  }
  elements.resultsInfo.textContent = infoText;

  // Show results
  if (currentResults.length === 0) {
    elements.results.innerHTML = '<p>No objects found matching your criteria.</p>';
    return;
  }

  elements.results.innerHTML = '';

  currentResults.forEach((result, index) => {
    const resultItem = document.createElement('div');
    resultItem.className = 'result-item';

    resultItem.innerHTML = `
      <div class="result-header">
        <span class="result-class">${escapeHtml(result.className)}</span>
      </div>
      <div class="result-body">
        <pre>${escapeHtml(formatJson(result.obj))}</pre>
      </div>
    `;

    elements.results.appendChild(resultItem);
  });

  // Scroll to results
  elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Helper Functions
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(text).replace(/[&<>"']/g, m => map[m]);
}

function formatJson(jsonStr) {
  try {
    const obj = JSON.parse(jsonStr);
    return JSON.stringify(obj, null, 2);
  } catch {
    return jsonStr;
  }
}

// Initialize
async function init() {
  // Check connection status on load
  const status = await window.cdpDebugger.getConnectionStatus();
  if (status.success && status.data.connected) {
    updateConnectionStatus(true, status.data);
    await loadPages();
  } else {
    updateConnectionStatus(false);
  }
}

// Run initialization
init();

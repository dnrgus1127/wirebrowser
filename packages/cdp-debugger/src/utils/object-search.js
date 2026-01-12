import { iterate, safeStringify, textMatches } from './iterate.js';
import { ObjectSimilarity } from './object-similarity.js';

/**
 * Object Search Engine using CDP Runtime domain
 */
class ObjectSearch {
  constructor(page) {
    this.page = page;
    this.client = page._client();
  }

  /**
   * Search for objects in the page context
   * @param {Object} options - Search options
   * @param {string} options.propertyName - Property name to search for
   * @param {string} options.propertyValue - Property value to search for
   * @param {string} options.className - Class name to search for
   * @param {boolean} options.isRegex - Use regex matching
   * @param {boolean} options.isCaseSensitive - Case sensitive matching
   */
  async search(options = {}) {
    const {
      propertyName = '',
      propertyValue = '',
      className = '',
      isRegex = false,
      isCaseSensitive = false,
      maxResults = 100
    } = options;

    // Build the search function to execute in browser context
    const searchFunction = this.buildSearchFunction(
      propertyName,
      propertyValue,
      className,
      isRegex,
      isCaseSensitive,
      maxResults
    );

    try {
      // Execute search in page context
      const result = await this.page.evaluate(searchFunction);
      return result;
    } catch (error) {
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  /**
   * Build the search function to execute in browser
   */
  buildSearchFunction(propName, propValue, className, isRegex, isCaseSensitive, maxResults) {
    // Serialize helper functions to inject into page context
    const iterateFn = iterate.toString();
    const safeStringifyFn = safeStringify.toString();
    const textMatchesFn = textMatches.toString();

    return `
(async () => {
  const MAX_RESULTS = ${maxResults};

  // Inject helper functions
  const iterate = ${iterateFn};
  const safeStringify = ${safeStringifyFn};
  const textMatches = ${textMatchesFn};

  const propertySearch = ${JSON.stringify([propName, isRegex, isCaseSensitive])};
  const valueSearch = ${JSON.stringify([propValue, isRegex, isCaseSensitive])};
  const classSearch = ${JSON.stringify([className, isRegex, isCaseSensitive])};

  // Check if object is inspectable
  const isInspectable = (obj) => {
    if (obj == null) return false;
    const t = typeof obj;
    if (t !== "object" && t !== "function") return false;

    const tag = Object.prototype.toString.call(obj).slice(8, -1);
    if (!["Object", "Array", "Map", "Set"].includes(tag)) return false;

    try {
      for (const k of Object.getOwnPropertyNames(obj)) {
        const d = Object.getOwnPropertyDescriptor(obj, k);
        if (d && typeof d.get === "function") {
          const src = Function.prototype.toString.call(d.get).trim();
          if (src.endsWith("{ [native code] }")) return false;
        }
      }
    } catch {
      return false;
    }

    return true;
  };

  // Get all objects using queryObjects
  let allObjects = [];
  try {
    // Query all Object instances
    allObjects = await new Promise((resolve) => {
      queryObjects(Object.prototype, (result) => {
        resolve(Array.from(result.values ? result.values() : result));
      });
    });
  } catch (e) {
    // Fallback: try to get objects from window
    const collectFromWindow = (obj, depth = 0, seen = new WeakSet()) => {
      if (depth > 3 || !obj || seen.has(obj)) return [];
      seen.add(obj);

      const objects = [];
      try {
        for (const key in obj) {
          try {
            const val = obj[key];
            if (val && typeof val === 'object') {
              objects.push(val);
              objects.push(...collectFromWindow(val, depth + 1, seen));
            }
          } catch (e) {}
        }
      } catch (e) {}
      return objects;
    };

    allObjects = collectFromWindow(window);
  }

  // Search through objects
  const results = [];
  let totalObjects = 0;

  for (const obj of allObjects) {
    totalObjects++;

    if (!isInspectable(obj)) {
      continue;
    }

    let propMatches = !propertySearch || !propertySearch[0];
    let valMatches = !valueSearch || !valueSearch[0];
    let classMatches = !classSearch || !classSearch[0];

    // Get class name
    let objClassName = "Object";
    try {
      if (obj && obj.constructor && typeof obj.constructor.name === "string") {
        objClassName = obj.constructor.name || "Object";
      }
    } catch { }

    // Check class name match
    if (classSearch && classSearch[0] && textMatches(objClassName, ...classSearch)) {
      classMatches = true;
    }

    // Check properties and values
    const serialized = Array.isArray(obj) ? [] : {};
    for (const [k, v] of iterate(obj)) {
      if (propertySearch && propertySearch[0] && textMatches(String(k), ...propertySearch)) {
        propMatches = true;
      }
      if (typeof v !== "object" && valueSearch && valueSearch[0] && textMatches(String(v), ...valueSearch)) {
        valMatches = true;
      }
      serialized[k] = v;
    }

    // Add to results if all criteria match
    if (propMatches && valMatches && classMatches) {
      results.push({
        className: objClassName,
        obj: safeStringify(serialized, 3)
      });

      if (results.length >= MAX_RESULTS) {
        break;
      }
    }
  }

  return {
    results,
    totalObjects,
    resultsLimitReached: results.length >= MAX_RESULTS
  };
})()
`;
  }

  /**
   * Get object properties
   */
  async getObjectProperties(objectId) {
    try {
      const result = await this.client.send('Runtime.getProperties', {
        objectId,
        ownProperties: true
      });
      return result.result;
    } catch (error) {
      throw new Error(`Failed to get properties: ${error.message}`);
    }
  }
}

export default ObjectSearch;

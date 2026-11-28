const AbstractWindow = require('./abstract');
const {translate} = require('../l10n');
const {PLATFORM_NAME} = require('../brand');

/**
 * @param {string} url
 * @returns {boolean}
 */
const isInternalURL = (url) => {
  try {
    return new URL(url).protocol === 'tw-docs:';
  } catch (e) {
    return false;
  }
};

/**
 * @param {string} url eg. https://docs.turbowarp.org/cloud-variables#foo
 * @returns {string|null} eg. tw-docs://./cloud-variables#foo, or null if not a documentation URL
 */
const getInternalURL = (url) => {
  let parsed;
  try {
    parsed = new URL(url);
  } catch (e) {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.host !== 'docs.turbowarp.org') {
    return null;
  }

  // Pages are stored as /route.html, so /route/ would be a 404
  // URL parsing already resolved any .. and the protocol handler also checks for path traversal.
  let pathname = parsed.pathname;
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  return `tw-docs://.${pathname}${parsed.search}${parsed.hash}`;
};

class DocsWindow extends AbstractWindow {
  /**
   * @param {string} url tw-docs: URL
   */
  constructor (url) {
    super();

    const title = translate('documentation.title').replace('{APP_NAME}', PLATFORM_NAME);
    this.window.setTitle(title);

    this.window.on('page-title-updated', (event, newTitle) => {
      event.preventDefault();

      // Page titles will be like "Cloud Variables | TurboWarp Documentation"
      // Replace the last part with the translated string from desktop app resources
      const pageTitle = newTitle.split(' | ')[0];
      this.window.setTitle(`${pageTitle} - ${title}`);
    });

    this.loadURL(url);
  }

  getDimensions () {
    return {
      width: 1000,
      height: 750
    };
  }

  getBackgroundColor () {
    return '#131313';
  }

  handleWillNavigate (event, url) {
    if (!isInternalURL(url)) {
      super.handleWillNavigate(event, url);
    }
  }

  openLink (url) {
    if (isInternalURL(url)) {
      this.loadURL(url);
      return;
    }

    const internalURL = getInternalURL(url);
    if (internalURL) {
      this.loadURL(internalURL);
      return;
    }

    super.openLink(url);
  }

  reload () {
    if (isInternalURL(this.window.webContents.getURL())) {
      this.window.webContents.reload();
    }
  }

  handlePermissionCheck (permission, details) {
    return (
      super.handlePermissionCheck(permission, details) ||
      // Copy buttons on code blocks
      permission === 'clipboard-sanitized-write'
    );
  }

  async handlePermissionRequest (permission, details) {
    return permission === 'clipboard-sanitized-write';
  }

  /**
   * Open a documentation URL in the app, reusing the existing documentation window if there is one.
   * @param {string} url Any URL
   * @returns {boolean} true if the URL was a documentation URL and was opened in the app
   */
  static tryOpen (url) {
    const internalURL = getInternalURL(url);
    if (!internalURL) {
      return false;
    }

    const existingWindow = AbstractWindow.getWindowsByClass(DocsWindow)[0];
    if (existingWindow) {
      existingWindow.loadURL(internalURL);
      existingWindow.show();
    } else {
      const newWindow = new DocsWindow(internalURL);
      newWindow.show();
    }
    return true;
  }
}

module.exports = DocsWindow;


import { SearchEngine } from '../core/search-engine';
import { BookmarkProvider } from '../core/bookmark-provider';
import { TabProvider } from '../core/tab-provider';
import {
    MSG_SEARCH_REQUEST,
    MSG_SEARCH_RESPONSE,
    MSG_OPEN_RESULT,
    MSG_TOGGLE_OVERLAY,
    ExtensionMessage,
    SearchRequest,
    OpenResultRequest
} from '../common/messages';
import { browserAPI } from '../common/browser-polyfill';

const searchEngine = new SearchEngine();
const bookmarkProvider = new BookmarkProvider();
const tabProvider = new TabProvider();

async function updateSearchIndex() {
    const [bookmarks, tabs] = await Promise.all([
        bookmarkProvider.getAll(),
        tabProvider.getAll()
    ]);
    searchEngine.setItems([...tabs, ...bookmarks]);
}

export const handleMessage = async (
    message: ExtensionMessage,
    sender: any,
    sendResponse: (response?: any) => void
): Promise<boolean> => {

    if (message.type === MSG_SEARCH_REQUEST) {
        const req = message as SearchRequest;

        // For now, re-index on every search to be fresh. 
        // Optimization: Cache and invalidation listeners.
        await updateSearchIndex();

        const results = searchEngine.search(req.query);

        sendResponse({
            type: MSG_SEARCH_RESPONSE,
            results
        });
        return true; // Indicates async response
    }

    if (message.type === MSG_OPEN_RESULT) {
        const req = message as OpenResultRequest;
        const item = req.item;

        if (item.type === 'tab') {
            await browserAPI.tabs.update(Number(item.id), { active: true });
            // Also focus the window if needed
            const tab = await browserAPI.tabs.get(Number(item.id));
            if (tab.windowId) {
                await browserAPI.windows.update(tab.windowId, { focused: true });
            }
        } else {
            await browserAPI.tabs.create({ url: item.url });
        }

        sendResponse();
        return true;
    }

    return false;
};

// Only add listener if we are in a browser runtime environment
if (typeof browserAPI !== 'undefined' && browserAPI.runtime && browserAPI.runtime.onMessage) {
    browserAPI.runtime.onMessage.addListener((message: any, sender: any, sendResponse: any) => {
        console.log('BG: Message received', message);
        handleMessage(message, sender, sendResponse);
        return true;
    });
}

// Handle keyboard shortcut
if (typeof browserAPI !== 'undefined' && browserAPI.commands) {
    browserAPI.commands.onCommand.addListener((command: string) => {
        if (command === '_execute_action') {
            // Placeholder for future implementation
        }
    });

    // Also listen for clicking the extension icon
    if (browserAPI.action) {
        browserAPI.action.onClicked.addListener((tab: any) => {
            if (tab.id) {
                browserAPI.tabs.sendMessage(tab.id, { type: MSG_TOGGLE_OVERLAY });
            }
        });
    }

    // Also explicit command listener if we change manifest key
    browserAPI.commands.onCommand.addListener(async (command: string) => {
        console.log('BG: Command received', command);
        if (command === 'toggle-search' || command === '_execute_action') {
            const [tab] = await browserAPI.tabs.query({ active: true, currentWindow: true });
            console.log('BG: Active tab', tab);

            if (tab && tab.id) {
                // Check for restricted URLs
                if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:') || tab.url.startsWith('moz-extension://')) {
                    console.log('BG: Cannot interact with restricted URL', tab.url);
                    return;
                }

                try {
                    await browserAPI.tabs.sendMessage(tab.id, { type: MSG_TOGGLE_OVERLAY });
                } catch (err: any) {
                    console.log('BG: Message failed', err);
                    if (err.message && err.message.includes('Receiving end does not exist')) {
                        console.log('BG: Injecting content script...');
                        try {
                            await browserAPI.scripting.insertCSS({
                                target: { tabId: tab.id },
                                files: ['ui.css']
                            });
                            await browserAPI.scripting.executeScript({
                                target: { tabId: tab.id },
                                files: ['content.js']
                            });
                            // Retry sending message
                            setTimeout(() => {
                                if (tab.id) {
                                    browserAPI.tabs.sendMessage(tab.id, { type: MSG_TOGGLE_OVERLAY })
                                        .catch((e: any) => console.error('BG: Retry failed', e));
                                }
                            }, 100);
                        } catch (injectionErr) {
                            console.error('BG: Injection failed', injectionErr);
                        }
                    }
                }
            }
        }
    });
}

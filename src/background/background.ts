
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

    // Compute frecency per item via targeted history lookups
    const allItems = [...tabs, ...bookmarks];

    if (browserAPI?.history) {
        await Promise.all(allItems.map(async (item) => {
            try {
                const visits = await browserAPI.history.getVisits({ url: item.url });
                const visitCount = visits.length;
                if (visitCount > 0) {
                    const lastVisitTime = Math.max(...visits.map((v: any) => v.visitTime ?? 0));
                    const daysSinceLastVisit = (Date.now() - lastVisitTime) / (1000 * 60 * 60 * 24);
                    const recencyBonus = Math.max(0, 10 - daysSinceLastVisit);
                    item.frecency = visitCount + recencyBonus;
                } else {
                    item.frecency = 0;
                }
            } catch {
                item.frecency = 0;
            }
        }));
    }

    searchEngine.setItems(allItems);
}

export const handleMessage = async (
    message: ExtensionMessage,
    sender: any,
    sendResponse: (response?: any) => void
): Promise<boolean> => {

    if (message.type === MSG_SEARCH_REQUEST) {
        const req = message as SearchRequest;
        console.log(`Got search request for query ${req.query}`)
        // For now, re-index on every search to be fresh. 
        // Optimization: Cache and invalidation listeners.
        await updateSearchIndex();

        const results = searchEngine.search(req.query);
        console.log(`Results from search engine: ${results}`)

        // Send results back to the content script via tabs.sendMessage
        // so it arrives through the content script's onMessage listener.
        if (sender.tab?.id) {
            await browserAPI.tabs.sendMessage(sender.tab.id, {
                type: MSG_SEARCH_RESPONSE,
                results
            });
        }
        return true;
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
        console.log("returned from handle message")
        return true;
    });
}

browserAPI.action.onClicked.addListener((tab: any) => {
    console.log(`extension activated, for tab: ${tab.id}`)
    browserAPI.tabs.sendMessage(tab.id, { type: MSG_TOGGLE_OVERLAY })
})

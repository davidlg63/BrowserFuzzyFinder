
import {
    MSG_SEARCH_REQUEST,
    MSG_SEARCH_RESPONSE,
    MSG_OPEN_RESULT,
    MSG_TOGGLE_OVERLAY,
    ExtensionMessage,
    SearchResponse
} from '../common/messages';
import { SearchOverlay } from './search-overlay';
import { browserAPI } from '../common/browser-polyfill';

let overlay: SearchOverlay | null = null;

function getOverlay(): SearchOverlay {
    if (!overlay) {
        overlay = new SearchOverlay(
            (query) => {
                browserAPI.runtime.sendMessage({
                    type: MSG_SEARCH_REQUEST,
                    query
                });
            },
            (item) => {
                browserAPI.runtime.sendMessage({
                    type: MSG_OPEN_RESULT,
                    item
                });
            }
        );
    }
    return overlay;
}

browserAPI.runtime.onMessage.addListener((message: ExtensionMessage, _sender: any, _sendResponse: any) => {
    console.log('content_script: Message received', message);
    if (message.type === MSG_TOGGLE_OVERLAY) {
        toggleOverlay();
    } else if (message.type === MSG_SEARCH_RESPONSE) {
        const res = message as SearchResponse;
        console.log(`Response from search: ${res.results.map(result => `${result.item.title}`)}`)
        const ui = getOverlay();
        ui.setResults(res.results);
    }
});

function toggleOverlay() {
    const ui = getOverlay();
    if (ui.isVisible()) {
        ui.hide();
    } else {
        ui.show();
    }
}


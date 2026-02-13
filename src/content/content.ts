
import {
    MSG_SEARCH_REQUEST,
    MSG_SEARCH_RESPONSE,
    MSG_OPEN_RESULT,
    MSG_TOGGLE_OVERLAY,
    ExtensionMessage,
    SearchResponse
} from '../common/messages';
import { Item } from '../common/types';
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

browserAPI.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
    console.log('CS: Message received', message);
    if (message.type === MSG_TOGGLE_OVERLAY) {
        const ui = getOverlay();
        if (ui.isVisible()) {
            ui.hide();
        } else {
            ui.show();
        }
    } else if (message.type === MSG_SEARCH_RESPONSE) {
        const res = message as SearchResponse;
        const ui = getOverlay();
        ui.setResults(res.results);
    }
});

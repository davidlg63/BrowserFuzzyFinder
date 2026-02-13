
import { Item, SearchResult } from './types';

export const MSG_SEARCH_REQUEST = 'SEARCH_REQUEST';
export const MSG_SEARCH_RESPONSE = 'SEARCH_RESPONSE';
export const MSG_OPEN_RESULT = 'OPEN_RESULT';
export const MSG_TOGGLE_OVERLAY = 'TOGGLE_OVERLAY';

export interface SearchRequest {
    type: typeof MSG_SEARCH_REQUEST;
    query: string;
}

export interface SearchResponse {
    type: typeof MSG_SEARCH_RESPONSE;
    results: SearchResult[];
}

export interface OpenResultRequest {
    type: typeof MSG_OPEN_RESULT;
    item: Item;
}

export interface ToggleOverlayMessage {
    type: typeof MSG_TOGGLE_OVERLAY;
}

export type ExtensionMessage = SearchRequest | SearchResponse | OpenResultRequest | ToggleOverlayMessage;

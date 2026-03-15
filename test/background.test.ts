
import { MSG_SEARCH_REQUEST, MSG_OPEN_RESULT, SearchRequest, OpenResultRequest } from '../src/common/messages';
import { Item } from '../src/common/types';

// Mock chrome API
const mockOnMessageAddListener = jest.fn();
const mockRuntimeSendMessage = jest.fn();
const mockTabsSendMessage = jest.fn();
const mockTabsUpdate = jest.fn();
const mockTabsCreate = jest.fn();
const mockTabsGet = jest.fn();
const mockWindowsUpdate = jest.fn();
const mockGetTree = jest.fn();
const mockTabsQuery = jest.fn();

global.chrome = {
    runtime: {
        onMessage: {
            addListener: mockOnMessageAddListener,
        },
        sendMessage: mockRuntimeSendMessage,
    },
    tabs: {
        update: mockTabsUpdate,
        create: mockTabsCreate,
        query: mockTabsQuery,
        get: mockTabsGet,
        sendMessage: mockTabsSendMessage,
    },
    windows: {
        update: mockWindowsUpdate,
    },
    bookmarks: {
        getTree: mockGetTree,
    }
} as any;

// We need to import the background script to trigger listener registration.
// However, importing it directly might execute it immediately.
// Ideally, we'd structure background.ts to export a setup function or class.
// But mostly background scripts are side-effect heavy by design.
// For testing, we can just require it, or better, test the *handler* logic if we extract it.
// Given the simplicity, let's extract the handler into a class or function in `background.ts` and test that.
// BUT, to follow the plan which says "background.ts", let's assume we can load it.
// Actually, re-importing a module in Jest that has side effects can be tricky.
// Better approach: Test the *Logic* by extracting it to a `BackgroundController` class in `src/background/controller.ts`?
// Or just export the listener handling function from `background.ts`.

// Let's modify the plan slightly to export the message handler for testing.
// In `src/background/background.ts`:
// export const handleMessage = async (...) => { ... }
// chrome.runtime.onMessage.addListener(handleMessage);

import { handleMessage } from '../src/background/background'; // We'll implement this export

describe('Background Script', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetTree.mockResolvedValue([]); // Default empty bookmarks
        mockTabsQuery.mockResolvedValue([]); // Default empty tabs
    });

    test('should handle SEARCH_REQUEST', async () => {
        const request: SearchRequest = {
            type: MSG_SEARCH_REQUEST,
            query: 'test'
        };

        // We need to mock the providers or their underlying chrome APIs.
        // The providers are instantiated inside background.ts?
        // If so, we need to mock chrome APIs (which we did).

        mockGetTree.mockResolvedValue([{
            id: '1', title: 'Test Bookmark', url: 'http://test.com', type: 'bookmark'
        }]); // BookmarkProvider uses recursion, this structure handles it
        // Wait, BookmarkProvider expects a tree structure.
        mockGetTree.mockResolvedValue([{
            id: '0', title: 'root', children: [
                { id: '1', title: 'Test Bookmark', url: 'http://test.com' }
            ]
        }]);

        const sendResponse = jest.fn();
        const sender = { tab: { id: 42 } };

        await handleMessage(request, sender as any, sendResponse);

        expect(mockTabsSendMessage).toHaveBeenCalledWith(42, expect.objectContaining({
            type: 'SEARCH_RESPONSE',
            results: expect.any(Array)
        }));

        // Verify it found our bookmark
        const response = mockTabsSendMessage.mock.calls[0][1];
        expect(response.results.length).toBeGreaterThan(0);
        expect(response.results[0].item.title).toBe('Test Bookmark');
    });

    test('should handle OPEN_RESULT for tab', async () => {
        const item: Item = { id: '101', title: 'Open Tab', url: 'http://google.com', type: 'tab' };
        const request: OpenResultRequest = {
            type: MSG_OPEN_RESULT,
            item
        };

        mockTabsGet.mockResolvedValue({ windowId: 999 });

        await handleMessage(request, {} as any, jest.fn());

        expect(mockTabsUpdate).toHaveBeenCalledWith(101, { active: true });
        expect(mockWindowsUpdate).toHaveBeenCalledWith(999, { focused: true });
    });

    test('should handle OPEN_RESULT for bookmark', async () => {
        const item: Item = { id: 'bm1', title: 'Bookmark', url: 'http://example.com', type: 'bookmark' };
        const request: OpenResultRequest = {
            type: MSG_OPEN_RESULT,
            item
        };

        await handleMessage(request, {} as any, jest.fn());

        expect(mockTabsCreate).toHaveBeenCalledWith({ url: 'http://example.com' });
    });
});

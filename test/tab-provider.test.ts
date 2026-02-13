
import { TabProvider } from '../src/core/tab-provider';
import { Item } from '../src/common/types';

// Mock chrome API
const mockQuery = jest.fn();
global.chrome = {
    tabs: {
        query: mockQuery,
    },
} as any;

describe('TabProvider', () => {
    let provider: TabProvider;

    beforeEach(() => {
        provider = new TabProvider();
        mockQuery.mockReset();
    });

    test('should fetch and map tabs', async () => {
        const mockTabs = [
            { id: 101, title: 'Google', url: 'https://google.com' },
            { id: 102, title: 'GitHub', url: 'https://github.com' }
        ];

        mockQuery.mockResolvedValue(mockTabs);

        const items = await provider.getAll();

        expect(items.length).toBe(2);
        expect(items).toContainEqual({
            id: '101',
            title: 'Google',
            url: 'https://google.com',
            type: 'tab'
        });
        expect(items).toContainEqual({
            id: '102',
            title: 'GitHub',
            url: 'https://github.com',
            type: 'tab'
        });
    });

    test('should handle tabs without id or url', async () => {
        // chrome.tabs.Tab properties are optional in type definition but usually present
        const mockTabs = [
            { title: 'New Tab', url: '' }, // No ID
            { id: 202, title: 'Loading...' } // No URL
        ];
        mockQuery.mockResolvedValue(mockTabs);

        const items = await provider.getAll();

        // We might choose to skip them or include them. 
        // Plan didn't specify, but typically we need ID to switch to it. 
        // And URL to display/search (though title is primary).
        // Let's assume we skip if no ID.
        expect(items.length).toBe(1);
        expect(items[0].id).toBe('202');
    });
});

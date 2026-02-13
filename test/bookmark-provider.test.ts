
import { BookmarkProvider } from '../src/core/bookmark-provider';
import { Item } from '../src/common/types';

// Mock chrome API
const mockGetTree = jest.fn();
global.chrome = {
    bookmarks: {
        getTree: mockGetTree,
    },
} as any;

describe('BookmarkProvider', () => {
    let provider: BookmarkProvider;

    beforeEach(() => {
        provider = new BookmarkProvider();
        mockGetTree.mockReset();
    });

    test('should flatten bookmark tree', async () => {
        const mockTree = [
            {
                id: '0',
                title: 'Root',
                children: [
                    {
                        id: '1',
                        title: 'Bookmarks Bar',
                        children: [
                            { id: '10', title: 'Google', url: 'https://google.com' },
                            {
                                id: '11',
                                title: 'Folder',
                                children: [
                                    { id: '110', title: 'Nested', url: 'https://nested.com' }
                                ]
                            }
                        ]
                    }
                ]
            }
        ];

        mockGetTree.mockResolvedValue(mockTree);

        const items = await provider.getAll();

        expect(items.length).toBe(2);
        expect(items).toContainEqual({
            id: '10',
            title: 'Google',
            url: 'https://google.com',
            type: 'bookmark'
        });
        expect(items).toContainEqual({
            id: '110',
            title: 'Nested',
            url: 'https://nested.com',
            type: 'bookmark'
        });
    });

    test('should handle empty tree', async () => {
        mockGetTree.mockResolvedValue([]);
        const items = await provider.getAll();
        expect(items).toEqual([]);
    });

    test('should ignore folders (nodes without url)', async () => {
        const mockTree = [{
            id: '1', title: 'Folder', children: [] // No url
        }];
        mockGetTree.mockResolvedValue(mockTree);
        const items = await provider.getAll();
        expect(items).toEqual([]);
    });
});

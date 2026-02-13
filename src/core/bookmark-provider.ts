
import { Item } from '../common/types';
import { browserAPI } from '../common/browser-polyfill';

export class BookmarkProvider {
    async getAll(): Promise<Item[]> {
        if (!browserAPI?.bookmarks) {
            console.warn('bookmarks API not available');
            return [];
        }

        const tree = await browserAPI.bookmarks.getTree();
        const items: Item[] = [];

        this.traverseTree(tree, items);
        return items;
    }

    private traverseTree(nodes: any[], items: Item[]) {
        for (const node of nodes) {
            if (node.url) {
                items.push({
                    id: node.id,
                    title: node.title,
                    url: node.url,
                    type: 'bookmark'
                });
            }

            if (node.children) {
                this.traverseTree(node.children, items);
            }
        }
    }
}

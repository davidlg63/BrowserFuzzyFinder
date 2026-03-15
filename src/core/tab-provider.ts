
import { Item } from '../common/types';
import { browserAPI } from '../common/browser-polyfill';

export class TabProvider {
    async getAll(): Promise<Item[]> {
        if (!browserAPI?.tabs) {
            console.warn('tabs API not available');
            return [];
        }

        const tabs = await browserAPI.tabs.query({});

        // Using explicit map to handle potentially missing properties safely
        // Filtering out tabs without IDs as we can't reliably activate them without ID
        // Filtering out tabs without URL if desired, but for searching title is key. However, plan says {id, title, url}.

        const result = tabs
            .filter(tab => tab.id !== undefined)
            .map(tab => ({
                id: String(tab.id), // ID is number in chrome.tabs, but our Item interface uses string
                title: tab.title || '',
                url: tab.url || '',
                type: 'tab'
            }));
        console.debug('Found tabs:')
        console.debug(`${result.map(item => `${item.title}`)}`)
        return result
    }
}

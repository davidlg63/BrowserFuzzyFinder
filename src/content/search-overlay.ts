
import { Item, SearchResult } from '../common/types';
import { browserAPI } from '../common/browser-polyfill';

export class SearchOverlay {
    private host: HTMLDivElement;
    private shadow: ShadowRoot;
    private input!: HTMLInputElement;
    private resultsList!: HTMLUListElement;
    private backdrop!: HTMLDivElement;

    private searchCallback: (query: string) => void;
    private selectCallback: (item: Item) => void;

    private results: SearchResult[] = [];
    private selectedIndex: number = -1;
    private debounceTimer: number | undefined;

    constructor(
        searchCallback: (query: string) => void,
        selectCallback: (item: Item) => void
    ) {
        this.searchCallback = searchCallback;
        this.selectCallback = selectCallback;

        // Create host and shadow DOM
        const existingHost = document.getElementById('fuzzy-search-extension-host');
        if (existingHost) {
            existingHost.remove();
        }

        this.host = document.createElement('div');
        this.host.id = 'fuzzy-search-extension-host';
        this.shadow = this.host.attachShadow({ mode: 'open' });

        // Inject CSS via link
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = browserAPI.runtime.getURL('ui.css');

        // Create UI structure
        this.backdrop = document.createElement('div');
        this.backdrop.className = 'overlay-backdrop';

        const container = document.createElement('div');
        container.className = 'search-container';

        this.input = document.createElement('input');
        this.input.type = 'text';
        this.input.className = 'search-input';
        this.input.placeholder = 'Search tabs and bookmarks...';
        this.input.autocomplete = 'off';

        this.resultsList = document.createElement('ul');
        this.resultsList.className = 'results-list';

        container.appendChild(this.input);
        container.appendChild(this.resultsList);
        this.backdrop.appendChild(container);

        this.shadow.appendChild(link);
        this.shadow.appendChild(this.backdrop);

        document.body.appendChild(this.host);

        // Bind events
        this.input.addEventListener('input', this.handleInput.bind(this));
        this.input.addEventListener('keydown', this.handleKeydown.bind(this));
        this.backdrop.addEventListener('click', (e) => {
            if (e.target === this.backdrop) this.hide();
        });
    }

    show() {
        this.backdrop.classList.add('visible');
        this.input.focus();
        this.input.value = '';
        this.results = [];
        this.renderResults();
    }

    hide() {
        this.backdrop.classList.remove('visible');
        this.input.blur();
        // Host remains in DOM, just hidden via CSS opacity/pointer-events
    }

    isVisible(): boolean {
        return this.backdrop.classList.contains('visible');
    }

    setResults(results: SearchResult[]) {
        this.results = results;
        this.selectedIndex = results.length > 0 ? 0 : -1;
        this.renderResults();
    }

    private handleInput() {
        const query = this.input.value;
        console.log(`query = ${query}`)
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        this.debounceTimer = setTimeout(() => {
            this.searchCallback(query);
        }, 150) as unknown as number;

        this.searchCallback(query);
    }

    private handleKeydown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
            this.hide();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            this.selectedIndex = Math.min(this.selectedIndex + 1, this.results.length - 1);
            this.renderResults();
            this.scrollSelectedIntoView();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            this.selectedIndex = Math.max(this.selectedIndex - 1, 0);
            this.renderResults();
            this.scrollSelectedIntoView();
        } else if (e.key === 'Enter') {
            if (this.selectedIndex >= 0 && this.results[this.selectedIndex]) {
                this.selectCallback(this.results[this.selectedIndex].item);
                this.hide();
            }
        }
    }

    private renderResults() {
        this.resultsList.innerHTML = '';

        this.results.forEach((result, index) => {
            const li = document.createElement('li');
            li.className = `result-item ${index === this.selectedIndex ? 'selected' : ''}`;
            li.onclick = () => {
                this.selectCallback(result.item);
                this.hide();
            };

            const icon = document.createElement('span');
            icon.className = 'item-icon';
            icon.textContent = result.item.type === 'bookmark' ? '🏷️' : '📄';

            const details = document.createElement('div');
            details.className = 'item-details';

            const title = document.createElement('div');
            title.className = 'item-title';
            title.innerHTML = this.highlightText(result.item.title, result.matches);

            const url = document.createElement('div');
            url.className = 'item-url';
            url.textContent = result.item.url;

            details.appendChild(title);
            details.appendChild(url);

            li.appendChild(icon);
            li.appendChild(details);
            this.resultsList.appendChild(li);
        });
    }

    private highlightText(text: string, matches: number[]): string {
        if (!matches || matches.length === 0) return this.escapeHtml(text);

        let html = '';
        let lastIdx = 0;
        const uniqueMatches = Array.from(new Set(matches)).sort((a, b) => a - b);

        for (const idx of uniqueMatches) {
            if (idx >= text.length) continue;
            html += this.escapeHtml(text.substring(lastIdx, idx));
            html += `<span class="match-highlight">${this.escapeHtml(text[idx])}</span>`;
            lastIdx = idx + 1;
        }
        html += this.escapeHtml(text.substring(lastIdx));
        return html;
    }

    private escapeHtml(str: string): string {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    private scrollSelectedIntoView() {
        const selected = this.resultsList.children[this.selectedIndex] as HTMLElement;
        if (selected) {
            selected.scrollIntoView({ block: 'nearest' });
        }
    }
}

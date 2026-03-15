
export interface Item {
    id: string;
    title: string;
    url: string;
    type: 'bookmark' | 'tab';
    frecency?: number;
}

export interface SearchResult {
    item: Item;
    score: number;
    matches: number[]; // Indices of matching characters in the title
}

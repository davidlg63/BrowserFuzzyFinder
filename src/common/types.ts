
export interface Item {
    id: string;
    title: string;
    url: string;
    type: 'bookmark' | 'tab';
}

export interface SearchResult {
    item: Item;
    score: number;
    matches: number[]; // Indices of matching characters in the title
}

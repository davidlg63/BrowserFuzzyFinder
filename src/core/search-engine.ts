
import { Item, SearchResult } from '../common/types';

export class SearchEngine {
    private items: Item[] = [];

    constructor() { }

    setItems(items: Item[]) {
        this.items = items;
    }

    /**
     * Performs a fuzzy search on the items.
     * @param query The search query string.
     * @returns A list of SearchResult, sorted by score (descending).
     */
    search(query: string): SearchResult[] {
        if (!query) return [];

        const lowerQuery = query.toLowerCase();
        const results: SearchResult[] = [];

        for (const item of this.items) {
            const match = this.scoreItem(item, lowerQuery);
            if (match) {
                results.push(match);
            }
        }

        // Sort by score descending
        return results.sort((a, b) => b.score - a.score);
    }

    /**
     * Scores a single item against the query.
     * @param item The item to score.
     * @param lowerQuery The lowercased query string.
     * @returns A SearchResult if matched, or null if not.
     */
    private scoreItem(item: Item, lowerQuery: string): SearchResult | null {
        const title = item.title;
        const lowerTitle = title.toLowerCase();

        let queryIdx = 0;
        let titleIdx = 0;
        let score = 0;
        const matches: number[] = [];

        // Find characters in order
        // Simple greedy approach (can be improved with dynamic programming if needed, but acceptable for this use case)
        // Actually, simple greedy might fail for "bot" in "book out" -> matches 'bo' then fails 't' if 't' was earlier 
        // but here we just need *subsequence* matching.

        // Improved approach: find first occurrence of char, then continue search from there.
        // However, we want the *best* match. But let's start with a greedy forward scan.

        let lastMatchIdx = -1;
        let consecutiveCount = 0;

        for (let i = 0; i < lowerQuery.length; i++) {
            const char = lowerQuery[i];
            // Search for char in title starting from where we left off
            const foundIdx = lowerTitle.indexOf(char, lastMatchIdx + 1);

            if (foundIdx === -1) {
                return null; // Character not found in order
            }

            matches.push(foundIdx);

            // --- Scoring Heuristics ---

            // 1. Base score for match
            score += 10;

            // 2. Consecutive match bonus
            if (foundIdx === lastMatchIdx + 1) {
                consecutiveCount++;
                score += (5 * consecutiveCount); // Increasing bonus for longer runs
            } else {
                consecutiveCount = 0;
                // 3. Distance penalty (small)
                score -= (foundIdx - lastMatchIdx);
            }

            // 4. Word start bonus
            // Check if foundIdx is start of string or preceded by space/separator
            if (foundIdx === 0 || /[\s\-_]/.test(title[foundIdx - 1])) {
                score += 15;
            }

            // 5. Acronym bonus logic (if matching uppercase in original title)
            // If we matched an uppercase letter and the query char is also used (implicit if query is lower, but logic holds)
            if (title[foundIdx] !== lowerTitle[foundIdx]) { // It's uppercase
                score += 5;
            }

            lastMatchIdx = foundIdx;
        }

        // If we matched all characters
        return {
            item,
            score,
            matches
        };
    }
}

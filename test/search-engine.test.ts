
import { SearchEngine } from '../src/core/search-engine';
import { Item, SearchResult } from '../src/common/types';

describe('SearchEngine', () => {
    let engine: SearchEngine;
    const mockItems: Item[] = [
        { id: '1', title: 'Google Maps', url: 'https://maps.google.com', type: 'bookmark' },
        { id: '2', title: 'GitHub - Pull Requests', url: 'https://github.com/pulls', type: 'tab' },
        { id: '3', title: 'React Documentation', url: 'https://reactjs.org', type: 'bookmark' },
        { id: '4', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', type: 'bookmark' },
        { id: '5', title: 'Gmail', url: 'https://mail.google.com', type: 'tab' },
    ];

    beforeEach(() => {
        engine = new SearchEngine();
        engine.setItems(mockItems);
    });

    test('should return empty results for empty query', () => {
        const results = engine.search('');
        expect(results).toEqual([]);
    });

    test('should find exact matches', () => {
        const results = engine.search('Gmail');
        expect(results.length).toBeGreaterThan(0);
        expect(results[0].item.title).toBe('Gmail');
    });

    test('should find partial matches (fuzzy)', () => {
        const results = engine.search('gmaps'); // Should match 'G'oogle 'Maps'
        expect(results.length).toBeGreaterThan(0);
        expect(results[0].item.title).toBe('Google Maps');
    });

    test('should rank consecutive matches higher', () => {
        // 'ma' matches 'Ma'ps (consecutive) better than 'G'mail (scattered? actually Gmail has ma too)
        // Let's try 'git' -> 'GitHub' vs 'G'oogle 'I'mages 'T'est
        // Better example: 'react'
        const results = engine.search('react');
        expect(results[0].item.title).toBe('React Documentation');
    });

    test('should prioritize word starts', () => {
        // 'mdn' should ideally match 'MDN Web Docs' very highly
        const results = engine.search('mdn');
        expect(results[0].item.title).toBe('MDN Web Docs');
    });

    test('should is case insensitive', () => {
        const results = engine.search('GITHUB');
        expect(results.length).toBeGreaterThan(0);
        expect(results[0].item.title).toBe('GitHub - Pull Requests');
    });

    test('should return match indices', () => {
        const results = engine.search('Gmail');
        expect(results[0].matches).toBeDefined();
        expect(results[0].matches.length).toBeGreaterThan(0);
    });
});

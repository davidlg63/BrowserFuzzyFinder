
import { SearchEngine } from '../src/core/search-engine';
import { Item } from '../src/common/types';

// =============================================================================
// GOLDEN DATASET — 30 realistic items for algorithm verification
// =============================================================================
const goldenItems: Item[] = [
    // Google ecosystem
    { id: '1', title: 'Google Maps', url: 'https://maps.google.com', type: 'bookmark' },
    { id: '2', title: 'Google Docs', url: 'https://docs.google.com', type: 'bookmark' },
    { id: '3', title: 'Google Drive', url: 'https://drive.google.com', type: 'tab' },
    { id: '4', title: 'Google', url: 'https://www.google.com', type: 'bookmark' },
    { id: '5', title: 'Gmail', url: 'https://mail.google.com', type: 'tab' },

    // GitHub
    { id: '6', title: 'GitHub', url: 'https://github.com', type: 'bookmark' },
    { id: '7', title: 'GitHub - Pull Requests', url: 'https://github.com/pulls', type: 'tab' },
    { id: '8', title: 'GitHub Actions - CI Pipeline', url: 'https://github.com/actions', type: 'tab' },

    // Dev tools & docs
    { id: '9', title: 'React Documentation', url: 'https://reactjs.org', type: 'bookmark' },
    { id: '10', title: 'React Documentation - Context API', url: 'https://reactjs.org/docs/context.html', type: 'bookmark' },
    { id: '11', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', type: 'bookmark' },
    { id: '12', title: 'Stack Overflow', url: 'https://stackoverflow.com', type: 'bookmark' },
    { id: '13', title: 'VS Code Extensions Marketplace', url: 'https://marketplace.visualstudio.com', type: 'tab' },
    { id: '14', title: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs', type: 'bookmark' },

    // Cloud / infra
    { id: '15', title: 'AWS S3 Console', url: 'https://s3.console.aws.amazon.com', type: 'tab' },
    { id: '16', title: 'AWS EC2 Dashboard', url: 'https://console.aws.amazon.com/ec2', type: 'tab' },
    { id: '17', title: 'Docker Hub', url: 'https://hub.docker.com', type: 'bookmark' },

    // Project management & comms
    { id: '18', title: 'Jira Board - Sprint 42', url: 'https://myteam.atlassian.net/board', type: 'tab' },
    { id: '19', title: 'Slack - General Channel', url: 'https://app.slack.com/general', type: 'tab' },
    { id: '20', title: 'Confluence - Architecture Docs', url: 'https://myteam.atlassian.net/wiki', type: 'bookmark' },

    // Design & misc
    { id: '21', title: 'Figma - Dashboard Mockup', url: 'https://www.figma.com/file/xyz', type: 'tab' },
    { id: '22', title: 'Notion - Meeting Notes', url: 'https://www.notion.so/meeting-notes', type: 'tab' },
    { id: '23', title: 'YouTube', url: 'https://www.youtube.com', type: 'bookmark' },
    { id: '24', title: 'Netflix', url: 'https://www.netflix.com', type: 'tab' },
    { id: '25', title: 'Wikipedia', url: 'https://en.wikipedia.org', type: 'bookmark' },

    // Tricky items for boundary tests
    { id: '26', title: 'random_file_documentation.txt', url: 'file:///home/user/random_file_documentation.txt', type: 'bookmark' },
    { id: '27', title: 'JavaScript Tutorial - MDN', url: 'https://developer.mozilla.org/js', type: 'bookmark' },
    { id: '28', title: 'Node.js Documentation', url: 'https://nodejs.org/en/docs', type: 'bookmark' },
    { id: '29', title: 'Prettier - Code Formatter', url: 'https://prettier.io', type: 'bookmark' },
    { id: '30', title: 'ESLint - Pluggable Linter', url: 'https://eslint.org', type: 'bookmark' },
];


describe('SearchEngine — Golden Dataset', () => {
    let engine: SearchEngine;

    beforeEach(() => {
        engine = new SearchEngine();
        engine.setItems(goldenItems);
    });

    const firstTitle = (q: string) => engine.search(q)[0]?.item.title;

    const rankOf = (q: string, title: string) => {
        const results = engine.search(q);
        return results.findIndex(r => r.item.title === title);
    };

    const scoreOf = (q: string, title: string) => {
        const results = engine.search(q);
        return results.find(r => r.item.title === title)?.score ?? -Infinity;
    };

    describe('Acronym Checks', () => {
        test('AC-1: "gh" should return "GitHub" as the first result', () => {
            expect(firstTitle('gh')).toBe('GitHub');
        });

        test('AC-2: "mdn" should return "MDN Web Docs" as the first result', () => {
            expect(firstTitle('mdn')).toBe('MDN Web Docs');
        });

        test('AC-3: "so" should return "Stack Overflow" as the first result', () => {
            expect(firstTitle('so')).toBe('Stack Overflow');
        });
    });

    describe('Path / URL-Aware Checks', () => {
        test('PA-1: "s3" should return "AWS S3 Console" as the first result', () => {
            expect(firstTitle('s3')).toBe('AWS S3 Console');
        });

        test('PA-2: "ec2" should return "AWS EC2 Dashboard" as the first result', () => {
            expect(firstTitle('ec2')).toBe('AWS EC2 Dashboard');
        });

        test('PA-3: "figma" should return "Figma - Dashboard Mockup" as the first result', () => {
            expect(firstTitle('figma')).toBe('Figma - Dashboard Mockup');
        });

        test('PA-4: "slack" should return "Slack - General Channel" as the first result', () => {
            expect(firstTitle('slack')).toBe('Slack - General Channel');
        });
    });

    describe('Boundary / Ranking Checks', () => {
        test('BR-1: "doc" should rank "Google Docs" higher than "random_file_documentation.txt"', () => {
            expect(scoreOf('doc', 'Google Docs')).toBeGreaterThan(scoreOf('doc', 'random_file_documentation.txt'));
        });

        test('BR-2: "doc" should rank "Google Docs" higher than "Docker Hub"', () => {
            expect(scoreOf('doc', 'Google Docs')).toBeGreaterThan(scoreOf('doc', 'Docker Hub'));
        });

        test('BR-3: "ja" should rank "Jira Board - Sprint 42" or "JavaScript Tutorial - MDN" — both contain "ja"', () => {
            const results = engine.search('ja');
            // "JavaScript" has 'Ja' at position 0 (word start + consecutive), so it should rank well
            expect(results.length).toBeGreaterThan(0);
            expect(results[0].item.title).toMatch(/JavaScript|Jira/);
        });

        test('BR-4: exact title match "Gmail" should score higher than partial match "Google Maps" for query "gmail"', () => {
            expect(scoreOf('gmail', 'Gmail')).toBeGreaterThan(scoreOf('gmail', 'Google Maps'));
        });

        test('BR-5: "react" should rank "React Documentation" higher than "Prettier - Code Formatter"', () => {
            // "react" is a prefix of "React Documentation" but only a scattered subsequence in "Prettier"
            expect(scoreOf('react', 'React Documentation')).toBeGreaterThan(scoreOf('react', 'Prettier - Code Formatter'));
        });

        test('BR-6: "node" should return "Node.js Documentation" as first result', () => {
            expect(firstTitle('node')).toBe('Node.js Documentation');
        });
    });

    describe('Normalization Checks', () => {
        test('NM-1: "google" should match the item titled "Google" (literal title match)', () => {
            const results = engine.search('google');
            const titles = results.map(r => r.item.title);
            expect(titles).toContain('Google');
        });

        test('NM-2: "google" case-insensitive — "GOOGLE" should produce the same top result as "google"', () => {
            expect(firstTitle('GOOGLE')).toBe(firstTitle('google'));
        });

        test('NM-3: "aws" should match both "AWS S3 Console" and "AWS EC2 Dashboard"', () => {
            const results = engine.search('aws');
            const titles = results.map(r => r.item.title);
            expect(titles).toContain('AWS S3 Console');
            expect(titles).toContain('AWS EC2 Dashboard');
        });

        test('NM-4: mixed-case query "GitHub" should return same results as "github"', () => {
            const upper = engine.search('GitHub');
            const lower = engine.search('github');
            expect(upper.map(r => r.item.id)).toEqual(lower.map(r => r.item.id));
        });
    });

    describe('Multi-term Checks', () => {
        test('MT-1: "react context" should match "React Documentation - Context API"', () => {
            const results = engine.search('react context');
            const titles = results.map(r => r.item.title);
            expect(titles).toContain('React Documentation - Context API');
        });

        test('MT-2: "react context" should rank "React Documentation - Context API" as #1', () => {
            expect(firstTitle('react context')).toBe('React Documentation - Context API');
        });

        test('MT-3: "github pull" should match "GitHub - Pull Requests"', () => {
            const results = engine.search('github pull');
            const titles = results.map(r => r.item.title);
            expect(titles).toContain('GitHub - Pull Requests');
        });

        test('MT-4: "google drive" should match "Google Drive"', () => {
            expect(firstTitle('google drive')).toBe('Google Drive');
        });
    });

    describe('Basic Matching', () => {
        test('BM-1: empty query returns empty results', () => {
            expect(engine.search('')).toEqual([]);
        });

        test('BM-2: exact title "Netflix" should return Netflix as first', () => {
            expect(firstTitle('Netflix')).toBe('Netflix');
        });

        test('BM-3: query with no matching subsequence returns empty', () => {
            const results = engine.search('xyzzy123');
            expect(results).toEqual([]);
        });

        test('BM-4: single character "y" should match YouTube', () => {
            const results = engine.search('y');
            const titles = results.map(r => r.item.title);
            expect(titles).toContain('YouTube');
        });

        test('BM-5: query longer than any title returns empty', () => {
            const results = engine.search('a'.repeat(200));
            expect(results).toEqual([]);
        });
    });

    describe('Scoring Heuristics', () => {
        test('SH-1: word-start match "W" should rank "Wikipedia" or "Wikipedia" items highly', () => {
            const results = engine.search('w');
            // 'W' at position 0 → word start bonus
            expect(results[0].item.title).toMatch(/^W/);
        });

        test('SH-2: consecutive matches should score higher — "type" in "TypeScript Handbook" vs scattered', () => {
            // "type" is prefix of TypeScript (4 consecutive), should beat any scattered match
            expect(firstTitle('type')).toBe('TypeScript Handbook');
        });

        test('SH-3: acronym-style uppercase bonus — "VS" should strongly match "VS Code Extensions Marketplace"', () => {
            expect(firstTitle('vs')).toBe('VS Code Extensions Marketplace');
        });

        test('SH-4: match indices should be correct for "gmail"', () => {
            const results = engine.search('gmail');
            const gmailResult = results.find(r => r.item.title === 'Gmail');
            expect(gmailResult).toBeDefined();
            // "Gmail" → g(0) m(1) a(2) i(3) l(4)
            expect(gmailResult!.matches).toEqual([0, 1, 2, 3, 4]);
        });

        test('SH-5: all results should have positive scores', () => {
            const results = engine.search('go');
            for (const r of results) {
                expect(r.score).toBeGreaterThan(0);
            }
        });
    });

    describe('Edge Cases', () => {
        test('EC-1: special characters in title — searching "node.js" should match "Node.js Documentation"', () => {
            const results = engine.search('node.js');
            const titles = results.map(r => r.item.title);
            expect(titles).toContain('Node.js Documentation');
        });

        test('EC-2: hyphenated title — "ci" should match "GitHub Actions - CI Pipeline"', () => {
            const results = engine.search('ci');
            const titles = results.map(r => r.item.title);
            expect(titles).toContain('GitHub Actions - CI Pipeline');
        });

        test('EC-3: underscore in title — searching "random" should match "random_file_documentation.txt"', () => {
            expect(engine.search('random').map(r => r.item.title)).toContain('random_file_documentation.txt');
        });

        test('EC-4: prefix match preferred — "not" should rank "Notion - Meeting Notes" first (word start)', () => {
            expect(firstTitle('not')).toBe('Notion - Meeting Notes');
        });

        test('EC-5: single char "e" should return multiple results', () => {
            const results = engine.search('e');
            // Many items contain 'e'
            expect(results.length).toBeGreaterThanOrEqual(10);
        });
    });
});

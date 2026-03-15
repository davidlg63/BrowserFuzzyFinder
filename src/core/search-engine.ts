
import { Item, SearchResult } from '../common/types';

// =============================================================================
// Smith-Waterman Search Engine
//
// Pipeline:
//   Phase 1 — Regex filter  : fast-reject items that cannot possibly match.
//   Phase 2 — SW scoring    : score title, domain, and path with SW alignment.
//   Phase 3 — Sort          : descending score, tiebroken by frecency.
// =============================================================================

// ---------------------------------------------------------------------------
// Scoring parameters
// ---------------------------------------------------------------------------

/** Reward for aligning two identical characters (case-insensitive). */
const MATCH_SCORE = 2;

/** Penalty for aligning two different characters. */
const MISMATCH_SCORE = -1;

/**
 * Gap penalty for a gap of length k: W(k) = GAP_OPEN + GAP_EXTEND * k.
 * Using an affine model keeps the algorithm sensitive to gap length while
 * allowing the full general recurrence from the SW definition.
 */
const GAP_OPEN = 1;
const GAP_EXTEND = 1;

function gapPenalty(k: number): number {
    return GAP_OPEN + GAP_EXTEND * k;
}

/** Substitution score s(a, b). */
function substitutionScore(a: string, b: string): number {
    return a.toLowerCase() === b.toLowerCase() ? MATCH_SCORE : MISMATCH_SCORE;
}

// ---------------------------------------------------------------------------
// Traceback direction constants
// ---------------------------------------------------------------------------
const FROM_DIAG = 0; // came from H[i-1][j-1]
const FROM_UP = 1; // came from H[i-k][j]   (gap in B / deletion in A)
const FROM_LEFT = 2; // came from H[i][j-l]   (gap in A / insertion in A)
const FROM_NONE = 3; // score was set to 0

// ---------------------------------------------------------------------------
// Core Smith-Waterman implementation
// ---------------------------------------------------------------------------

interface SWResult {
    /** Normalised score in [0, 1]. */
    score: number;
    /** Indices into `text` that were aligned during traceback. */
    matches: number[];
}

/**
 * Runs the Smith-Waterman local alignment of `query` against `text`.
 *
 * A  = query  (length n)
 * B  = text   (length m)
 *
 * The scoring matrix H is (n+1) × (m+1).
 * H[i][j] represents the best local alignment score ending at a[i] / b[j].
 */
function smithWaterman(query: string, text: string): SWResult {
    const n = query.length;
    const m = text.length;

    if (n === 0 || m === 0) {
        return { score: 0, matches: [] };
    }

    // Allocate (n+1) × (m+1) scoring matrix and traceback matrix.
    // Initialise first row and column to 0 (free terminal gaps).
    const H: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    const tb: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(FROM_NONE));

    let maxScore = 0;
    let maxI = 0;
    let maxJ = 0;

    // Fill the matrix left-to-right, top-to-bottom (1-indexed into sequences).
    for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= m; j++) {
            // --- Diagonal: align a[i] with b[j] ---
            const diagScore = H[i - 1][j - 1] + substitutionScore(query[i - 1], text[j - 1]);

            // --- Vertical: gap in B (skip characters in A) ---
            // max over k >= 1 of { H[i-k][j] - W(k) }
            let bestUp = -Infinity;
            let bestUpK = 1;
            for (let k = 1; k < i; k++) {
                const s = H[i - k][j] - gapPenalty(k);
                if (s > bestUp) {
                    bestUp = s;
                    bestUpK = k;
                }
            }

            // --- Horizontal: gap in A (skip characters in B) ---
            // max over l >= 1 of { H[i][j-l] - W(l) }
            let bestLeft = -Infinity;
            let bestLeftL = 1;
            for (let l = 1; l < j; l++) {
                const s = H[i][j - l] - gapPenalty(l);
                if (s > bestLeft) {
                    bestLeft = s;
                    bestLeftL = l;
                }
            }

            // --- Pick the maximum (floor at 0) ---
            const candidates = [
                { val: diagScore, dir: FROM_DIAG },
                { val: bestUp, dir: FROM_UP },
                { val: bestLeft, dir: FROM_LEFT },
                { val: 0, dir: FROM_NONE },
            ];

            let best = candidates[0];
            for (const c of candidates) {
                if (c.val > best.val) best = c;
            }

            H[i][j] = best.val;
            tb[i][j] = best.dir;

            if (best.val > maxScore) {
                maxScore = best.val;
                maxI = i;
                maxJ = j;
            }
        }
    }

    if (maxScore <= 0) {
        return { score: 0, matches: [] };
    }

    // -------------------------------------------------------------------------
    // Traceback: start at (maxI, maxJ), follow tb until H[i][j] === 0.
    // We collect the indices in `text` (B) that were aligned to a query char.
    // -------------------------------------------------------------------------
    const matches: number[] = [];
    let i = maxI;
    let j = maxJ;

    while (i > 0 && j > 0 && H[i][j] > 0) {
        const dir = tb[i][j];
        if (dir === FROM_DIAG) {
            // Both sequences advanced — record the text position (0-based).
            matches.push(j - 1);
            i--;
            j--;
        } else if (dir === FROM_UP) {
            // Gap in B: find k such that H[i-k][j] - W(k) == H[i][j].
            // Reconstruct k by scanning (same logic as the fill step).
            let k = 1;
            for (; k < i; k++) {
                if (Math.abs(H[i - k][j] - gapPenalty(k) - H[i][j]) < 1e-9) break;
            }
            i -= k;
        } else if (dir === FROM_LEFT) {
            // Gap in A: find l similarly.
            let l = 1;
            for (; l < j; l++) {
                if (Math.abs(H[i][j - l] - gapPenalty(l) - H[i][j]) < 1e-9) break;
            }
            j -= l;
        } else {
            // FROM_NONE — should not happen since H[i][j] > 0, but guard anyway.
            break;
        }
    }

    // matches were collected in reverse order (from end of alignment to start).
    matches.reverse();

    // Normalise: divide by the best possible score for this query length.
    const maxPossible = MATCH_SCORE * n;
    const normalised = maxScore / maxPossible;

    return { score: normalised, matches };
}

// =============================================================================
// SearchEngine class
// =============================================================================

export class SearchEngine {
    private items: Item[] = [];

    constructor() { }

    setItems(items: Item[]) {
        this.items = items;
        console.log(`Updated items for Search Engine, new items state: ${items.map((item) => {
            `${item.title}, ${item.type}`;
        })}`);
    }

    /**
     * Performs a Smith-Waterman–based fuzzy search on the stored items.
     * @param query The search query string.
     * @returns A list of SearchResult, sorted by score (descending).
     */
    search(query: string): SearchResult[] {
        console.log(`Search Engine: searching for query ${query}`);
        if (!query) {
            console.log('Search Engine: query is false, returning empty array');
            return [];
        }

        const lowerQuery = query.toLowerCase();

        // Phase 1: Build filter regex  a.*b.*c  (case-insensitive, fast pre-filter).
        const regexPattern = lowerQuery
            .split('')
            .map(c => escapeRegex(c))
            .join('.*');
        const filterRegex = new RegExp(regexPattern, 'i');

        const results: SearchResult[] = [];
        console.debug(`Searching ${this.items.length} items`);

        for (const item of this.items) {
            const result = this.scoreItem(item, lowerQuery, filterRegex);
            if (result) {
                results.push(result);
            }
        }

        // Phase 3: Sort descending by score; tiebreak by frecency.
        return results.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return (b.item.frecency ?? 0) - (a.item.frecency ?? 0);
        });
    }

    /**
     * Runs the SW alignment for a single item against the query.
     */
    private scoreItem(item: Item, lowerQuery: string, filterRegex: RegExp): SearchResult | null {
        const title = item.title;
        const normalizedUrl = normalizeUrl(item.url);
        const { domain, path } = splitUrl(normalizedUrl);

        // Phase 1: Must pass the subsequence filter on at least one field.
        const titleMatches = filterRegex.test(title);
        const domainMatches = filterRegex.test(domain);
        const pathMatches = filterRegex.test(path);

        if (!titleMatches && !domainMatches && !pathMatches) {
            return null;
        }

        // Phase 2: SW-score each matching field and apply field weights.
        let totalScore = 0;
        let bestTitleMatches: number[] = [];

        if (titleMatches) {
            const sw = smithWaterman(lowerQuery, title);
            totalScore += sw.score * 1.2;   // Title weight
            bestTitleMatches = sw.matches;
        }

        if (domainMatches) {
            const sw = smithWaterman(lowerQuery, domain);
            totalScore += sw.score * 1.0;   // Domain weight
        }

        if (pathMatches) {
            const sw = smithWaterman(lowerQuery, path);
            totalScore += sw.score * 0.5;   // Path weight
        }

        if (totalScore <= 0) {
            return null;
        }

        return {
            item,
            score: totalScore,
            matches: bestTitleMatches,
        };
    }
}

// =============================================================================
// URL normalization helpers
// =============================================================================

/**
 * Strip protocol and www. prefix.
 * "https://www.google.com/search" → "google.com/search"
 */
function normalizeUrl(url: string): string {
    return url
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '');
}

/**
 * Split normalized URL into domain and path.
 * "google.com/search?q=foo" → { domain: "google.com", path: "/search?q=foo" }
 */
function splitUrl(normalizedUrl: string): { domain: string; path: string } {
    const slashIdx = normalizedUrl.indexOf('/');
    if (slashIdx === -1) {
        return { domain: normalizedUrl, path: '' };
    }
    return {
        domain: normalizedUrl.substring(0, slashIdx),
        path: normalizedUrl.substring(slashIdx),
    };
}

/**
 * Escape special regex characters in a string.
 */
function escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
// Cross-browser API polyfill
// Firefox uses 'browser' namespace, Chrome uses 'chrome'
// This provides a unified interface

declare const browser: any;
declare const chrome: any;

// Use browser namespace if available (Firefox), otherwise chrome (Chrome/Edge)
export const browserAPI = (typeof browser !== 'undefined' ? browser : chrome) as typeof chrome;

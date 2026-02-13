
const esbuild = require('esbuild');
const path = require('path');

// Native fs promises
const { copyFile, mkdir, rm } = require('fs').promises;

const isWatch = process.argv.includes('--watch');

const buildContext = {
    entryPoints: [
        'src/background/background.ts',
        'src/content/content.ts'
    ],
    bundle: true,
    outdir: 'dist',
    target: ['chrome89', 'firefox89'],
    sourcemap: isWatch ? 'inline' : false,
    logLevel: 'info',
};

async function distribute() {
    console.log('Creating distribution bundles...');
    try {
        await mkdir('dist/chrome', { recursive: true });
        await mkdir('dist/firefox', { recursive: true });

        // Copy JS
        // Esbuild preserves folder structure: dist/background/background.js
        await copyFile('dist/background/background.js', 'dist/chrome/background.js');
        await copyFile('dist/content/content.js', 'dist/chrome/content.js');
        await copyFile('dist/background/background.js', 'dist/firefox/background.js');
        await copyFile('dist/content/content.js', 'dist/firefox/content.js');

        // Copy CSS
        await copyFile('src/content/ui.css', 'dist/chrome/ui.css');
        await copyFile('src/content/ui.css', 'dist/firefox/ui.css');

        // Copy Manifests
        await copyFile('manifests/chrome/manifest.json', 'dist/chrome/manifest.json');
        await copyFile('manifests/firefox/manifest.json', 'dist/firefox/manifest.json');

        console.log('Distribution ready in dist/chrome and dist/firefox');
    } catch (e) {
        console.error('Error distributing files:', e);
    }
}

async function build() {
    if (isWatch) {
        const ctx = await esbuild.context({
            ...buildContext,
            plugins: [{
                name: 'distribute-on-end',
                setup(build) {
                    build.onEnd(distribute);
                }
            }]
        });
        await ctx.watch();
        console.log('Watching for changes...');
    } else {
        await esbuild.build(buildContext);
        await distribute();
        console.log('Build complete.');
    }
}

build().catch((e) => {
    console.error(e);
    process.exit(1);
});

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const puppeteer = require('puppeteer');
const yargs = require('yargs/yargs');
const { hideBin } = require('yargs/helpers');

// --- Config ---
const PROJECT_ROOT = __dirname;
const CONTENT_DIR = path.join(PROJECT_ROOT, 'content');
const TEMPLATES_DIR = path.join(PROJECT_ROOT, 'templates');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'output');

const META_FILE = path.join(TEMPLATES_DIR, 'metadata.yaml');
const CORE_CSS = path.join(TEMPLATES_DIR, 'core.css');
const LOCAL_CSS = path.join(TEMPLATES_DIR, 'local.css');
const EPUB_TEMPLATE = path.join(TEMPLATES_DIR, 'custom.epub3');

// Default Output Filename
const BASE_NAME = 'My_First_Ebook';

// Ensure output dir exists
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// --- Helpers ---

function getSortedContentFiles() {
    return fs.readdirSync(CONTENT_DIR)
        .filter(f => f.endsWith('.md'))
        .sort()
        .map(f => path.join(CONTENT_DIR, f));
}

function checkTool(tool) {
    try {
        execSync(`${tool} --version`, { stdio: 'ignore' });
        return true;
    } catch (e) {
        return false;
    }
}

// --- Build Functions ---

function buildEpub(contentFiles) {
    console.log('📘 Building EPUB...');
    const outputFile = path.join(OUTPUT_DIR, `${BASE_NAME}.epub`);

    const cmd = [
        'pandoc',
        `--metadata-file="${META_FILE}"`,
        `--css="${CORE_CSS}"`,
        `--css="${LOCAL_CSS}"`,
        `--template="${EPUB_TEMPLATE}"`,
        '--split-level=2',
        '--epub-chapter-level=2',
        `-o "${outputFile}"`,
        ...contentFiles.map(f => `"${f}"`)
    ].join(' ');

    try {
        execSync(cmd, { stdio: 'inherit' });
        console.log(`✅ EPUB created: ${outputFile}`);
    } catch (e) {
        console.error('❌ EPUB build failed:', e.message);
    }
}

async function buildPdf(contentFiles) {
    console.log('📕 Building PDF via Puppeteer...');
    const outputFile = path.join(OUTPUT_DIR, `${BASE_NAME}.pdf`);
    const tempHtml = path.join(OUTPUT_DIR, `${BASE_NAME}_temp.html`);

    // 1. Generate HTML with Pandoc
    console.log('   - Generating intermediate HTML...');
    const pandocCmd = [
        'pandoc',
        `--metadata-file="${META_FILE}"`,
        '--standalone',
        '--embed-resources',
        `--css="${CORE_CSS}"`,
        `--css="${LOCAL_CSS}"`,
        `-o "${tempHtml}"`,
        ...contentFiles.map(f => `"${f}"`)
    ].join(' ');

    try {
        execSync(pandocCmd, { stdio: 'inherit' });
    } catch (e) {
        console.error('❌ PDF Pre-step (Pandoc) failed:', e.message);
        return;
    }

    // 2. Render PDF with Puppeteer
    console.log('   - Rendering URL to PDF...');
    let browser;
    try {
        browser = await puppeteer.launch();
        const page = await browser.newPage();

        // Load the HTML file
        const fileUrl = 'file://' + tempHtml.replace(/\\/g, '/');
        await page.goto(fileUrl, { waitUntil: 'networkidle0' });

        // Generate PDF
        await page.pdf({
            path: outputFile,
            width: '7in',
            height: '10in',
            printBackground: true,
            margin: {
                top: '0.75in',
                bottom: '0.75in',
                left: '0.75in',
                right: '0.75in'
            },
            displayHeaderFooter: false
        });

        console.log(`✅ PDF created: ${outputFile}`);

    } catch (e) {
        console.error('❌ PDF Render failed:', e);
    } finally {
        if (browser) await browser.close();
        if (fs.existsSync(tempHtml)) fs.unlinkSync(tempHtml); // Cleanup
    }
}

// --- Main ---

async function main() {
    const argv = yargs(hideBin(process.argv))
        .option('formats', {
            alias: 'f',
            type: 'array',
            description: 'Formats to build',
            default: ['epub', 'pdf'],
            choices: ['epub', 'pdf', 'all']
        })
        .argv;

    // Check Dependencies
    if (!checkTool('pandoc')) {
        console.error('❌ CRITICAL: Pandoc is not installed or not in PATH.');
        process.exit(1);
    }

    const contentFiles = getSortedContentFiles();
    if (contentFiles.length === 0) {
        console.error('❌ No markdown files found in content/ directory.');
        process.exit(1);
    }
    console.log(`📂 Found ${contentFiles.length} content files.`);

    const formats = argv.formats.includes('all') ? ['epub', 'pdf'] : argv.formats;

    if (formats.includes('epub')) {
        buildEpub(contentFiles);
    }

    if (formats.includes('pdf')) {
        await buildPdf(contentFiles);
    }
}

main().catch(console.error);

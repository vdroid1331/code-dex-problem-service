const fs = require('fs');
const path = require('path');

const logger = require('../config/logger');

const DATA = path.join(__dirname, '../../data');
const IMAGES_FOLDER = path.join(DATA, 'images');
const MANIFEST_FILE = path.join(DATA, 'images-manifest.json');

/** An image in markdown. The first group is its address. */
const MARKDOWN_IMAGE = /!\[(?:[^\]\\]|\\.)*\]\(\s*<?([^\s)>]+)>?[^)]*\)/g;

/** Written by scripts/leetcode/images.js. Without it, statements keep their original images. */
function readManifest() {
    try {
        return JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
    } catch(error) {
        if(error.code !== 'ENOENT') logger.warn({ err: error }, `Could not read ${MANIFEST_FILE}`);
        return { images: {}, failed: {} };
    }
}

const manifest = readManifest();

/**
 * Points images to our saved copies, as a path on this service. Leaves out images
 * that are broken at the source, and doesn't touch ones it doesn't know.
 */
function useLocalImages(markdown, { images, failed } = manifest) {
    return markdown.replace(MARKDOWN_IMAGE, (image, url) => {
        if(Object.hasOwn(images, url)) return image.replace(url, () => `/images/${encodeURIComponent(images[url].file)}`);
        return Object.hasOwn(failed, url) && failed[url].broken ? '' : image;
    });
}

module.exports = { IMAGES_FOLDER, MANIFEST_FILE, MARKDOWN_IMAGE, useLocalImages };

// Landing page test: validates the Pulkit Manglam portfolio shell.
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
const document = dom.window.document;

assert(document.querySelector('.hero'), 'hero exists');
assert.equal(document.querySelectorAll('.card').length, 3, 'three projects are shown');
assert(document.querySelector('#skills'), 'skills section exists');
assert(document.querySelector('#journey'), 'experience section exists');
assert(document.querySelector('#education'), 'education section exists');
assert(document.querySelector('#certifications'), 'certifications section exists');
assert(document.querySelector('a[href="mailto:pulkitmanglam@gmail.com"]'), 'email link exists');

console.log('PORTFOLIO OK');

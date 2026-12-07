// Landing page test: validates the Pulkit Manglam portfolio shell.
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (f) => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const dom = new JSDOM(read('index.html'), { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
const d = w.document;
w.matchMedia = () => ({ matches: true });
w.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(target) { this.cb([{ isIntersecting: true, target }]); } };
w.eval(read('pulkit.js')); 

assert(d.querySelector('.hero'), 'hero exists');
assert.equal(d.querySelectorAll('.project').length, 3, 'only the three resume projects are shown');
assert.equal(d.querySelectorAll('.job').length, 2, 'both resume roles are shown');
assert.equal(d.querySelectorAll('.cert-list article').length, 3, 'all three certifications are shown');
assert(d.querySelector('#work'), 'work section exists');
assert(d.querySelector('#experience'), 'experience section exists');
assert(d.querySelector('#about'), 'about section exists');
assert(d.querySelector('.footer-links a[href="mailto:pulkitmanglam@gmail.com"]'), 'email link exists');
console.log('ok  portfolio: profile, three projects, experience, skills and certifications');
console.log('LANDING OK');

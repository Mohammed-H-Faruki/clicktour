// Entry point inlined into exported HTML files.
import type { PlayerDemo } from '../core/types';
import { mountPlayer } from './player';

const data = document.getElementById('clicktour-data');
const root = document.getElementById('clicktour');
if (window.self !== window.top) document.documentElement.classList.add('ct-embedded');
if (data && root) mountPlayer(root, JSON.parse(data.textContent || '{}') as PlayerDemo);

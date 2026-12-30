import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../../src/App.jsx';
import { processFilings } from '../../src/lib/processFilings.js';
import { fixtures } from './scenarios.js';
import '../../src/styles.css';

const mode = new URLSearchParams(window.location.search).get('case');
createRoot(document.getElementById('root')).render(<App data={processFilings(fixtures[mode] ?? fixtures.empty)}/>);

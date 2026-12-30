import filings from './filings.json';
import { processFilings } from '../lib/processFilings.js';

// All dashboard sections consume the same processed snapshot.
export const dashboardData = processFilings(filings);

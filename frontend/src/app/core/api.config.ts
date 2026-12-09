/**
 * Single place to change where the backend lives and what the OPD day looks like.
 *
 * Relative on purpose: `ng serve` proxies /api to http://localhost:8080 (see proxy.conf.json),
 * so the browser makes same-origin calls. Point this at 'http://localhost:8080/api' to call
 * the backend directly instead — the backend allows CORS from http://localhost:4200.
 */
export const API_BASE = '/api';

export const OPD_START = '08:00';
export const OPD_END = '22:00';
export const SLOT_MINUTES = 15;

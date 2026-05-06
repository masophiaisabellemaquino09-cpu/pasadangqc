import { useState, useEffect, useMemo } from 'react';
import psqlogo from './assets/psqlogo.png';

interface User {
  name: string;
  email: string;
  role: 'commuter' | 'driver';
  password?: string;
}

interface Jeep {
  id: number;
  route: string;
  plate: string;
  dist: string;
  eta: number;
  seats: number;
  pax: number;
  status: 'available' | 'near' | 'full';
}

interface JeepForm {
  plate: string;
  route: string;
  name: string;
}

interface TripLogEntry {
  route: string;
  time: string;
  fare: string;
  col: string;
}

type AuthForm = { name: string; email: string; password: string; confirm: string };

/* ─── CONSTANTS ─────────────────────────────────────────── */
const ROUTES_LIST = [
  'Cubao – Quiapo via España',
  'Cubao – SM Manila via Lacson',
  'Cubao – Divisoria via C. Palanca',
  'Katipunan – Cubao (EDSA)',
  'Monumento – Divisoria',
  'Baclaran – Quiapo via Taft',
];
const STOPS: Record<string, string[]> = {
  'Cubao – Quiapo via España': [
    'Cubao MRT',
    'Anonas',
    'P. Tuazon',
    'España',
    'Lacson',
    'UST',
    'Lerma',
    'Quiapo',
  ],
  'Cubao – SM Manila via Lacson': [
    'Cubao',
    'Aurora Blvd',
    'Lacson',
    'UST',
    'Bustillos',
    'SM Manila',
  ],
  'Cubao – Divisoria via C. Palanca': [
    'Cubao',
    'Aurora',
    'C. Palanca',
    'Binondo',
    'Divisoria',
  ],
  'Katipunan – Cubao (EDSA)': [
    'Katipunan',
    'Blue Ridge',
    'Ateneo Gate',
    'EDSA Cubao',
  ],
  'Monumento – Divisoria': ['Monumento', '5th Ave', '10th Ave', 'Divisoria'],
  'Baclaran – Quiapo via Taft': [
    'Baclaran',
    'Vito Cruz',
    'Pedro Gil',
    'Quiapo',
  ],
};
const BASE_FARE = 13;
const KM_RATE = 1.8;
const calcFare = (km: number): number =>
  km <= 4 ? BASE_FARE : Math.ceil(BASE_FARE + (km - 4) * KM_RATE);

/* ─── INITIAL MOCK DATA ─────────────────────────────────── */
const INIT_JEEPS: Jeep[] = [
  {
    id: 0,
    route: 'Cubao – Quiapo via España',
    plate: 'ABC 1234',
    dist: '800m',
    eta: 3,
    seats: 16,
    pax: 8,
    status: 'available',
  },
  {
    id: 1,
    route: 'Cubao – SM Manila via Lacson',
    plate: 'XYZ 5678',
    dist: '1.2km',
    eta: 6,
    seats: 16,
    pax: 13,
    status: 'near',
  },
  {
    id: 2,
    route: 'Cubao – Divisoria via C. Palanca',
    plate: 'DEF 9012',
    dist: '1.8km',
    eta: 9,
    seats: 16,
    pax: 16,
    status: 'full',
  },
];
const STATUS_COLOR = { available: '#1aab6d', near: '#F5C518', full: '#E63B2E' };

/* ─── CSS ────────────────────────────────────────────────── */
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,400;0,500;1,400&family=Caveat:wght@500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --red:#E63B2E; --red-l:#fdecea; --red-d:#b52d22;
    --blue:#2563EB; --blue-l:#EBF2FF; --blue-d:#1a4abf;
    --yellow:#F5C518; --yellow-l:#FFFBE6; --yellow-d:#c49a0a;
    --green:#1aab6d; --green-l:#e6f9f1; --green-d:#107a4d;
    --orange:#F97316; --orange-l:#FFF0E6;
    --ink:#1a1a2e; --ink2:#3a3a5c; --ink3:#8a8aaa;
    --bg:#FAFAF7; --bg2:#F0EFE9; --bg3:#E8E7E0; --white:#fff;
    --border:#C8C6BC;
    --font-d:'Syne',sans-serif;
    --font-b:'DM Sans',sans-serif;
    --font-hand:'Caveat',cursive;
    --r:14px; --r-sm:9px; --r-lg:20px;
  }
  body { background:var(--bg2); font-family:var(--font-b); color:var(--ink); }

  /* ── Layout ─────────────────────────────── */
  .app { min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg2); padding:20px; }
  .phone { width:390px; min-height:820px; background:var(--bg); border-radius:48px; border:3px solid var(--ink); overflow:hidden; position:relative; display:flex; flex-direction:column; box-shadow:6px 8px 0 var(--ink); }
  .status-bar { display:flex; justify-content:space-between; align-items:center; padding:10px 24px 4px; flex-shrink:0; }
  .status-time { font-family:var(--font-d); font-weight:700; font-size:13px; }
  .status-icons { font-size:12px; color:var(--ink3); letter-spacing:2px; }
  .screen { flex:1; display:flex; flex-direction:column; overflow:hidden; }
  .scroll-body { flex:1; overflow-y:auto; padding:0 16px 16px; display:flex; flex-direction:column; gap:10px; }
  .scroll-body::-webkit-scrollbar { width:0; }

  /* ── Loading ─────────────────────────────── */
  .loading { position:absolute; inset:0; background:var(--white); display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:50; transition:opacity 0.8s; }
  .loading.hidden { opacity:0; pointer-events:none; }
  .loading-bus { font-size:64px; animation:busbounce 0.7s ease-in-out infinite alternate; }
  @keyframes busbounce { from{transform:translateY(0) rotate(-2deg)} to{transform:translateY(-12px) rotate(2deg)} }
  .loading-logo { font-family:var(--font-hand); font-size:36px; font-weight:700; color:var(--red); margin-top:-2px; }
  .loading-logo span { color:var(--blue); }
  .loading-tagline { font-family:var(--font-hand); font-size:16px; color:var(--ink3); margin-top:2px; }
  .loading-bar { width:160px; height:6px; background:var(--bg3); border-radius:3px; margin-top:20px; border:1.5px solid var(--ink); overflow:hidden; }
  .loading-bar-fill { height:100%; background:var(--red); border-radius:3px; animation:loadbar 2.6s ease forwards; }
  @keyframes loadbar { 0%{width:0%} 40%{width:45%} 70%{width:70%} 100%{width:100%} }
  .loading-step { font-family:var(--font-hand); font-size:16px; color:var(--blue); margin-top:10px; }

  /* ── Mode Toggle ─────────────────────────── */
  .mode-toggle { display:flex; margin:8px 16px 0; background:var(--bg3); border-radius:var(--r); border:2px solid var(--ink); overflow:hidden; flex-shrink:0; box-shadow:3px 3px 0 var(--ink); }
  .mode-btn { flex:1; padding:9px; font-size:12px; font-family:var(--font-d); font-weight:700; color:var(--ink3); background:none; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:5px; transition:all 0.2s; }
  .mode-btn.active-c { background:var(--blue); color:#fff; }
  .mode-btn.active-d { background:var(--red); color:#fff; }

  /* ── Header ──────────────────────────────── */
  .header { display:flex; align-items:center; justify-content:space-between; padding:10px 18px 6px; flex-shrink:0; }
  .header-logo { font-family:var(--font-hand); font-size:26px; font-weight:700; color:var(--red); }
  .header-logo span { color:var(--blue); }
  .header-sub { font-size:11px; color:var(--ink3); margin-top:1px; }
  .live-badge { display:flex; align-items:center; gap:5px; background:var(--green-l); border:2px solid var(--green); border-radius:20px; padding:4px 11px; }
  .live-dot { width:7px; height:7px; border-radius:50%; background:var(--green); animation:pulse 1.4s ease infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
  .live-txt { font-size:11px; font-weight:700; font-family:var(--font-d); color:var(--green-d); }

  /* ── Bottom Nav (commuter only) ──────────── */
  .bottom-nav { display:flex; background:var(--white); border-top:2px solid var(--ink); padding:10px 0 14px; flex-shrink:0; }
  .nav-item { flex:1; text-align:center; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:3px; }
  .nav-icon { font-size:18px; }
  .nav-lbl { font-size:9px; color:var(--ink3); font-family:var(--font-d); font-weight:700; letter-spacing:0.3px; }
  .nav-item.active .nav-lbl { color:var(--blue); }
  .nav-item.active .nav-icon { filter:drop-shadow(0 0 3px var(--blue)); }

  /* ── Cards / shared ──────────────────────── */
  .card { background:var(--white); border:2px solid var(--ink); border-radius:var(--r); padding:14px 16px; box-shadow:3px 3px 0 var(--border); }
  .card-label { font-size:10px; color:var(--ink3); font-family:var(--font-d); font-weight:700; letter-spacing:1px; text-transform:uppercase; margin-bottom:10px; }
  .section-label { color:var(--ink3); font-size:10px; font-family:var(--font-d); font-weight:700; letter-spacing:1.5px; text-transform:uppercase; padding:0 18px 8px; flex-shrink:0; }
  .btn-primary { width:100%; padding:13px; background:var(--blue); border:2px solid var(--blue-d); border-radius:var(--r); color:#fff; font-size:14px; font-family:var(--font-d); font-weight:700; cursor:pointer; box-shadow:3px 3px 0 var(--blue-d); transition:all 0.15s; }
  .btn-primary:hover { background:var(--blue-d); transform:translateY(1px); }
  .btn-red { background:var(--red); border-color:var(--red-d); box-shadow:3px 3px 0 var(--red-d); }
  .btn-red:hover { background:var(--red-d); }
  .btn-green { background:var(--green); border-color:var(--green-d); box-shadow:3px 3px 0 var(--green-d); }
  .btn-green:hover { background:var(--green-d); }
  .btn-ghost { width:100%; padding:11px; background:var(--white); border:2px solid var(--ink); border-radius:var(--r); color:var(--ink2); font-size:13px; font-family:var(--font-d); font-weight:600; cursor:pointer; margin-top:8px; box-shadow:2px 2px 0 var(--border); }
  .pill { font-size:9px; padding:3px 9px; border-radius:20px; font-weight:700; font-family:var(--font-d); white-space:nowrap; border:1.5px solid; }
  .pill-av { background:var(--green-l); color:var(--green-d); border-color:var(--green); }
  .pill-near { background:var(--yellow-l); color:var(--yellow-d); border-color:var(--yellow); }
  .pill-full { background:var(--red-l); color:var(--red-d); border-color:var(--red); }
  .sw { width:48px; height:28px; border-radius:14px; border:2px solid var(--ink); position:relative; cursor:pointer; transition:background 0.2s; flex-shrink:0; }
  .sw.on { background:var(--green); }
  .sw.off { background:var(--bg3); }
  .sw-dot { position:absolute; top:3px; width:18px; height:18px; background:var(--white); border-radius:50%; border:1.5px solid var(--ink); transition:left 0.2s; }
  .sw-dot.on { left:24px; }
  .sw-dot.off { left:3px; }
  .switch-row { display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-top:1.5px solid var(--bg3); }
  .field-label { font-size:10px; color:var(--ink3); font-family:var(--font-d); font-weight:700; letter-spacing:0.5px; margin-bottom:5px; }
  .field-input { width:100%; padding:10px 14px; background:var(--bg2); border:2px solid var(--ink); border-radius:var(--r-sm); color:var(--ink); font-size:13px; font-family:var(--font-b); margin-bottom:12px; outline:none; }
  .field-input:focus { border-color:var(--blue); }
  .field-select { width:100%; padding:10px 14px; background:var(--bg2); border:2px solid var(--ink); border-radius:var(--r-sm); color:var(--ink); font-size:13px; font-family:var(--font-b); margin-bottom:12px; outline:none; appearance:none; }

  /* ── Modal ───────────────────────────────── */
  .modal-overlay { position:absolute; inset:0; background:rgba(26,26,46,0.55); display:flex; align-items:flex-end; z-index:30; }
  .modal { width:100%; background:var(--white); border-radius:28px 28px 0 0; border-top:3px solid var(--ink); padding:20px 20px 34px; max-height:90%; overflow-y:auto; }
  .modal-handle { width:40px; height:4px; background:var(--border); border-radius:2px; margin:0 auto 18px; }
  .modal-title { font-family:var(--font-hand); font-size:26px; font-weight:700; color:var(--red); margin-bottom:4px; }
  .modal-sub { font-size:12px; color:var(--ink3); margin-bottom:16px; }
  .success-icon { width:64px; height:64px; background:var(--green-l); border:3px solid var(--green); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:30px; margin:0 auto 14px; }
  .success-title { font-family:var(--font-hand); font-size:26px; font-weight:700; color:var(--green-d); text-align:center; margin-bottom:8px; }
  .success-sub { font-size:12px; color:var(--ink3); text-align:center; line-height:1.7; }

  /* ── Auth Screen ─────────────────────────── */
  .auth-screen { flex:1; display:flex; flex-direction:column; padding:24px 20px; overflow-y:auto; }
  .auth-logo-area { text-align:center; margin-bottom:28px; }
  .auth-logo { font-family:var(--font-hand); font-size:42px; font-weight:700; color:var(--red); }
  .auth-logo span { color:var(--blue); }
  .auth-tagline { font-family:var(--font-hand); font-size:17px; color:var(--ink3); }
  .auth-tabs { display:flex; background:var(--bg3); border-radius:var(--r); border:2px solid var(--ink); overflow:hidden; margin-bottom:20px; }
  .auth-tab { flex:1; padding:10px; font-size:13px; font-family:var(--font-d); font-weight:700; color:var(--ink3); background:none; border:none; cursor:pointer; }
  .auth-tab.active { background:var(--blue); color:#fff; }
  .role-selector { display:flex; gap:10px; margin-bottom:16px; }
  .role-opt { flex:1; padding:12px 8px; border:2px solid var(--border); border-radius:var(--r); text-align:center; cursor:pointer; transition:all 0.15s; background:var(--white); }
  .role-opt.selected-c { border-color:var(--blue); background:var(--blue-l); }
  .role-opt.selected-d { border-color:var(--red); background:var(--red-l); }
  .role-emoji { font-size:24px; display:block; margin-bottom:4px; }
  .role-name { font-size:12px; font-family:var(--font-d); font-weight:700; color:var(--ink2); }
  .auth-err { background:var(--red-l); border:1.5px solid var(--red); border-radius:var(--r-sm); padding:8px 12px; font-size:12px; color:var(--red-d); margin-bottom:10px; }

  /* ── Profile screen ──────────────────────── */
  .profile-avatar { width:68px; height:68px; border-radius:50%; border:3px solid var(--ink); background:var(--blue-l); display:flex; align-items:center; justify-content:center; font-size:28px; flex-shrink:0; }
  .profile-name { font-family:var(--font-d); font-size:18px; font-weight:700; color:var(--ink); }
  .profile-role-badge { display:inline-flex; align-items:center; gap:4px; padding:3px 10px; border-radius:20px; font-size:11px; font-family:var(--font-d); font-weight:700; border:1.5px solid; }
  .badge-commuter { background:var(--blue-l); color:var(--blue-d); border-color:var(--blue); }
  .badge-driver { background:var(--red-l); color:var(--red-d); border-color:var(--red); }
  .history-item { display:flex; align-items:center; gap:10px; padding:9px 0; border-bottom:1.5px solid var(--bg3); }
  .history-item:last-child { border-bottom:none; }
  .history-dot { width:9px; height:9px; border-radius:50%; flex-shrink:0; }
  .history-route { font-size:12px; font-weight:500; color:var(--ink); }
  .history-meta { font-size:10px; color:var(--ink3); margin-top:1px; }
  .logout-btn { width:100%; padding:12px; background:var(--bg2); border:2px solid var(--border); border-radius:var(--r); color:var(--ink3); font-size:13px; font-family:var(--font-d); font-weight:600; cursor:pointer; margin-top:4px; }
  .logout-btn:hover { border-color:var(--red); color:var(--red); }

  /* ── Commuter: Jeep Cards ─────────────────── */
  .search-wrap { margin:0 16px 10px; position:relative; flex-shrink:0; }
  .search { width:100%; background:var(--white); border:2px solid var(--ink); border-radius:var(--r); padding:10px 14px 10px 38px; color:var(--ink); font-size:13px; font-family:var(--font-b); outline:none; box-shadow:2px 2px 0 var(--border); }
  .search::placeholder { color:var(--ink3); }
  .search-icon { position:absolute; left:13px; top:50%; transform:translateY(-50%); font-size:14px; pointer-events:none; }
  .filter-tabs { display:flex; gap:6px; padding:0 16px 10px; flex-shrink:0; overflow-x:auto; }
  .filter-tabs::-webkit-scrollbar { display:none; }
  .ftab { padding:5px 13px; border-radius:20px; font-size:11px; font-family:var(--font-d); font-weight:700; cursor:pointer; white-space:nowrap; border:2px solid var(--border); color:var(--ink3); background:var(--white); transition:all 0.15s; }
  .ftab.active { background:var(--blue); color:#fff; border-color:var(--blue-d); box-shadow:2px 2px 0 var(--blue-d); }
  .jeep-card { background:var(--white); border:2px solid var(--ink); border-radius:var(--r); padding:12px 14px; cursor:pointer; transition:all 0.15s; flex-shrink:0; box-shadow:3px 3px 0 var(--border); }
  .jeep-card:hover { box-shadow:3px 3px 0 var(--blue); border-color:var(--blue); }
  .jeep-card.selected { border-color:var(--blue); box-shadow:3px 3px 0 var(--blue-d); }
  .pax-bar-track { height:6px; background:var(--bg3); border-radius:3px; overflow:hidden; border:1px solid var(--border); }
  .pax-bar-fill { height:100%; border-radius:3px; transition:width 0.5s ease; }
  .fare-tag { font-size:11px; font-weight:700; color:var(--blue-d); font-family:var(--font-d); background:var(--blue-l); border:1.5px solid var(--blue); border-radius:8px; padding:2px 8px; }
  .map-outer { margin:0 16px 10px; border-radius:var(--r); overflow:hidden; border:2px solid var(--ink); flex-shrink:0; position:relative; box-shadow:3px 3px 0 var(--ink); }
  .eta-ribbon { background:var(--white); padding:10px 16px; display:flex; justify-content:space-between; align-items:center; flex-shrink:0; margin:0 16px 10px; border-radius:var(--r); border:2px solid var(--ink); box-shadow:2px 2px 0 var(--ink); }
  .eta-block { text-align:center; }
  .eta-label { font-size:9px; color:var(--ink3); text-transform:uppercase; letter-spacing:0.8px; font-family:var(--font-d); font-weight:700; }
  .eta-val { font-size:22px; font-weight:800; font-family:var(--font-d); margin-top:1px; }
  .eta-unit { font-size:10px; color:var(--ink3); }
  .eta-divider { width:1px; height:36px; background:var(--border); }
  .alert-strip { background:var(--yellow-l); border:2px solid var(--yellow); border-radius:var(--r-sm); padding:7px 12px; display:flex; align-items:center; gap:8px; flex-shrink:0; margin:0 16px 8px; }
  .alert-txt { font-size:11px; color:var(--yellow-d); font-weight:500; }
  .cards-list { flex:1; overflow-y:auto; padding:0 16px 8px; display:flex; flex-direction:column; gap:8px; }
  .cards-list::-webkit-scrollbar { width:0; }

  /* ── Fare screen ─────────────────────────── */
  .fare-total-box { background:var(--red); border:2px solid var(--red-d); border-radius:var(--r); padding:18px; text-align:center; box-shadow:3px 3px 0 var(--red-d); }
  .fare-total-label { font-size:11px; color:rgba(255,255,255,0.75); text-transform:uppercase; letter-spacing:1px; font-family:var(--font-d); font-weight:700; }
  .fare-total-amt { font-size:44px; font-weight:800; font-family:var(--font-d); color:#fff; }
  .fare-total-sub { font-size:11px; color:rgba(255,255,255,0.6); }
  .fare-row { display:flex; justify-content:space-between; align-items:center; padding:9px 0; border-bottom:1.5px solid var(--bg3); }
  .fare-row:last-child { border-bottom:none; }
  .stop-chip { font-size:11px; background:var(--blue-l); border:1.5px solid var(--blue); border-radius:8px; padding:4px 9px; color:var(--blue-d); font-weight:500; }

  /* ── Driver: unique look (dark header + action-focused) ── */
  .driver-shell { flex:1; display:flex; flex-direction:column; overflow:hidden; background:var(--bg); }
  .driver-topbar { background:var(--ink); color:#fff; padding:12px 18px 14px; flex-shrink:0; }
  .driver-topbar-row { display:flex; align-items:center; justify-content:space-between; }
  .driver-brand { font-family:var(--font-hand); font-size:22px; font-weight:700; color:var(--red); }
  .driver-brand span { color:#fff; }
  .driver-mode-label { font-size:10px; color:#fff; opacity:0.5; text-transform:uppercase; letter-spacing:1.5px; font-family:var(--font-d); }
  .driver-route-pill { background:rgba(255,255,255,0.1); border:1.5px solid rgba(255,255,255,0.2); border-radius:20px; padding:4px 12px; font-size:11px; color:#fff; font-family:var(--font-d); font-weight:700; margin-top:8px; display:inline-block; }
  .driver-live { display:flex; align-items:center; gap:5px; background:rgba(26,171,109,0.2); border:1.5px solid var(--green); border-radius:20px; padding:4px 10px; }
  .driver-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
  .driver-body::-webkit-scrollbar { width:0; }
  .pax-big { font-size:60px; font-weight:800; font-family:var(--font-d); line-height:1; }
  .pbar-track { height:16px; background:var(--bg3); border-radius:8px; border:2px solid var(--ink); overflow:hidden; margin:12px 0 6px; }
  .pbar-fill { height:100%; border-radius:6px; transition:width 0.6s ease, background 0.6s ease; }
  .earn-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .earn-box { border-radius:var(--r-sm); padding:12px; border:2px solid; }
  .earn-val { font-size:20px; font-weight:800; font-family:var(--font-d); }
  .earn-lbl { font-size:9px; color:var(--ink3); margin-top:3px; text-transform:uppercase; letter-spacing:0.5px; font-weight:600; }

  /* ── Driver: load status panel ────────────── */
  .load-buttons { display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; }
  .load-btn { padding:12px 8px; border-radius:var(--r-sm); border:2px solid var(--ink); font-family:var(--font-d); font-size:12px; font-weight:700; cursor:pointer; text-align:center; transition:all 0.15s; background:var(--white); color:var(--ink); }
  .load-btn.sel-empty { background:var(--green-l); border-color:var(--green); color:var(--green-d); box-shadow:2px 2px 0 var(--green-d); }
  .load-btn.sel-half { background:var(--yellow-l); border-color:var(--yellow); color:var(--yellow-d); box-shadow:2px 2px 0 var(--yellow-d); }
  .load-btn.sel-full { background:var(--red-l); border-color:var(--red); color:var(--red-d); box-shadow:2px 2px 0 var(--red-d); }

  /* ── Driver: step / state indicators ─────── */
  .driver-step-badge { display:inline-flex; align-items:center; gap:6px; background:var(--orange-l); border:2px solid var(--orange); border-radius:var(--r); padding:8px 14px; font-size:12px; font-weight:600; color:var(--orange); font-family:var(--font-d); }
  .trip-item { display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1.5px solid var(--bg3); }
  .trip-item:last-child { border-bottom:none; }
  .trip-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; border:2px solid var(--ink); }
  .trip-route { font-size:12px; font-weight:500; }
  .trip-meta { font-size:10px; color:var(--ink3); margin-top:1px; }
  .trip-fare { font-size:13px; font-weight:700; color:var(--green-d); font-family:var(--font-d); }

  /* ── QR Modal ────────────────────────────── */
  .qr-frame { width:140px; height:140px; border:3px solid var(--red); border-radius:14px; margin:0 auto 18px; display:flex; align-items:center; justify-content:center; position:relative; overflow:hidden; background:var(--bg2); }
  .qr-scan-line { position:absolute; left:0; right:0; height:2px; background:var(--red); animation:scan 2s ease-in-out infinite; }
  @keyframes scan { 0%,100%{top:10%} 50%{top:85%} }

  /* ── Stats strip ─────────────────────────── */
  .stats-strip { display:flex; gap:8px; padding:4px 16px 10px; flex-shrink:0; }
  .stat-box { flex:1; background:var(--white); border:2px solid var(--ink); border-radius:var(--r-sm); padding:8px 10px; text-align:center; box-shadow:2px 2px 0 var(--border); }
  .stat-val { font-size:18px; font-weight:800; font-family:var(--font-d); }
  .stat-lbl { font-size:9px; color:var(--ink3); text-transform:uppercase; letter-spacing:0.5px; }
`;

/* ─── SHARED COMPONENTS ──────────────────────────────────── */

function LoadingScreen({ done }: { done: boolean }) {
  const [step, setStep] = useState(0);
  const steps = [
    'Locating your position…',
    'Loading nearby jeepneys…',
    'Fetching live data…',
    'Ready!',
  ];

  useEffect(() => {
    const t = setInterval(
      () => setStep((s) => Math.min(s + 1, steps.length - 1)),
      650
    );
    return () => clearInterval(t);
  }, []);

  return (
    <div className={`loading${done ? ' hidden' : ''}`}>
      <div className="loading-bus" style={{ marginBottom: 0 }}>
        <img
          src={psqlogo}
          alt="jeep"
          style={{ width: 160, height: 160, objectFit: 'contain' }}
        />
      </div>
      <div className="loading-logo">
        Pasadang<span>QC</span>
      </div>
      <div className="loading-tagline">Your Local Jeepney Tracker!</div>
      <div className="loading-bar">
        <div className="loading-bar-fill" />
      </div>
      <div className="loading-step">{steps[step]}</div>
    </div>
  );
}

function MapSVG({ jeeps, selected, onSelect }: { jeeps: Jeep[]; selected: number; onSelect: (id: number) => void }) {
  const pts = [
    { id: 0, cx: 70, cy: 90 },
    { id: 1, cx: 210, cy: 55 },
    { id: 2, cx: 290, cy: 140 },
  ];
  return (
    <div className="map-outer">
      <svg width="100%" viewBox="0 0 358 180" style={{ display: 'block' }}>
        <rect width="358" height="180" fill="#E8F4F0" />
        {[
          [0, 0, 60, 40],
          [100, 0, 60, 40],
          [200, 0, 80, 40],
          [0, 60, 60, 30],
          [100, 60, 60, 30],
          [200, 60, 60, 30],
          [0, 120, 60, 60],
          [100, 120, 60, 60],
          [200, 120, 80, 60],
        ].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} fill="#D4E8E0" />
        ))}
        {[
          [60, 0, 40, 180],
          [160, 0, 40, 180],
          [280, 0, 40, 180],
        ].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} fill="#F0F0EC" />
        ))}
        {[
          [0, 40, 358, 20],
          [0, 90, 358, 20],
          [0, 140, 358, 20],
        ].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} fill="#F0F0EC" />
        ))}
        <line
          x1="80"
          y1="0"
          x2="80"
          y2="180"
          stroke="#C8C6BC"
          strokeWidth="1"
          strokeDasharray="6,5"
        />
        <line
          x1="180"
          y1="0"
          x2="180"
          y2="180"
          stroke="#C8C6BC"
          strokeWidth="1"
          strokeDasharray="6,5"
        />
        <line
          x1="0"
          y1="50"
          x2="358"
          y2="50"
          stroke="#C8C6BC"
          strokeWidth="1"
          strokeDasharray="6,5"
        />
        <line
          x1="0"
          y1="100"
          x2="358"
          y2="100"
          stroke="#C8C6BC"
          strokeWidth="1"
          strokeDasharray="6,5"
        />
        <text x="6" y="38" fill="#9BBFB0" fontSize="7" fontFamily="monospace">
          ESPAÑA
        </text>
        <text x="6" y="88" fill="#9BBFB0" fontSize="7" fontFamily="monospace">
          AURORA
        </text>
        <text x="64" y="12" fill="#9BBFB0" fontSize="7" fontFamily="monospace">
          KATIPUNAN
        </text>
        <text x="164" y="12" fill="#9BBFB0" fontSize="7" fontFamily="monospace">
          EDSA
        </text>
        <polyline
          points="70,90 155,100 210,55"
          stroke="#2563EB"
          strokeWidth="2.5"
          fill="none"
          strokeDasharray="5,4"
          opacity="0.7"
        />
        <circle cx="155" cy="100" r="13" fill="rgba(37,99,235,0.12)" />
        <circle
          cx="155"
          cy="100"
          r="7"
          fill="#2563EB"
          stroke="#fff"
          strokeWidth="2"
        />
        <circle cx="155" cy="100" r="3" fill="#fff" />
        {pts.map((p) => {
          const j = jeeps[p.id];
          const col = STATUS_COLOR[j.status];
          const sel = selected === p.id;
          return (
            <g
              key={p.id}
              onClick={() => onSelect(p.id)}
              style={{ cursor: 'pointer' }}
            >
              <circle
                cx={p.cx}
                cy={p.cy}
                r={sel ? 18 : 14}
                fill={col}
                opacity="0.2"
              />
              <circle
                cx={p.cx}
                cy={p.cy}
                r={sel ? 13 : 10}
                fill={col}
                stroke="#1a1a2e"
                strokeWidth={sel ? 2.5 : 1.5}
              />
              <image
                href={psqlogo}
                x={p.cx - 10}
                y={p.cy - 10}
                width="20"
                height="20"
              />
              {sel && (
                <circle
                  cx={p.cx}
                  cy={p.cy}
                  r={19}
                  fill="none"
                  stroke={col}
                  strokeWidth="2"
                  strokeDasharray="4,3"
                />
              )}
            </g>
          );
        })}
        <rect x="140" y="107" width="30" height="11" rx="5" fill="#2563EB" />
        <text
          x="155"
          y="115"
          textAnchor="middle"
          fill="#fff"
          fontSize="7"
          fontFamily="sans-serif"
          fontWeight="bold"
        >
          YOU
        </text>
      </svg>
    </div>
  );
}

/* ─── AUTH SCREEN ────────────────────────────────────────── */
function AuthScreen({ onLogin }: { onLogin: (user: User) => void }) {
  const [authTab, setAuthTab] = useState('login');
  const [role, setRole] = useState<'commuter' | 'driver'>('commuter');
  const [form, setForm] = useState<AuthForm>({
    name: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [err, setErr] = useState('');

  const MOCK_USERS: User[] = [
    {
      name: 'Juan dela Cruz',
      email: 'juan@email.com',
      password: '1234',
      role: 'commuter',
    },
    {
      name: 'Manong Romy',
      email: 'romy@driver.com',
      password: '1234',
      role: 'driver',
    },
  ];

  const upd = (k: keyof AuthForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleLogin = () => {
    setErr('');
    const u = MOCK_USERS.find(
      (u) => u.email === form.email && u.password === form.password
    );
    if (!u) {
      setErr('Invalid email or password.');
      return;
    }
    onLogin(u);
  };

  const handleRegister = () => {
    setErr('');
    if (!form.name.trim()) {
      setErr('Please enter your full name.');
      return;
    }
    if (!form.email.includes('@')) {
      setErr('Please enter a valid email.');
      return;
    }
    if (form.password.length < 4) {
      setErr('Password must be at least 4 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setErr('Passwords do not match.');
      return;
    }
    onLogin({ name: form.name, email: form.email, role });
  };

  return (
    <div className="auth-screen">
      <div className="auth-logo-area">
        <img
          src={psqlogo}
          alt="Pasadang QC logo"
          style={{
            width: 170,
            height: 170,
            objectFit: 'contain',
            marginBottom: 6,
          }}
        />
        <div className="auth-logo">
          Pasadang<span>QC</span>
        </div>
        <div className="auth-tagline">Your Local Jeepney Tracker!</div>
      </div>

      <div className="auth-tabs">
        <button
          className={`auth-tab${authTab === 'login' ? ' active' : ''}`}
          onClick={() => {
            setAuthTab('login');
            setErr('');
          }}
        >
          Log In
        </button>
        <button
          className={`auth-tab${authTab === 'register' ? ' active' : ''}`}
          onClick={() => {
            setAuthTab('register');
            setErr('');
          }}
        >
          Create Account
        </button>
      </div>

      {err && <div className="auth-err">⚠️ {err}</div>}

      {authTab === 'register' && (
        <>
          <div className="field-label">I AM A</div>
          <div className="role-selector" style={{ marginBottom: 16 }}>
            <div
              className={`role-opt${role === 'commuter' ? ' selected-c' : ''}`}
              onClick={() => setRole('commuter')}
            >
              <span className="role-emoji">🚌</span>
              <span className="role-name">Commuter</span>
            </div>
            <div
              className={`role-opt${role === 'driver' ? ' selected-d' : ''}`}
              onClick={() => setRole('driver')}
            >
              <span className="role-emoji">🧑‍✈️</span>
              <span className="role-name">Driver</span>
            </div>
          </div>
          <div className="field-label">FULL NAME</div>
          <input
            className="field-input"
            placeholder="e.g. Juan dela Cruz"
            value={form.name}
            onChange={(e) => upd('name', e.target.value)}
          />
        </>
      )}

      <div className="field-label">EMAIL</div>
      <input
        className="field-input"
        type="email"
        placeholder="yourname@email.com"
        value={form.email}
        onChange={(e) => upd('email', e.target.value)}
      />
      <div className="field-label">PASSWORD</div>
      <input
        className="field-input"
        type="password"
        placeholder="••••••••"
        value={form.password}
        onChange={(e) => upd('password', e.target.value)}
      />

      {authTab === 'register' && (
        <>
          <div className="field-label">CONFIRM PASSWORD</div>
          <input
            className="field-input"
            type="password"
            placeholder="••••••••"
            value={form.confirm}
            onChange={(e) => upd('confirm', e.target.value)}
          />
        </>
      )}

      {authTab === 'login' ? (
        <button className="btn-primary" onClick={handleLogin}>
          Log In
        </button>
      ) : (
        <button className="btn-primary btn-green" onClick={handleRegister}>
          Create Account
        </button>
      )}

      {authTab === 'login' && (
        <div
          style={{
            textAlign: 'center',
            marginTop: 14,
            fontSize: 11,
            color: 'var(--ink3)',
          }}
        >
          Try: <strong>juan@email.com</strong> / <strong>1234</strong>{' '}
          (commuter)
          <br />
          or <strong>romy@driver.com</strong> / <strong>1234</strong> (driver)
        </div>
      )}
    </div>
  );
}

/* ─── PROFILE SCREEN ─────────────────────────────────────── */
function ProfileScreen({ user, onLogout }: { user: User; onLogout: () => void }) {
  const history = [
    {
      route: 'Cubao → Quiapo',
      date: 'Today, 2:14 PM',
      fare: '₱26',
      col: '#1aab6d',
    },
    {
      route: 'Katipunan → Cubao',
      date: 'Today, 12:00 PM',
      fare: '₱13',
      col: '#2563EB',
    },
    {
      route: 'Cubao → SM Manila',
      date: 'Yesterday, 8:30 AM',
      fare: '₱20',
      col: '#F5C518',
    },
    {
      route: 'Monumento → Divisoria',
      date: 'Mon, 5:15 PM',
      fare: '₱22',
      col: '#E63B2E',
    },
  ];
  const isDriver = user.role === 'driver';
  return (
    <div className="scroll-body">
      <div
        className="card"
        style={{ display: 'flex', alignItems: 'center', gap: 14 }}
      >
        <div className="profile-avatar">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="profile-name">{user.name}</div>
          <div style={{ fontSize: 11, color: 'var(--ink3)', marginBottom: 6 }}>
            {user.email}
          </div>
          <span
            className={`profile-role-badge ${
              isDriver ? 'badge-driver' : 'badge-commuter'
            }`}
          >
            {isDriver ? '🧑‍✈️ Driver' : '🚌 Commuter'}
          </span>
        </div>
      </div>

      {isDriver ? (
        <div className="card">
          <div className="card-label">Driver Stats</div>
          <div className="earn-grid">
            <div
              className="earn-box"
              style={{
                background: 'var(--yellow-l)',
                borderColor: 'var(--yellow)',
              }}
            >
              <div className="earn-val">₱847</div>
              <div className="earn-lbl">Today's Earnings</div>
            </div>
            <div
              className="earn-box"
              style={{
                background: 'var(--blue-l)',
                borderColor: 'var(--blue)',
              }}
            >
              <div className="earn-val">23</div>
              <div className="earn-lbl">Trips Today</div>
            </div>
            <div
              className="earn-box"
              style={{
                background: 'var(--green-l)',
                borderColor: 'var(--green)',
              }}
            >
              <div className="earn-val">42.1 km</div>
              <div className="earn-lbl">Distance</div>
            </div>
            <div
              className="earn-box"
              style={{ background: 'var(--red-l)', borderColor: 'var(--red)' }}
            >
              <div className="earn-val">4.8 ⭐</div>
              <div className="earn-lbl">Rating</div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="stats-strip" style={{ padding: 0, marginTop: 0 }}>
            <div className="stat-box">
              <div className="stat-val">48</div>
              <div className="stat-lbl">Rides</div>
            </div>
            <div className="stat-box">
              <div className="stat-val">₱960</div>
              <div className="stat-lbl">Spent</div>
            </div>
            <div className="stat-box">
              <div className="stat-val">12.5 km</div>
              <div className="stat-lbl">Total dist.</div>
            </div>
          </div>
          <div className="card">
            <div className="card-label">Ride History</div>
            {history.map((h, i) => (
              <div key={i} className="history-item">
                <div className="history-dot" style={{ background: h.col }} />
                <div style={{ flex: 1 }}>
                  <div className="history-route">{h.route}</div>
                  <div className="history-meta">{h.date}</div>
                </div>
                <span className="fare-tag">{h.fare}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <button className="logout-btn" onClick={onLogout}>
        🚪 Log Out
      </button>
    </div>
  );
}

/* ─── FARE SCREEN ────────────────────────────────────────── */
function FareScreen() {
  const [km, setKm] = useState(5);
  const [route, setRoute] = useState(ROUTES_LIST[0]);
  const regular = calcFare(km);
  const disc = Math.ceil(regular * 0.8);
  return (
    <div className="scroll-body">
      <div className="card">
        <div className="card-label">Select Route</div>
        <select
          className="field-select"
          value={route}
          onChange={(e) => setRoute(e.target.value)}
        >
          {ROUTES_LIST.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <div className="card-label" style={{ marginTop: 4 }}>
          Distance: {km} km
        </div>
        <input
          type="range"
          style={{ width: '100%', margin: '8px 0', accentColor: 'var(--blue)' }}
          min="1"
          max="25"
          value={km}
          step="0.5"
          onChange={(e) => setKm(parseFloat(e.target.value))}
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10,
            color: 'var(--ink3)',
          }}
        >
          <span>1 km</span>
          <span>25 km</span>
        </div>
      </div>

      <div className="fare-total-box">
        <div className="fare-total-label">Regular Fare</div>
        <div className="fare-total-amt">₱{regular}</div>
        <div className="fare-total-sub">
          {km} km · Base ₱{BASE_FARE} + ₱{KM_RATE}/km after 4 km
        </div>
      </div>

      <div className="card">
        <div className="card-label">Discounted Fares (20% off)</div>
        {([
          ['🎓 Student / Youth', 'var(--blue)', disc],
          ['🧓 Senior Citizen', 'var(--green)', disc],
          ['♿ PWD', 'var(--red)', disc],
        ] as [string, string, number][]).map(([type, col, amt]) => (
          <div key={type} className="fare-row">
            <span style={{ fontSize: 13 }}>{type}</span>
            <span
              style={{
                fontSize: 16,
                fontWeight: 800,
                fontFamily: 'var(--font-d)',
                color: col,
              }}
            >
              ₱{amt}
            </span>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-label">Route Stops</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(STOPS[route] || []).map((s, i, arr) => (
            <span key={i} className="stop-chip">
              {i === 0 ? '📍 ' : i === arr.length - 1 ? '🏁 ' : ''}
              {s}
            </span>
          ))}
        </div>
      </div>
      <div style={{ fontSize: 10, color: 'var(--ink3)', textAlign: 'center' }}>
        Based on LTFRB fare matrix. Rates may vary.
      </div>
    </div>
  );
}

/* ─── COMMUTER SCREEN ────────────────────────────────────── */
function CommuterScreen({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [navTab, setNavTab] = useState('Home');
  const [selected, setSelected] = useState(0);
  const [filterTab, setFilterTab] = useState('All');
  const [search, setSearch] = useState('');
  const [time, setTime] = useState(new Date());
  const [jeeps, setJeeps] = useState(INIT_JEEPS);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setInterval(() => {
      setJeeps((prev) =>
        prev.map((j) => {
          const np = Math.max(
            0,
            Math.min(j.seats, j.pax + (Math.random() > 0.5 ? 1 : -1))
          );
          return {
            ...j,
            eta: Math.max(1, j.eta + (Math.random() > 0.5 ? 1 : -1)),
            pax: np,
            status:
              np >= j.seats ? 'full' : np >= j.seats - 3 ? 'near' : 'available',
          };
        })
      );
    }, 3000);
    return () => clearInterval(t);
  }, []);

  const hhmm = time.toLocaleTimeString('en-PH', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const PILL = { available: 'pill-av', near: 'pill-near', full: 'pill-full' };
  const SLABEL = { available: 'Available', near: '3 seats left', full: 'Full' };

  const filtered = jeeps.filter((j) => {
    if (filterTab !== 'All' && j.status !== filterTab.toLowerCase())
      return false;
    if (search && !j.route.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  const sel =
    filtered.find((j) => j.id === selected) ??
    filtered[0] ??
    jeeps[Math.min(selected, jeeps.length - 1)];

  const NavBar = () => (
    <div className="bottom-nav">
      {[
        ['🏠', 'Home'],
        ['🗺️', 'Routes'],
        ['💳', 'Fare'],
        ['👤', 'Profile'],
      ].map(([icon, lbl]) => (
        <div
          key={lbl}
          className={`nav-item${navTab === lbl ? ' active' : ''}`}
          onClick={() => setNavTab(lbl)}
        >
          <div className="nav-icon">{icon}</div>
          <div className="nav-lbl">{lbl}</div>
        </div>
      ))}
    </div>
  );

  if (navTab === 'Fare')
    return (
      <div className="screen">
        <div className="header">
          <div>
            <div className="header-logo">
              Pasadang<span>QC</span>
            </div>
            <div className="header-sub">Fare Calculator</div>
          </div>
          <div className="live-badge">
            <div className="live-dot" />
            <span className="live-txt">LIVE</span>
          </div>
        </div>
        <FareScreen />
        <NavBar />
      </div>
    );

  if (navTab === 'Profile')
    return (
      <div className="screen">
        <div className="header">
          <div>
            <div className="header-logo">
              Pasadang<span>QC</span>
            </div>
            <div className="header-sub">My Profile</div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--ink3)' }}>{hhmm}</div>
        </div>
        <ProfileScreen user={user} onLogout={onLogout} />
        <NavBar />
      </div>
    );

  if (navTab === 'Routes')
    return (
      <div className="screen">
        <div className="header">
          <div>
            <div className="header-logo">
              Pasadang<span>QC</span>
            </div>
            <div className="header-sub">All Routes</div>
          </div>
          <div className="live-badge">
            <div className="live-dot" />
            <span className="live-txt">LIVE</span>
          </div>
        </div>
        <div className="scroll-body">
          {ROUTES_LIST.map((r, i) => (
            <div key={i} className="card">
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>
                🚐 {r}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {(STOPS[r] || []).map((s, si, arr) => (
                  <span key={si} className="stop-chip" style={{ fontSize: 10 }}>
                    {si === 0 ? '📍 ' : si === arr.length - 1 ? '🏁 ' : ''}
                    {s}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: 8, fontSize: 11, color: 'var(--ink3)' }}>
                Base fare: ₱{BASE_FARE} · +₱{KM_RATE}/km after 4km
              </div>
            </div>
          ))}
        </div>
        <NavBar />
      </div>
    );

  // Home screen
  return (
    <div className="screen">
      <div className="header">
        <div>
          <div className="header-logo">
            Pasadang<span>QC</span>
          </div>
          <div className="header-sub">
            Hi, {user.name.split(' ')[0]}!
          </div>
        </div>
        <div className="live-badge">
          <div className="live-dot" />
          <span className="live-txt">LIVE</span>
        </div>
      </div>

      <div className="alert-strip">
        <span style={{ fontSize: 14 }}>⚠️</span>
        <span className="alert-txt">
          Heavy traffic on EDSA · Expect +3 min delays
        </span>
      </div>

      <div className="search-wrap">
        <span className="search-icon">🔍</span>
        <input
          className="search"
          placeholder="Search routes, stops…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="filter-tabs">
        {['All', 'Available', 'Near', 'Full'].map((t) => (
          <div
            key={t}
            className={`ftab${filterTab === t ? ' active' : ''}`}
            onClick={() => setFilterTab(t)}
          >
            {t}
          </div>
        ))}
      </div>

      <MapSVG jeeps={jeeps} selected={selected} onSelect={setSelected} />

      <div className="eta-ribbon">
        <div className="eta-block">
          <div className="eta-label">Next ETA</div>
          <div className="eta-val" style={{ color: STATUS_COLOR[sel.status] }}>
            {sel.eta} <span className="eta-unit">min</span>
          </div>
        </div>
        <div className="eta-divider" />
        <div className="eta-block">
          <div className="eta-label">Seats Left</div>
          <div className="eta-val">{sel.seats - sel.pax}</div>
        </div>
        <div className="eta-divider" />
        <div className="eta-block">
          <div className="eta-label">Est. Fare</div>
          <div className="eta-val" style={{ color: 'var(--blue)' }}>
            ₱{calcFare(5)}
          </div>
        </div>
      </div>

      <div className="section-label">Nearby Jeepneys · {hhmm}</div>
      <div className="cards-list">
        {filtered.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              color: 'var(--ink3)',
              padding: '20px 0',
              fontSize: 13,
            }}
          >
            No jeepneys match your filter
          </div>
        )}
        {filtered.map((j) => {
          const pct = Math.round((j.pax / j.seats) * 100);
          const col = STATUS_COLOR[j.status];
          return (
            <div
              key={j.id}
              className={`jeep-card${selected === j.id ? ' selected' : ''}`}
              onClick={() => setSelected(j.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    border: '2px solid var(--ink)',
                    background:
                      j.status === 'available'
                        ? 'var(--green-l)'
                        : j.status === 'near'
                        ? 'var(--yellow-l)'
                        : 'var(--red-l)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    flexShrink: 0,
                    position: 'relative',
                  }}
                >
                  <img
                    src={psqlogo}
                    alt="jeep"
                    style={{ width: 20, height: 20, objectFit: 'contain' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -3,
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: col,
                      border: '2px solid var(--white)',
                    }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{j.route}</div>
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--ink3)',
                      marginTop: 2,
                      fontFamily: 'var(--font-d)',
                    }}
                  >
                    {j.plate} · {j.dist} away
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      fontFamily: 'var(--font-d)',
                      color: col,
                    }}
                  >
                    {j.eta}
                  </div>
                  <div style={{ fontSize: 9, color: 'var(--ink3)' }}>
                    min away
                  </div>
                  <span
                    className={`pill ${PILL[j.status]}`}
                    style={{ marginTop: 4, display: 'inline-block' }}
                  >
                    {SLABEL[j.status]}
                  </span>
                </div>
              </div>
              <div
                style={{
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1.5px solid var(--bg3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ flex: 1, marginRight: 12 }}>
                  <div
                    style={{
                      fontSize: 9,
                      color: 'var(--ink3)',
                      marginBottom: 4,
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>
                      Passengers: {j.pax}/{j.seats}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="pax-bar-track">
                    <div
                      className="pax-bar-fill"
                      style={{ width: `${pct}%`, background: col }}
                    />
                  </div>
                </div>
                <span className="fare-tag">₱{calcFare(5)}</span>
              </div>
            </div>
          );
        })}
      </div>
      <NavBar />
    </div>
  );
}

/* ─── DRIVER SCREEN (flowchart-based) ───────────────────── */
/*
  States: setup → idle → driving → endTrip
  setup: first-time? yes→QR scan→input details, no→auto-connect
  driving: select route → select load (mostly empty / half / almost full) → repeat → reverse → turn off
*/
function QRModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: (form: JeepForm) => void }) {
  const [step, setStep] = useState('scan');
  const [form, setForm] = useState<JeepForm>({ plate: '', route: '', name: '' });
  const qrCells = useMemo(() =>
    Array.from({ length: 7 }, (_, r) =>
      Array.from({ length: 7 }, (_, c) => {
        const corner = (r < 3 && c < 3) || (r < 3 && c > 3) || (r > 3 && c < 3);
        return corner || Math.random() > 0.5;
      })
    )
  , []);
  const handleConfirm = () => {
    if (form.plate && form.route && form.name) {
      onConfirm(form);
    }
  };
  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal">
        <div className="modal-handle" />
        {step === 'scan' && (
          <>
            <div className="modal-title">Scan QR Code</div>
            <div className="modal-sub">
              Point at the QR sticker on your jeepney unit
            </div>
            <div className="qr-frame">
              <svg width="110" height="110" viewBox="0 0 110 110">
                {qrCells.map((row, r) =>
                  row.map((filled, c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={c * 14 + 7}
                      y={r * 14 + 7}
                      width="11"
                      height="11"
                      rx="2"
                      fill={filled ? '#E63B2E' : 'transparent'}
                    />
                  ))
                )}
                <rect
                  x="7"
                  y="7"
                  width="35"
                  height="35"
                  rx="5"
                  fill="none"
                  stroke="#E63B2E"
                  strokeWidth="2"
                />
                <rect
                  x="68"
                  y="7"
                  width="35"
                  height="35"
                  rx="5"
                  fill="none"
                  stroke="#E63B2E"
                  strokeWidth="2"
                />
                <rect
                  x="7"
                  y="68"
                  width="35"
                  height="35"
                  rx="5"
                  fill="none"
                  stroke="#E63B2E"
                  strokeWidth="2"
                />
              </svg>
              <div className="qr-scan-line" />
            </div>
            <button className="btn-primary" onClick={() => setStep('form')}>
              QR Detected — Continue
            </button>
            <button className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
          </>
        )}
        {step === 'form' && (
          <>
            <div className="modal-title">Register Jeepney</div>
            <div className="modal-sub">
              Fill in details to start broadcasting
            </div>
            <div className="field-label">PLATE NUMBER</div>
            <input
              className="field-input"
              placeholder="e.g. ABC 1234"
              value={form.plate}
              onChange={(e) => setForm({ ...form, plate: e.target.value })}
            />
            <div className="field-label">DRIVER NAME</div>
            <input
              className="field-input"
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <div className="field-label">ROUTE</div>
            <select
              className="field-select"
              value={form.route}
              onChange={(e) => setForm({ ...form, route: e.target.value })}
            >
              <option value="">Select route…</option>
              {ROUTES_LIST.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <button
              className="btn-primary"
              onClick={handleConfirm}
              style={{
                opacity: form.plate && form.name && form.route ? 1 : 0.5,
              }}
            >
              Register & Start Broadcasting
            </button>
            <button className="btn-ghost" onClick={() => setStep('scan')}>
              Back
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function DriverScreen({ user }: { user: User }) {
  // flowchart states: 'setup' | 'active' | 'off'
  const [driverState, setDriverState] = useState('setup'); // first visit shows setup
  const [, setIsFirstTime] = useState<boolean | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [jeepInfo, setJeepInfo] = useState<JeepForm | null>(null);
  const [selectedRoute, setSelectedRoute] = useState('');
  const [loadStatus, setLoadStatus] = useState<'empty' | 'half' | 'full' | null>(null);
  const [gps, setGps] = useState(true);
  const [accepting, setAccepting] = useState(true);
  const [pax, setPax] = useState(0);
  const [earnings, setEarnings] = useState(0);
  const [trips, setTrips] = useState(0);
  const [tripLog, setTripLog] = useState<TripLogEntry[]>([]);
  const [reversed, setReversed] = useState(false);
  const [time, setTime] = useState(new Date());
  const SEATS = 16;
  const pct = Math.round((pax / SEATS) * 100);
  const barCol = pct >= 100 ? '#E63B2E' : pct >= 75 ? '#F5C518' : '#1aab6d';
  const hhmm = (t: Date) =>
    t.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (driverState !== 'active') return;
    const t = setInterval(() => {
      setPax((p) => {
        const n = p + (Math.random() > 0.45 ? 1 : -1);
        if (n >= SEATS) {
          const route = jeepInfo?.route || selectedRoute || ROUTES_LIST[0];
          const fare = `₱${calcFare(Math.floor(Math.random() * 10 + 4))}`;
          const currentPct = Math.round((p / SEATS) * 100);
          const col = currentPct >= 100 ? '#E63B2E' : currentPct >= 75 ? '#F5C518' : '#1aab6d';
          setEarnings((e) => e + parseInt(fare.replace('₱', '')));
          setTrips((tr) => tr + 1);
          setTripLog((l) => [
            { route, time: hhmm(new Date()), fare, col },
            ...l.slice(0, 4),
          ]);
          return 4;
        }
        return Math.max(0, n);
      });
    }, 2800);
    return () => clearInterval(t);
  }, [driverState, jeepInfo, selectedRoute]);

  const handleQRConfirm = (form: JeepForm) => {
    setJeepInfo(form);
    setShowQR(false);
    setSelectedRoute(form.route);
    setDriverState('active');
  };

  const handleEndShift = () => {
    setDriverState('off');
  };

  const activeRoute = jeepInfo?.route || selectedRoute;

  /* ── SETUP SCREEN ── */
  if (driverState === 'setup')
    return (
      <div className="driver-shell">
        <div className="driver-topbar">
          <div className="driver-topbar-row">
            <div>
              <div className="driver-mode-label">Driver Mode</div>
              <div className="driver-brand">
                Pasadang<span>QC</span>
              </div>
            </div>
            <div className="driver-live">
              <div className="live-dot" />
              <span className="live-txt" style={{ color: '#fff' }}>
                SETUP
              </span>
            </div>
          </div>
        </div>
        <div className="driver-body">
          <div style={{ textAlign: 'center', padding: '20px 0 10px' }}>
            <div style={{ fontSize: 52, marginBottom: 10 }}>🚐</div>
            <div
              style={{
                fontFamily: 'var(--font-hand)',
                fontSize: 26,
                fontWeight: 700,
                color: 'var(--ink)',
              }}
            >
              Welcome, {user.name.split(' ')[0]}!
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 4 }}>
              Is this your first time using the tracker?
            </div>
          </div>
          <button
            className="btn-primary btn-green"
            style={{ marginTop: 8 }}
            onClick={() => {
              setIsFirstTime(true);
              setShowQR(true);
            }}
          >
            ✅ Yes — Scan QR & Register
          </button>
          <button
            className="btn-primary"
            style={{ marginTop: 8 }}
            onClick={() => {
              setIsFirstTime(false);
              setJeepInfo({
                plate: 'ABC 1234',
                route: ROUTES_LIST[0],
                name: user.name,
              });
              setSelectedRoute(ROUTES_LIST[0]);
              setDriverState('active');
            }}
          >
            🔄 No — Auto-connect to Pasadang QC App
          </button>
          {showQR && (
            <QRModal
              onClose={() => setShowQR(false)}
              onConfirm={handleQRConfirm}
            />
          )}
        </div>
      </div>
    );

  /* ── OFF SCREEN ── */
  if (driverState === 'off')
    return (
      <div className="driver-shell">
        <div className="driver-topbar">
          <div className="driver-topbar-row">
            <div>
              <div className="driver-mode-label">Driver Mode</div>
              <div className="driver-brand">
                Pasadang<span>QC</span>
              </div>
            </div>
          </div>
        </div>
        <div
          className="driver-body"
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 52 }}>🌙</div>
          <div
            style={{
              fontFamily: 'var(--font-hand)',
              fontSize: 28,
              fontWeight: 700,
              color: 'var(--ink)',
              margin: '12px 0 6px',
            }}
          >
            Shift Ended
          </div>
          <div
            style={{
              fontSize: 13,
              color: 'var(--ink3)',
              lineHeight: 1.6,
              marginBottom: 24,
            }}
          >
            Great work today, {user.name.split(' ')[0]}!<br />
            You completed <strong>{trips} trips</strong> and earned{' '}
            <strong>₱{earnings}</strong>.
          </div>
          <div className="earn-grid" style={{ width: '100%' }}>
            <div
              className="earn-box"
              style={{
                background: 'var(--yellow-l)',
                borderColor: 'var(--yellow)',
              }}
            >
              <div className="earn-val">₱{earnings}</div>
              <div className="earn-lbl">Total Earned</div>
            </div>
            <div
              className="earn-box"
              style={{
                background: 'var(--blue-l)',
                borderColor: 'var(--blue)',
              }}
            >
              <div className="earn-val">{trips}</div>
              <div className="earn-lbl">Trips</div>
            </div>
          </div>
          <button
            className="btn-primary"
            style={{ marginTop: 20, width: '100%' }}
            onClick={() => {
              setDriverState('setup');
              setTrips(0);
              setEarnings(0);
              setTripLog([]);
              setPax(0);
              setJeepInfo(null);
            }}
          >
            🔄 Start New Shift
          </button>
        </div>
      </div>
    );

  /* ── ACTIVE DRIVING SCREEN ── */
  return (
    <div className="driver-shell">
      <div className="driver-topbar">
        <div className="driver-topbar-row">
          <div>
            <div className="driver-mode-label">Driver Mode · {hhmm(time)}</div>
            <div className="driver-brand">
              Pasadang<span>QC</span>
            </div>
          </div>
          <div className="driver-live">
            <div className="live-dot" />
            <span className="live-txt" style={{ color: '#fff' }}>
              LIVE
            </span>
          </div>
        </div>
        {activeRoute && (
          <div className="driver-route-pill">
            {reversed ? '↩️ ' : '🛣️ '}
            {reversed
              ? activeRoute.split('–').reverse().join('–').trim()
              : activeRoute}
          </div>
        )}
      </div>

      <div className="driver-body">
        {/* Route selector (only shown if not set via QR) */}
        {!jeepInfo && (
          <div className="card">
            <div className="card-label">Select Your Route</div>
            <select
              className="field-select"
              style={{ marginBottom: 0 }}
              value={selectedRoute}
              onChange={(e) => setSelectedRoute(e.target.value)}
            >
              <option value="">Choose route…</option>
              {ROUTES_LIST.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
        )}

        {/* Passenger Load */}
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <div className="card-label">Passenger Load</div>
            <div
              style={{
                fontSize: 10,
                color: 'var(--ink3)',
                fontFamily: 'var(--font-d)',
                fontWeight: 700,
              }}
            >
              {jeepInfo?.plate || '—'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <div className="pax-big" style={{ color: barCol }}>
              {pax}
            </div>
            <div style={{ fontSize: 15, color: 'var(--ink3)' }}>
              / {SEATS} passengers
            </div>
          </div>
          <div className="pbar-track">
            <div
              className="pbar-fill"
              style={{ width: `${pct}%`, background: barCol }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'var(--ink3)',
            }}
          >
            <span>{pct}% full</span>
            <span>{SEATS - pax} seats left</span>
          </div>
        </div>

        {/* Load Status (flowchart: select mostly empty / half / almost full) */}
        <div className="card">
          <div className="card-label">Report Load Status</div>
          <div className="load-buttons">
            <button
              className={`load-btn${
                loadStatus === 'empty' ? ' sel-empty' : ''
              }`}
              onClick={() => setLoadStatus('empty')}
            >
              <div style={{ fontSize: 18, marginBottom: 4 }}>🟢</div>
              Mostly Empty
            </button>
            <button
              className={`load-btn${loadStatus === 'half' ? ' sel-half' : ''}`}
              onClick={() => setLoadStatus('half')}
            >
              <div style={{ fontSize: 18, marginBottom: 4 }}>🟡</div>
              Half Full
            </button>
            <button
              className={`load-btn${loadStatus === 'full' ? ' sel-full' : ''}`}
              onClick={() => setLoadStatus('full')}
            >
              <div style={{ fontSize: 18, marginBottom: 4 }}>🔴</div>
              Almost Full
            </button>
          </div>
          {loadStatus && (
            <div
              style={{
                marginTop: 10,
                fontSize: 11,
                color: 'var(--ink3)',
                textAlign: 'center',
              }}
            >
              {loadStatus === 'empty'
                ? '🟢 Commuters can see you as Available'
                : loadStatus === 'half'
                ? '🟡 Shown as 3 seats left'
                : '🔴 Shown as Full to commuters'}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="card">
          <div className="card-label">Controls</div>
          <div className="switch-row">
            <span style={{ fontSize: 13, fontWeight: 500 }}>
              Broadcasting GPS Location
            </span>
            <button
              className={`sw${gps ? ' on' : ' off'}`}
              onClick={() => setGps((g) => !g)}
            >
              <div className={`sw-dot${gps ? ' on' : ' off'}`} />
            </button>
          </div>
          <div className="switch-row">
            <span style={{ fontSize: 13, fontWeight: 500 }}>
              Accepting Passengers
            </span>
            <button
              className={`sw${accepting ? ' on' : ' off'}`}
              onClick={() => setAccepting((a) => !a)}
            >
              <div className={`sw-dot${accepting ? ' on' : ' off'}`} />
            </button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--ink3)', marginTop: 4 }}>
            {gps ? '🟢 Visible to commuters' : '🔴 Hidden'} ·{' '}
            {accepting ? '✅ Accepting' : '⛔ Not accepting'}
          </div>
        </div>

        {/* Earnings */}
        <div className="earn-grid">
          <div
            className="earn-box"
            style={{
              background: 'var(--yellow-l)',
              borderColor: 'var(--yellow)',
            }}
          >
            <div className="earn-val">₱{earnings}</div>
            <div className="earn-lbl">Today's Earnings</div>
          </div>
          <div
            className="earn-box"
            style={{ background: 'var(--blue-l)', borderColor: 'var(--blue)' }}
          >
            <div className="earn-val">{trips}</div>
            <div className="earn-lbl">Trips</div>
          </div>
        </div>

        {/* Trip Log */}
        {tripLog.length > 0 && (
          <div className="card">
            <div className="card-label">Recent Trips</div>
            {tripLog.map((t, i) => (
              <div key={i} className="trip-item">
                <div className="trip-dot" style={{ background: t.col }} />
                <div style={{ flex: 1 }}>
                  <div className="trip-route">{t.route}</div>
                  <div className="trip-meta">{t.time}</div>
                </div>
                <div className="trip-fare">{t.fare}</div>
              </div>
            ))}
          </div>
        )}

        {/* Reverse Route / End Shift — following the flowchart */}
        <div
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          <div className="card-label">End of Route</div>
          <button
            className={`btn-primary${reversed ? ' btn-green' : ''}`}
            style={{
              background: reversed ? 'var(--green)' : 'var(--blue)',
              borderColor: reversed ? 'var(--green-d)' : 'var(--blue-d)',
            }}
            onClick={() => setReversed((r) => !r)}
          >
            {reversed
              ? '↩️ Now on Reverse Route — Tap to Reset'
              : '↩️ Reverse Route'}
          </button>
          <button className="btn-primary btn-red" onClick={handleEndShift}>
            🔴 Turn Off / End Shift
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── ROOT APP ───────────────────────────────────────────── */
export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState('commuter');
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 2900);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const hhmm = time.toLocaleTimeString('en-PH', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleLogin = (u: User) => {
    setUser(u);
    setMode(u.role === 'driver' ? 'driver' : 'commuter');
  };
  const handleLogout = () => setUser(null);

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <div className="phone">
          <LoadingScreen done={loaded} />
          <div className="status-bar">
            <span className="status-time">{hhmm}</span>
            <span className="status-icons">📶 🔋</span>
          </div>

          {!user ? (
            <div className="screen">
              <AuthScreen onLogin={handleLogin} />
            </div>
          ) : (
            <>
              <div className="mode-toggle">
                <button
                  className={`mode-btn${
                    mode === 'commuter' ? ' active-c' : ''
                  }`}
                  onClick={() => setMode('commuter')}
                >
                  🚌 Commuter
                </button>
                <button
                  className={`mode-btn${mode === 'driver' ? ' active-d' : ''}`}
                  onClick={() => setMode('driver')}
                >
                  🧑‍✈️ Driver
                </button>
              </div>
              {mode === 'commuter' ? (
                <CommuterScreen
                  key="commuter"
                  user={user}
                  onLogout={handleLogout}
                />
              ) : (
                <DriverScreen key="driver" user={user} />
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

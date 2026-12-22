import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('package.json contains zero heavy third-party animation dependencies', () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
  const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const forbidden = [
    'gsap',
    'framer-motion',
    'motion',
    'lenis',
    'aos',
    'animejs',
    'react-spring',
    'lottie-web',
    'three',
  ];
  for (const dep of forbidden) {
    assert.equal(allDeps[dep], undefined, `Unexpected animation dependency: ${dep}`);
  }
});

test('KML CSS accessibility rules enforce reduced-motion, user pause, and hidden-tab pause', () => {
  const css = fs.readFileSync(path.resolve('src/styles/motion-accessibility.css'), 'utf8');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'Missing prefers-reduced-motion rule');
  assert.ok(css.includes('[data-motion-paused="true"]'), 'Missing user pause selector');
  assert.ok(css.includes('[data-kml-hidden="true"]'), 'Missing tab-hidden pause selector');
  assert.ok(css.includes('opacity: 1 !important'), 'Reduced/paused motion must force opacity: 1');
});

test('Progressive reveal never hides SSR content before hydration', () => {
  const scenes = fs.readFileSync(path.resolve('src/styles/motion-scenes.css'), 'utf8');
  assert.ok(
    scenes.includes('[data-kml-ready="true"] .kml-reveal[data-kml-state="pending"]'),
    'Pending opacity:0 must be gated behind data-kml-ready="true"'
  );
  assert.ok(
    scenes.includes('@supports (animation-timeline: scroll())'),
    'Scroll-driven animation must use progressive @supports'
  );
});

test('Raw Tailwind animate-ping and animate-pulse beacons are replaced by MotionSignal', () => {
  const srcRoot = path.resolve('src');
  const hits = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (/\banimate-(ping|pulse)\b/.test(text)) hits.push(full);
      }
    }
  }
  walk(srcRoot);
  assert.deepEqual(hits, [], `Found raw animate-ping/pulse in: ${hits.join(', ')}`);
});

test('MotionPauseControl exposes aria-pressed and accessible toggle label', () => {
  const src = fs.readFileSync(path.resolve('src/components/motion/MotionPauseControl.tsx'), 'utf8');
  assert.ok(src.includes('aria-pressed={isPaused}'), 'Missing aria-pressed state');
  assert.ok(src.includes('Pause ambient telemetry motion'), 'Missing accessible aria-label');
});

test('RouteTransition templates wrap consumer and dashboard routes with reduced-motion support', () => {
  const routeComp = fs.readFileSync(path.resolve('src/components/motion/RouteTransition.tsx'), 'utf8');
  const consumerTpl = fs.readFileSync(path.resolve('src/app/(consumer)/template.tsx'), 'utf8');
  const dashboardTpl = fs.readFileSync(path.resolve('src/app/(dashboard)/template.tsx'), 'utf8');
  const a11yCss = fs.readFileSync(path.resolve('src/styles/motion-accessibility.css'), 'utf8');
  assert.ok(routeComp.includes('kml-route-enter'), 'RouteTransition must apply kml-route-enter');
  assert.ok(routeComp.includes('isMotionDisabled'), 'RouteTransition must respect isMotionDisabled');
  assert.ok(consumerTpl.includes('RouteTransition'), 'Consumer template must use RouteTransition');
  assert.ok(dashboardTpl.includes('RouteTransition'), 'Dashboard template must use RouteTransition');
  assert.ok(a11yCss.includes('.kml-route-enter'), 'motion-accessibility.css must disable kml-route-enter on reduced/paused motion');
});

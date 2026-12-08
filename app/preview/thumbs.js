// Thumbnails for the Aset Library: thumbs.html?style=<style> builds that style's world (its engine's makeWorld) and renders every catalog
// asset of the style on its own, framed to its bounding box, to a 256 px PNG. Render Studio loads it in a hidden window and caches the result.
// Sets window.THUMBS = { id: dataURL } and window.THUMBS_DONE; failures go to window.THUMBS_ERRORS (the panel shows a label instead).
import * as THREE from 'three';
import { buildAsset } from './studio-hook.js';

const SIZE = 256;
const style = new URLSearchParams(location.search).get('style') || '';
window.THUMBS = {}; window.THUMBS_ERRORS = {};
try {
  if (!/^[a-z0-9-]+$/.test(style)) throw new Error('bad style');
  const cat = await (await fetch('/app/preview/catalog.json', { cache: 'no-store' })).json();
  const W = await import(`/styles/${style}/engine/world.js`);
  const world = W.makeWorld();
  const { renderer, scene, camera, sun } = world;
  renderer.setSize(SIZE, SIZE); camera.aspect = 1; camera.fov = 30; camera.near = .001; camera.far = 1000;
  scene.fog = null; sun.shadow.mapSize.set(1024, 1024);
  const box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
  for (const entry of cat.assets.filter(a => a.style === style)) {
    try {
      const obj = await buildAsset(entry, world); scene.add(obj);
      box.setFromObject(obj); box.getCenter(c); box.getSize(sz);
      const r = Math.max(sz.x, sz.y, sz.z) * .62 || .1, d = r / Math.tan(camera.fov * Math.PI / 360) * 1.15;
      camera.position.copy(c).add(new THREE.Vector3(Math.sin(.55) * Math.cos(.32), Math.sin(.32), Math.cos(.55) * Math.cos(.32)).multiplyScalar(d));
      camera.lookAt(c); camera.updateProjectionMatrix();
      sun.target.position.copy(c); sun.position.copy(c).add(new THREE.Vector3(-.6, 1, .8).normalize().multiplyScalar(d * 2));
      Object.assign(sun.shadow.camera, { left: -r * 2, right: r * 2, top: r * 2, bottom: -r * 2, near: .001, far: d * 6 }); sun.shadow.camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      window.THUMBS[entry.id] = renderer.domElement.toDataURL('image/png');
      scene.remove(obj);
    } catch (e) { window.THUMBS_ERRORS[entry.id] = String(e.message || e); }
  }
} catch (e) { window.THUMBS_ERRORS['*'] = String(e.message || e); }
window.THUMBS_DONE = true;

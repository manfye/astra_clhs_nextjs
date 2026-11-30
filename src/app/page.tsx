import { campusMetadata } from '@/site-metadata';
import site from '../../data/campus-site.json';

export const metadata = campusMetadata('home');

/** Isolate the Three.js runtime so navigation tears down its WebGL context and listeners. */
export default function Page() {
  return (
    <main className="campus-frame">
      <header className="campus-intro">
        <h1>Chung Ling High School 3D Campus Explorer</h1>
        <p>{site.pages.home.description}</p>
      </header>
      <iframe src="/campus/index.html" title="Chung Ling interactive Blender campus" allow="fullscreen" />
      <noscript>
        <style>{'.campus-frame iframe{display:none}.campus-frame{overflow:auto}.campus-intro{position:static;clip-path:none;width:auto;height:auto;padding:1.5rem}'}</style>
        <p className="campus-fallback">Enable JavaScript to walk around the campus, or <a href={site.image.path}>view the clock tower from the field</a>.</p>
      </noscript>
    </main>
  );
}

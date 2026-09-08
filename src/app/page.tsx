/** Isolate the Three.js runtime so navigation tears down its WebGL context and listeners. */
export default function Page(){
 return <main style={{position:'fixed',inset:0,background:'#e9ece2'}}>
  <iframe src="/campus/index.html" title="Chung Ling interactive Blender campus" allow="fullscreen" style={{width:'100%',height:'100%',border:0,display:'block'}} />
 </main>;
}

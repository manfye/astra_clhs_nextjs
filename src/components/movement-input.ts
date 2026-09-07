type KeyInput = {code: string; key: string};
const directions: Record<string, string> = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const identity = (event: KeyInput) => event.code || (event.key.length === 1 ? `Key${event.key.toUpperCase()}` : event.key);
export const directionFor = (event: KeyInput) => directions[identity(event)];

/** Track physical keys separately from on-screen controls and from aliases. */
export class MovementInput {
  private analog = {x:0,y:0};
  setAnalog(x:number,y:number) { const length=Math.max(1,Math.hypot(x,y));this.analog=Number.isFinite(length)?{x:x/length,y:y/length}:{x:0,y:0}; }
  get vector() { const d=this.directions;const x=this.analog.x+Number(d.has("right"))-Number(d.has("left")),y=this.analog.y+Number(d.has("back"))-Number(d.has("forward"));const length=Math.max(1,Math.hypot(x,y));return {x:x/length,y:y/length}; }
  private keys = new Set<string>();
  private buttons = new Map<string, string>();
  keyDown(event: KeyInput) { this.keys.add(identity(event)); }
  keyUp(event: KeyInput) { this.keys.delete(identity(event)); }
  hold(direction: string, active: boolean, source: string) {
    if (active) this.buttons.set(source, direction);
    else this.buttons.delete(source);
  }
  release(source: string) { this.buttons.delete(source); }
  get sprint() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('Shift'); }
  get directions() {
    return new Set([...this.keys].map(key => directions[key]).filter(Boolean).concat([...this.buttons.values()]));
  }
  clear() { this.setAnalog(0,0);this.keys.clear(); this.buttons.clear(); }
}

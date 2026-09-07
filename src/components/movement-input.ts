type KeyInput = {code: string; key: string};
const directions: Record<string, string> = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const identity = (event: KeyInput) => event.code || (event.key.length === 1 ? `Key${event.key.toUpperCase()}` : event.key);
export const directionFor = (event: KeyInput) => directions[identity(event)];

/** Track physical keys separately from on-screen controls and from aliases. */
export class MovementInput {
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
  clear() { this.keys.clear(); this.buttons.clear(); }
}

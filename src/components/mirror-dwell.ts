/** Require one uninterrupted look; time away never counts toward the next visit. */
export class MirrorDwell {
 private started:number|null=null;
 reset(){this.started=null;}
 update(looking:boolean,now:number){
  if(!looking){this.reset();return false;}
  this.started??=now;
  return now-this.started>=3000;
 }
}

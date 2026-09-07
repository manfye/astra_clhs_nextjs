export type ShotResult='Goal!'|'Saved!'|'Wide!'|'Over the bar!';
export function judgePenalty(x:number,height:number,keeperX:number):ShotResult{
 if(Math.abs(x)>3.55)return 'Wide!';
 if(height>2.33)return 'Over the bar!';
 if(Math.abs(x-keeperX)<.95&&height<2.15)return 'Saved!';
 return 'Goal!';
}
export function shotDuration(power:number){return 1.35-Math.max(20,Math.min(100,power))*.006;}
/** The stationary ball is 11 m in front of the eastern goal. */
export function nearPenaltyBall(x:number,z:number){return Math.hypot(x-48,z+164)<=7;}

/** Keep diagnostic DOM writes bounded while publishing the final idle frame. */
export function createRenderSampler(interval=250){
 let last=-Infinity;
 return {due(time,continuing){if(!continuing||time-last>=interval){last=time;return true;}return false;}};
}

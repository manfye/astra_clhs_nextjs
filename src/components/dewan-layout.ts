import type {Rect} from './navigation';
export const dewanObstacles:Rect[]=[
 {x:0,z:22,w:4.6,d:.35}, // Mirror partition: approach from the front, pass left or right.
 {x:0,z:17,w:4.6,d:.25},
 {x:-8.6,z:17,w:6.8,d:.25},{x:8.6,z:17,w:6.8,d:.25},
 {x:-5.3,z:22,w:.25,d:10},{x:5.3,z:22,w:.25,d:10},
 {x:0,z:-23,w:23.5,d:6}, // Raised stage remains a solid obstacle.
 {x:-9.8,z:13.5,w:2.5,d:3},{x:9.8,z:13.5,w:2.5,d:3},
];
export function entersDewan(x:number,z:number){return Math.abs(x-7)<2&&z>=-109.3&&z<-107.5;}
export function exitsDewan(x:number,z:number){return Math.abs(x)<2&&z>25.9;}

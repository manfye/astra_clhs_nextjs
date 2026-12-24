/** Artistic outdoor presets, not measured weather or geolocated sun positions. */
export function campusLightPreset(golden){return golden==='dusk'?{
 // Zombie escape: a low red sun, long shadows and a dim violet sky.
 direction:[-165,62,-118],skyDirection:[-165,14,-118],sun:'#ff9350',intensity:3.1,horizon:'#7d6467',turbidity:9,rayleigh:2.7,
 skyFill:'#b4bbdc',groundFill:'#8f7d72',fillIntensity:1.2,environmentIntensity:.42,exposure:.95,
}:golden?{
 direction:[-150,85,-130],sun:'#ffe2b9',intensity:2.65,horizon:'#e4ded0',turbidity:7,rayleigh:1.5,
 skyFill:'#d5e1ec',groundFill:'#a69875',fillIntensity:.68,environmentIntensity:.22,exposure:.95,
}:{direction:[-150,190,-150],sun:'#fff3e0',intensity:3.35,horizon:'#c3d6e4',turbidity:2.2,rayleigh:1.15,
 skyFill:'#eceae6',groundFill:'#b3a78a',fillIntensity:1.3,environmentIntensity:.17,exposure:.86,
};}

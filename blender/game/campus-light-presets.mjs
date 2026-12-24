/** Artistic outdoor presets, not measured weather or geolocated sun positions. */
export function campusLightPreset(golden){return golden?{
 direction:[-150,85,-130],sun:'#ffe2b9',intensity:2.65,horizon:'#e4ded0',turbidity:7,rayleigh:1.5,
 skyFill:'#d5e1ec',groundFill:'#a69875',fillIntensity:.68,environmentIntensity:.22,exposure:.95,
}:{direction:[-150,190,-150],sun:'#fff3e0',intensity:3.35,horizon:'#c3d6e4',turbidity:2.2,rayleigh:1.15,
 skyFill:'#eceae6',groundFill:'#b3a78a',fillIntensity:1.3,environmentIntensity:.17,exposure:.86,
};}

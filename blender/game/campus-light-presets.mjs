/** Artistic outdoor presets, not measured weather or geolocated sun positions. */
export function campusLightPreset(golden){return golden?{
 direction:[-150,85,-130],sun:'#ffe2b9',intensity:2.65,horizon:'#e4ded0',turbidity:7,rayleigh:1.5,
 skyFill:'#d5e1ec',groundFill:'#a69875',fillIntensity:.68,environmentIntensity:.22,exposure:.95,
}:{direction:[-150,210,-130],sun:'#fff5e8',intensity:3.0,horizon:'#dbe3e5',turbidity:4.5,rayleigh:1.7,
 skyFill:'#dbe8f4',groundFill:'#9b967b',fillIntensity:.82,environmentIntensity:.2,exposure:.92};}

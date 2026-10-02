/** Artistic outdoor presets, not measured weather or geolocated sun positions. */
export function campusLightPreset(golden){return golden?{
 direction:[-150,85,-130],sun:'#ffe2b9',intensity:2.15,horizon:'#e4ded0',turbidity:7,rayleigh:1.5,
}:{direction:[-150,210,-130],sun:'#fff5e8',intensity:2.35,horizon:'#dbe3e5',turbidity:6,rayleigh:1.3};}

"""Physical sky and front-lit late-afternoon study; preserves editable lighting."""
world=bpy.data.worlds.new('Penang / physical afternoon sky');world.use_nodes=True
nodes=world.node_tree.nodes;links=world.node_tree.links
sky=nodes.new('ShaderNodeTexSky');sky.sky_type='MULTIPLE_SCATTERING';sky.sun_elevation=math.radians(22);sky.sun_rotation=math.radians(135);sky.sun_disc=False;sky.altitude=.015;sky.air_density=1.05;sky.aerosol_density=1.2;sky.ozone_density=1
links.new(sky.outputs['Color'],nodes['Background'].inputs['Color']);nodes['Background'].inputs['Strength'].default_value=.22;scene.world=world
sun=bpy.data.objects['Penang daylight'];sun.rotation_euler=(Vector((0,0,0))-Vector((-90,160,80))).to_track_quat('-Z','Y').to_euler();sun.data.energy=2.2;sun.data.color=(1,.87,.68);sun.data.angle=math.radians(.75)
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=-.15

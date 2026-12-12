"""Bake ambient occlusion and diffuse skylight with Embree. Input from render.cjs --geometry."""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from embreex import rtcore_scene, mesh_construction

directory = Path(sys.argv[1])
scene = rtcore_scene.EmbreeScene()
triangles = np.fromfile(directory / 'rooms.f32', dtype=np.float32).reshape(-1, 3, 3)
mesh = mesh_construction.TriangleMesh(scene, triangles)
layout = json.loads((directory / 'atlas.json').read_text())
margin = layout['margin']
atlas = np.full((layout['height'], layout['width'], 3), [117,112,106], dtype=np.uint8)
starts, normals = [], []
for x,y,w,h,*vectors in layout['patches']:
    origin, u, v, normal = np.array(vectors, np.float32).reshape(4,3)
    b,a = np.mgrid[:h,:w].reshape(2,-1)
    starts.append(origin + .002*normal + ((a+.5)/w)[:,None]*u + ((b+.5)/h)[:,None]*v)
    normals.append(np.broadcast_to(normal,(w*h,3)))
starts = np.concatenate(starts).astype(np.float32)
normals = np.concatenate(normals)
print(f'{len(starts)} texels, {len(triangles)} triangles, {len(layout["patches"])} surfaces',flush=True)
rng = np.random.default_rng(86491)
count = int(sys.argv[2]) if len(sys.argv)>2 else 384
# Cosine-weighted hemisphere, stratified in elevation, scrambled in azimuth.
ring = np.arange(count,dtype=np.float32)[None,:]
lighting = np.empty_like(starts)
for i in range(0,len(starts),4096):
    points, axes = starts[i:i+4096], normals[i:i+4096]
    right = np.cross(axes, np.where(abs(axes[:,1:2])>.94, [1.,0.,0.], [0.,1.,0.]))
    right /= np.linalg.norm(right,axis=1)[:,None]
    up = np.cross(axes,right)
    theta = 2*np.pi*(ring*.618034 + rng.random((len(points),1)))
    r2 = (ring+rng.random((len(points),count)))/count
    directions = (np.sqrt(1-r2)[...,None]*axes[:,None,:]+np.sqrt(r2)[...,None]*(
        np.cos(theta)[...,None]*right[:,None,:]+np.sin(theta)[...,None]*up[:,None,:])).astype(np.float32)
    distance = scene.run(np.repeat(points,count,axis=0),directions.reshape(-1,3),
                         query='DISTANCE').reshape(len(points),count)
    contact = np.exp(-distance*4.2).mean(axis=1)
    enclosure = np.exp(-distance*.71).mean(axis=1)
    sky = ((distance>25)*(1+.4*directions[:,:,1])).mean(axis=1)
    bounced = np.maximum(0,.61-.58*enclosure-.55*contact)
    lighting[i:i+len(points)] = (bounced[:,None]*[1,.953,.885]+
                                sky[:,None]*[2.12,2.38,2.76])
offset=0
for x,y,w,h,*_ in layout['patches']:
    patch = lighting[offset:offset+w*h].reshape(h,w,3)
    offset+=w*h
    filtered = gaussian_filter(patch,(.93,.93,0))
    padded = np.pad(filtered,((margin,margin),(margin,margin),(0,0)),mode='edge')
    atlas[y-margin:y+h+margin,x-margin:x+w+margin] = np.clip(padded*174,0,255)
Image.fromarray(atlas).save('assets/bounce.webp',lossless=True,method=5)

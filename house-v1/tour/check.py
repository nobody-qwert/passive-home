"""Decode the finished tour. Catch blank scenes under labels and single-frame flashes."""
import subprocess
import sys
import numpy as np

source = sys.argv[1] if len(sys.argv)>1 else 'assets/tour.mp4'
raw = subprocess.check_output(['ffmpeg','-v','error','-i',source,'-vf',
                               'scale=192:108:flags=area,format=gray','-f','rawvideo','-'])
frames = np.frombuffer(raw,np.uint8).reshape((-1,108,192)).astype(np.float32)
if len(frames)!=720:
    raise SystemExit(f'Expected 720 frames, decoded {len(frames)}')

# Look above the permanent title. Missing 3D leaves a flat backdrop there.
q15,q85 = np.percentile(frames[:,:54],[15,85],axis=(1,2))
delta = np.diff(frames,axis=0)
step = abs(delta.mean(axis=(1,2)))
# Local brightness changes that undo themselves one frame later instead of
# progressing through a dissolve. A scene-wide reversal signals a flash.
overshoot = (abs(delta[:-1])+abs(delta[1:])-abs(delta[:-1]+delta[1:]))*.5
flash = overshoot.mean(axis=(1,2))
print(f'{len(frames)} frames. Maximum step {step.max():.2f}, reversal {flash.max():.2f} on a 0–255 scale.')
failures = {
    'Flat image': np.flatnonzero(q85-q15<4),
    'Large brightness step': np.flatnonzero(step>20)+1,
    'Flash': np.flatnonzero(flash>4)+1,
    'Repeated frame': np.flatnonzero(abs(delta).mean(axis=(1,2))<.01)+1
}
for name, indices in failures.items():
    if len(indices):
        print(name,indices)
if any(map(len,failures.values())):
    raise SystemExit('Inspect the flagged frames before publishing.')

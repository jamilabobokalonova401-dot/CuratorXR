import * as xb from 'xrblocks';

import {GalleryScript} from './GalleryScript';

document.addEventListener('DOMContentLoaded', () => {
  const options = new xb.Options();
  options.enableHands();
  options.enableReticles();
  options.reticles.hoverRing = true;
  options.enablePlaneDetection();
  options.enableXRTransitions();
  options.transition.transitionTime = 0.65;
  options.transition.defaultBackgroundColor = 0x090d16;
  options.setAppTitle('CuratorXR Museum');
  options.setAppDescription(
    'Inspect scale-accurate 3D architectural landmarks and planetary models in your space.'
  );

  xb.add(new GalleryScript());
  void xb.init(options);
});

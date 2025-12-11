import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader';

declare global {
  interface Window {
    preloadedGLTF?: GLTF;
    modelPreloaded?: boolean;
  }
}

export {};
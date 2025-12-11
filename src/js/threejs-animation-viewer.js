import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

import hdrUrl from '@/assets/models/shop_2k.hdr?url';
import bagUrl from '@/assets/img/products/LED Big Backpack.png?url';
// import glassesUrl from '@/assets/models/led_2.mp4?url';
import logoUrl from '@/assets/img/bots/john-happy.jpg';
import backgroundImg from '@/assets/models/shop1.png';

class ThreeJSAnimationViewer extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });

        // Initialize properties
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.mixer = null;
        this.clock = new THREE.Clock();
        this.model = null;
        this.animations = new Map();
        this.currentAction = null;
        this.isLoading = false;
        this.transitionTime = 500;
        this.rafId = null;
        this.tab1Mesh = null;

        this.backgroundSystem = {
            scene: null,
            camera: null,
            mesh: null,
            texture: null,
            isInitialized: false
        };

        // Camera positioning
        this.initialCameraDistance = null;
        this.modelCenter = new THREE.Vector3();
        this.modelSize = new THREE.Vector3();

        // Bind methods
        this.animate = this.animate.bind(this);
        this.onResize = this.onResize.bind(this);
        this.onPointerDown = this.onPointerDown.bind(this);
        this.onPointerMove = this.onPointerMove.bind(this);
        this.onPointerUp = this.onPointerUp.bind(this);

        // Mouse/touch controls
        this.isMouseDown = false;
        this.mouseX = 0;
        this.mouseY = 0;
        this.targetRotationY = 0;
        this.targetRotationX = 0;
        this.modelRotationY = 0;
        this.modelRotationX = 0;


        // Asset management
        this.loaders = {
            gltf: new GLTFLoader(),
            texture: new THREE.TextureLoader(),
        };

        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

        // Set it on your existing GLTF loader
        this.loaders.gltf.setDRACOLoader(dracoLoader);
    }

    static get observedAttributes() {
        return ['width', 'height', 'transition-time', 'background-color', 'camera-position', 'auto-rotate'];
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (oldValue !== newValue) {
            switch (name) {
                case 'width':
                case 'height':
                    this.onWindowResize();
                    break;
                case 'transition-time':
                    this.transitionTime = parseInt(newValue) || 500;
                    break;
                case 'background-color':
                    this.updateBackgroundColor();
                    break;
                case 'camera-position':
                    this.updateCameraPosition();
                    break;
            }
        }
    }

    render() {
        const container = this.parentElement;
        let width = 800, height = 600;

        if (container) {
            const rect = container.getBoundingClientRect();
            width = rect.width || parseInt(this.getAttribute('width')) || 800;
            height = rect.height || parseInt(this.getAttribute('height')) || 600;
        }

        this.shadowRoot.innerHTML = `
        <style>
            :host {
                display: block;
                position: relative;
                width: 100%;
                height: 100%;
            }
            
            .container {
                width: 100%;
                height: 100%;
                position: relative;
                border-radius: 8px;
                overflow: hidden;
                background: #000;
            }
            
            canvas {
                width: 100% !important;
                height: 100% !important;
                display: block;
            }
            
            .loading-overlay {
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background-image: url("${backgroundImg}");
                background-size: cover;
                background-position: center;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                color: white;
                font-family: Arial, sans-serif;
                z-index: 10;
            }

            .logo-container {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
            }

            .logo-image {
                width: 100%;
                height: auto;
            }
            
            .controls-overlay {
                position: absolute;
                bottom: 10px;
                right: 10px;
                background: rgba(0, 0, 0, 0.7);
                padding: 10px;
                border-radius: 4px;
                color: white;
                font-size: 12px;
                z-index: 5;
            }
            
            .error-message {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(255, 0, 0, 0.8);
                color: white;
                padding: 20px;
                border-radius: 8px;
                text-align: center;
                z-index: 15;
            }
        </style>
        
        <div class="container">
            <div class="loading-overlay">
                <div class="logo-container">
                    <img src="${logoUrl}" alt="Logo" class="logo-image" />
                </div>
            </div>
            
            <div class="error-message" style="display: none;">
                <div id="error-text">Error loading model</div>
                <button onclick="this.parentElement.style.display='none'">Close</button>
            </div>
            
        </div>
    `;

        // <div class="controls-overlay">
        //     <div id="current-animation">No animation</div>
        //     <div id="model-info">No model loaded</div>
        // </div>
    }


    initThreeJS() {
        const container = this.shadowRoot.querySelector('.container');

        // Get actual container size
        const rect = container.getBoundingClientRect();
        const width = rect.width || 800;
        const height = rect.height || 600;

        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        this.updateCameraPosition();

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true, // allow transparent background if needed
        preserveDrawingBuffer: true, // prevents clearing when tab is hidden (mobile fix)
        powerPreference: "high-performance" // hint GPU usage
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ReinhardToneMapping;
        this.renderer.toneMappingExposure = 0.8;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.autoClear = false; // Important for background system

        container.appendChild(this.renderer.domElement);

        // Initialize background system first
        this.initializeBackgroundSystem();
        // Then setup environment
        this.setupEnvironment();
        // Setup lights
        this.setupLights();
        // Setup controls
        this.setupControls();
        // Start animation loop
        this.animate();
    }

    // Fixed camera view update that maintains consistent distance
    updateCameraView() {
        if (!this.model) return;

        // Calculate model bounds only once when model is loaded
        const box = new THREE.Box3().setFromObject(this.model);
        this.modelSize = box.getSize(new THREE.Vector3());
        this.modelCenter = box.getCenter(new THREE.Vector3());

        // Calculate initial camera distance only once
        if (this.initialCameraDistance === null) {
            const maxDim = Math.max(this.modelSize.x, this.modelSize.y, this.modelSize.z);
            const fov = this.camera.fov * Math.PI / 180;
            this.initialCameraDistance = ((maxDim / 2) / Math.tan(fov / 2)) * 0.6; // Reduced from 1.4 to 0.8
        }

        // Set camera position using the consistent distance
        this.camera.position.set(
            this.modelCenter.x,
            this.modelCenter.y + this.modelSize.y * 0.2 + 5,
            this.modelCenter.z + this.initialCameraDistance
        );

        // Look at the model center with slight vertical offset
        const lookAtTarget = this.modelCenter.clone();
        lookAtTarget.y += 6.0;
        this.camera.lookAt(lookAtTarget);
    }


    onWindowResize() {
        if (!this.renderer || !this.camera) return;

        const container = this.shadowRoot.querySelector('.container');
        const width = container.clientWidth;
        const height = container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);

        // Update background cover scaling
        this.updateBackgroundCover();
    }

    // Add ResizeObserver in connectedCallback
    connectedCallback() {
        this.render();
        this.initThreeJS();
        window.addEventListener('resize', this.onResize);

        // Add ResizeObserver for container changes
        this.resizeObserver = new ResizeObserver((entries) => {
            for (let entry of entries) {
                this.onWindowResize();
            }
        });

        const container = this.shadowRoot.querySelector('.container');
        if (container) {
            this.resizeObserver.observe(container);
        }
    }

    // Update disconnectedCallback
    disconnectedCallback() {
        window.removeEventListener('resize', this.onResize);
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
        }
        if (this.renderer) {
            this.renderer.dispose();
        }
        // Clean up background system
        if (this.backgroundSystem.texture) {
            this.backgroundSystem.texture.dispose();
        }
    }

    initializeBackgroundSystem() {
        // Create background scene and camera
        this.backgroundSystem.scene = new THREE.Scene();
        this.backgroundSystem.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        // Create background geometry and material
        const geometry = new THREE.PlaneGeometry(2, 2);
        const material = new THREE.MeshBasicMaterial({
            depthTest: false,
            depthWrite: false,
            toneMapped: false
        });

        this.backgroundSystem.mesh = new THREE.Mesh(geometry, material);
        this.backgroundSystem.scene.add(this.backgroundSystem.mesh);
        this.backgroundSystem.isInitialized = true;
    }

    updateBackgroundCover() {
        if (!this.backgroundSystem.texture || !this.backgroundSystem.isInitialized) return;

        const canvas = this.renderer.domElement;
        const viewAspect = canvas.width / canvas.height;
        const imgAspect = this.backgroundSystem.texture.image.width / this.backgroundSystem.texture.image.height;

        if (viewAspect > imgAspect) {
            // Viewport is wider - scale by width
            const scale = viewAspect / imgAspect;
            this.backgroundSystem.texture.repeat.set(1, scale);
            this.backgroundSystem.texture.offset.set(0, (1 - scale) / 2);
        } else {
            // Viewport is taller - scale by height  
            const scale = imgAspect / viewAspect;
            this.backgroundSystem.texture.repeat.set(scale, 1);
            this.backgroundSystem.texture.offset.set((1 - scale) / 2, 0);
        }
        this.backgroundSystem.texture.needsUpdate = true;
    }

    setupEnvironment() {
        const loader = new THREE.TextureLoader();
        loader.load(
            backgroundImg,
            (texture) => {
                // Set texture properties
                texture.colorSpace = THREE.SRGBColorSpace;
                // texture.wrapS = THREE.ClampToEdgeWrapping;
                // texture.wrapT = THREE.ClampToEdgeWrapping;


                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;

                texture.center.set(0.5, 0.5);
                texture.flipY = true;

                // Store texture reference
                this.backgroundSystem.texture = texture;

                // Apply texture to background mesh
                if (this.backgroundSystem.mesh) {
                    this.backgroundSystem.mesh.material.map = texture;

                    this.backgroundSystem.mesh.material.map.repeat.set(1, 1);
                    this.backgroundSystem.mesh.material.map.offset.set(0, 0);


                    // this.backgroundSystem.mesh.material.map.wrapS = THREE.ClampToEdgeWrapping;
                    // this.backgroundSystem.mesh.material.map.wrapT = THREE.ClampToEdgeWrapping;

                    this.backgroundSystem.mesh.material.needsUpdate = true;
                }


                // Apply cover scaling
                this.updateBackgroundCover();
            },
            undefined,
            (error) => {
                console.error('Error loading background image:', error);
                this.setupEnvironmentFallback();
            }
        );
    }

    setupEnvironmentFallback() {
        // Fallback to HDR environment
        new RGBELoader()
            .setDataType(THREE.FloatType)
            .load(hdrUrl, (hdrTex) => {
                const pmrem = new THREE.PMREMGenerator(this.renderer);
                pmrem.compileEquirectangularShader();
                const envMap = pmrem.fromEquirectangular(hdrTex).texture;

                this.scene.environment = envMap;
                this.scene.background = envMap;

                hdrTex.dispose();
                pmrem.dispose();
            });
    }


    changeBackgroundImage(imageUrl) {
        const loader = new THREE.TextureLoader();
        loader.load(
            imageUrl,
            (texture) => {
                // Set texture properties
                texture.colorSpace = THREE.SRGBColorSpace;
                texture.wrapS = THREE.ClampToEdgeWrapping;
                texture.wrapT = THREE.ClampToEdgeWrapping;
                texture.center.set(0.5, 0.5);
                texture.flipY = false;

                // Dispose old texture
                if (this.backgroundSystem.texture) {
                    this.backgroundSystem.texture.dispose();
                }

                // Store new texture
                this.backgroundSystem.texture = texture;

                // Apply to background mesh
                if (this.backgroundSystem.mesh) {
                    this.backgroundSystem.mesh.material.map = texture;
                    this.backgroundSystem.mesh.material.needsUpdate = true;
                }

                // Apply cover scaling
                this.updateBackgroundCover();
            },
            undefined,
            (error) => {
                console.error('Error loading background image:', error);
            }
        );
    }

    setupLights() {
        // Slightly brighter hemisphere light with warmer sky color
        const hemi = new THREE.HemisphereLight(0xfff8f0, 0x505050, 2);
        this.scene.add(hemi);

        // Slightly reduced rect area light intensity
        const rect = new THREE.RectAreaLight(0xffffff, 3.5, 3, 3);
        rect.position.set(2, 5, 1);
        rect.lookAt(0, 1, 0);
        this.scene.add(rect);

        // Key light with slightly reduced intensity
        const key = new THREE.DirectionalLight(0xffffff, 1.5);
        key.position.set(5, 10, 5);
        key.castShadow = true;
        key.shadow.mapSize.set(2048, 2048);
        this.scene.add(key);

        // Add back a gentle fill light for softer shadows
        const fill = new THREE.DirectionalLight(0xfff8f0, 0.6);
        fill.position.set(-3, 4, -3);
        this.scene.add(fill);
    }

    setupControls() {
        const canvas = this.renderer.domElement;

        canvas.addEventListener('pointerdown', this.onPointerDown);
        canvas.addEventListener('pointermove', this.onPointerMove);
        canvas.addEventListener('pointerup', this.onPointerUp);
        canvas.addEventListener('pointerleave', this.onPointerUp);

        canvas.addEventListener('contextmenu', e => e.preventDefault());
        canvas.style.cursor = 'grab';
    }

    onPointerDown(event) {
        this.isMouseDown = true;
        this.mouseX = event.clientX;
        this.mouseY = event.clientY;
        this.renderer.domElement.style.cursor = 'grabbing';
    }

    onPointerMove(event) {
        if (!this.isMouseDown) return;

        const deltaX = event.clientX - this.mouseX;
        const deltaY = event.clientY - this.mouseY;

        this.targetRotationY += deltaX * 0.01;
        this.targetRotationX += deltaY * 0.01;

        this.targetRotationX = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.targetRotationX));

        this.mouseX = event.clientX;
        this.mouseY = event.clientY;
    }

    onPointerUp() {
        this.isMouseDown = false;
        this.renderer.domElement.style.cursor = 'grab';
    }

    updateBackgroundColor() {
        const color = this.getAttribute('background-color') || '#2c3e50';
        if (this.renderer) {
            this.renderer.setClearColor(color);
        }
    }

    updateCameraPosition() {
        // Don't override camera position if it was auto-adjusted to model
        if (this.cameraAutoAdjusted) return;

        const position = this.getAttribute('camera-position') || '0,2,10';
        const [x, y, z] = position.split(',').map(Number);
        if (this.camera) {
            this.camera.position.set(x, y, z);
            this.camera.lookAt(0, 1, 0);
        }
    }

    onResize() {
        this.onWindowResize();
    }

    animate() {
        this.rafId = requestAnimationFrame(this.animate);

        const delta = this.clock.getDelta();

        if (this.mixer) {
            this.mixer.update(delta);
        }

        // Clear and render background first, then main scene
        this.renderer.clear();

        if (this.backgroundSystem.isInitialized) {
            this.renderer.render(this.backgroundSystem.scene, this.backgroundSystem.camera);
        }

        this.renderer.render(this.scene, this.camera);
    }

    showLoading(message = 'Loading model...') {
        const overlay = this.shadowRoot.querySelector('.loading-overlay');
        const text = this.shadowRoot.querySelector('.progress-text');
        // text.textContent = message;
        overlay.style.display = 'flex';
        this.isLoading = true;
    }

    hideLoading() {
        const overlay = this.shadowRoot.querySelector('.loading-overlay');
        overlay.style.display = 'none';
        this.isLoading = false;
    }

    showError(message) {
        const errorDiv = this.shadowRoot.querySelector('.error-message');
        const errorText = this.shadowRoot.querySelector('#error-text');
        // errorText.textContent = message;
        errorDiv.style.display = 'block';
    }

    updateProgress(progress, message) {
        // const progressText = this.shadowRoot.querySelector('.progress-text');
        // progressText.textContent = `${message} ${Math.round(progress)}%`;
    }

    updateModelInfo(info) {
        // const modelInfo = this.shadowRoot.querySelector('#model-info');
        // modelInfo.textContent = info;
    }

    async loadModel(modelUrl) {
        if (this.isLoading) return;

        try {
            const timeoutPromise = new Promise((resolve) => {
                setTimeout(() => {
                    console.log('Model loading timed out after 50 seconds, keeping logo visible');
                    resolve({ timedOut: true });
                }, 100000);
            });

            const result = await Promise.race([
                this.loadGLBModel(modelUrl),
                timeoutPromise
            ]);

            if (result && result.timedOut) {
                console.log('Keeping logo visible due to timeout');
                return null;
            }

            this.playAnimation('neutral');
            this.hideLoading();
            return result;

        } catch (error) {
            console.error('Error loading model:', error);
            console.log('Keeping logo visible due to error');
            return null;
        }

    }

    async loadGLBModel(url) {
        if (window.preloadedGLTF && url.includes('john_animation.glb')) {
            this.updateProgress(50, 'Loading model...');
            await new Promise((r) => setTimeout(r, 200)); // Quick "fake" progress

            const gltf = window.preloadedGLTF;
            this.clearModel();
            this.model = gltf.scene.clone();
            this.scene.add(this.model);

            gltf.scene.traverse((child) => {
                if (child.isMesh && child.name === 'tab_1') {
                    this.tab1Mesh = child;

                    // Direct texture loading
                    const textureLoader = new THREE.TextureLoader();
                    textureLoader.load(
                        bagUrl,
                        (texture) => {
                            texture.flipY = false;

                            // Apply material
                            child.material = new THREE.MeshBasicMaterial({
                                map: texture,
                                side: THREE.DoubleSide,
                                toneMapped: false
                            });

                            child.material.needsUpdate = true;
                            console.log('Texture loaded successfully!', texture);
                        },
                        (progress) => {
                            console.log('Texture loading progress:', progress);
                        },
                        (error) => {
                            console.error('Error loading texture:', error);
                        }
                    );
                }
            });

            this.setupModelMaterials(this.model);
            this.setupAnimations(gltf.animations);
            this.adjustCameraToModel();
            this.updateModelInfo(`Model loaded: ${gltf.animations.length} animations`);

            this.updateProgress(100, 'Done');

            return gltf;
        }
        return new Promise((resolve, reject) => {
            this.loaders.gltf.load(
                url,
                (gltf) => {
                    this.clearModel();
                    this.model = gltf.scene;
                    this.scene.add(this.model);

                    gltf.scene.traverse((child) => {
                        if (child.isMesh && child.name === 'tab_1') {
                            this.tab1Mesh = child;

                            // Generate UV coordinates
                            const position = child.geometry.attributes.position;
                            const count = position.count;
                            const newUVs = new Float32Array(count * 2);

                            let minX = Infinity, maxX = -Infinity;
                            let minY = Infinity, maxY = -Infinity;

                            for (let i = 0; i < count; i++) {
                                const x = position.getX(i);
                                const y = position.getZ(i);
                                if (x < minX) minX = x;
                                if (x > maxX) maxX = x;
                                if (y < minY) minY = y;
                                if (y > maxY) maxY = y;
                            }

                            const rangeX = maxX - minX;
                            const rangeY = maxY - minY;

                            for (let i = 0; i < count; i++) {
                                const x = position.getX(i);
                                const y = position.getZ(i);
                                newUVs[i * 2] = (x - minX) / rangeX;
                                newUVs[i * 2 + 1] = (y - minY) / rangeY;
                            }

                            child.geometry.setAttribute('uv', new THREE.BufferAttribute(newUVs, 2));

                            this.resizeImageToFitScreen(bagUrl, (texture) => {
                                texture.wrapS = THREE.RepeatWrapping;
                                texture.wrapT = THREE.RepeatWrapping;

                                child.material = new THREE.MeshBasicMaterial({
                                    map: texture,
                                    side: THREE.DoubleSide,
                                    toneMapped: false
                                });

                                child.material.needsUpdate = true;
                            });
                        }
                    });

                    // Setup materials
                    this.setupModelMaterials(this.model);

                    // Setup animations
                    this.setupAnimations(gltf.animations);

                    // Auto-adjust camera
                    this.adjustCameraToModel();

                    // Update info
                    this.updateModelInfo(`Model loaded: ${gltf.animations.length} animations`);

                    resolve(gltf);
                },
                (progress) => {
                    if (progress.lengthComputable) {
                        const percent = (progress.loaded / progress.total) * 100;
                        this.updateProgress(percent, 'Loading model...');
                    }
                },
                (error) => {
                    reject(error);
                }
            );
        });
    }

    // async loadGLBModel(url) {
    //     // Use preloaded model if available
    //     if (window.preloadedGLTF && url.includes('john_animation.glb')) {
    //         this.updateProgress(50, 'Loading model...');

    //         const gltf = window.preloadedGLTF;
    //         this.clearModel();
    //         this.model = gltf.scene.clone();
    //         this.scene.add(this.model);

    //         // Cache the tab1 mesh reference
    //         gltf.scene.traverse((child) => {
    //             if (child.isMesh && child.name === 'tab_1') {
    //                 this.tab1Mesh = child;
    //                 // Apply cached texture if available
    //                 this.applyCachedTexture(child, bagUrl);
    //             }
    //         });

    //         this.setupModelMaterials(this.model);
    //         this.setupAnimations(gltf.animations);
    //         this.adjustCameraToModel();
    //         this.updateModelInfo(`Model loaded: ${gltf.animations.length} animations`);
    //         this.updateProgress(100, 'Done');
    //         return gltf;
    //     }

    //     return new Promise((resolve, reject) => {
    //         this.loaders.gltf.load(
    //             url,
    //             async (gltf) => {
    //                 try {
    //                     this.clearModel();
    //                     this.model = gltf.scene;
    //                     this.scene.add(this.model);

    //                     // Process tab_1 mesh efficiently
    //                     await this.processTab1Mesh(gltf.scene);

    //                     // Setup materials, animations, and camera in parallel
    //                     await Promise.all([
    //                         this.setupModelMaterials(this.model),
    //                         this.setupAnimations(gltf.animations),
    //                         this.adjustCameraToModel()
    //                     ]);

    //                     this.updateModelInfo(`Model loaded: ${gltf.animations.length} animations`);
    //                     resolve(gltf);
    //                 } catch (error) {
    //                     reject(error);
    //                 }
    //             },
    //             (progress) => {
    //                 if (progress.lengthComputable) {
    //                     const percent = (progress.loaded / progress.total) * 100;
    //                     this.updateProgress(percent, 'Loading model...');
    //                 }
    //             },
    //             (error) => {
    //                 reject(error);
    //             }
    //         );
    //     });
    // }

    // Separate method for processing tab_1 mesh
    async processTab1Mesh(scene) {
        return new Promise((resolve) => {
            scene.traverse((child) => {
                if (child.isMesh && child.name === 'tab_1') {
                    this.tab1Mesh = child;

                    // Check if UV coordinates already exist
                    if (!child.geometry.attributes.uv) {
                        this.generateUVCoordinates(child);
                    }

                    // Apply texture asynchronously
                    this.applyCachedTexture(child, bagUrl);
                }
            });
            resolve();
        });
    }

    // Optimized UV generation
    generateUVCoordinates(child) {
        const position = child.geometry.attributes.position;
        const count = position.count;

        // Use typed arrays for better performance
        const newUVs = new Float32Array(count * 2);

        // Find bounds in a single pass
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;

        for (let i = 0; i < count; i++) {
            const x = position.getX(i);
            const y = position.getZ(i);

            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }

        const rangeX = maxX - minX;
        const rangeY = maxY - minY;

        // Generate UVs in a single pass
        for (let i = 0; i < count; i++) {
            const x = position.getX(i);
            const y = position.getZ(i);
            newUVs[i * 2] = (x - minX) / rangeX;
            newUVs[i * 2 + 1] = (y - minY) / rangeY;
        }

        child.geometry.setAttribute('uv', new THREE.BufferAttribute(newUVs, 2));
    }

    // Texture caching system
    applyCachedTexture(child, imageUrl) {
        // Check if texture is already cached
        if (this.textureCache && this.textureCache[imageUrl]) {
            const texture = this.textureCache[imageUrl].clone();
            this.applyTextureToMesh(child, texture);
            return;
        }

        // Load and cache texture
        this.loadAndCacheTexture(imageUrl, (texture) => {
            this.applyTextureToMesh(child, texture);
        });
    }

    // Texture loading with caching
    loadAndCacheTexture(imageUrl, callback) {
        if (!this.textureCache) {
            this.textureCache = {};
        }

        const textureLoader = new THREE.TextureLoader();
        // Set crossOrigin to avoid CORS issues
        textureLoader.setCrossOrigin('anonymous');

        textureLoader.load(
            imageUrl,
            (texture) => {
                // Configure texture once
                texture.flipY = false;
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                texture.generateMipmaps = false; // Disable for better performance
                texture.minFilter = THREE.LinearFilter;
                texture.magFilter = THREE.LinearFilter;

                // Cache the texture
                this.textureCache[imageUrl] = texture;
                callback(texture);
            },
            undefined,
            (error) => {
                console.error('Error loading texture:', error);
                // Use fallback texture
                callback(this.createFallbackTexture());
            }
        );
    }

    // Apply texture to mesh
    applyTextureToMesh(child, texture) {
    this.resizeImageToFitScreen(texture.image.src, (resizedTexture) => {
        resizedTexture.wrapS = THREE.RepeatWrapping;
        resizedTexture.wrapT = THREE.RepeatWrapping;
        resizedTexture.flipY = false;
        resizedTexture.minFilter = THREE.LinearFilter;
        resizedTexture.magFilter = THREE.LinearFilter;

        child.material = new THREE.MeshBasicMaterial({
            map: resizedTexture,
            side: THREE.DoubleSide,
            toneMapped: false
        });
        child.material.needsUpdate = true;
    });
}


    // Create fallback texture for error cases
    createFallbackTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        // Create a simple gradient fallback
        const gradient = ctx.createLinearGradient(0, 0, 256, 256);
        gradient.addColorStop(0, '#cccccc');
        gradient.addColorStop(1, '#999999');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    // Preload textures for even faster switching
    async preloadTextures(imageUrls) {
        const promises = imageUrls.map(url => {
            return new Promise((resolve) => {
                this.loadAndCacheTexture(url, () => resolve());
            });
        });

        await Promise.all(promises);
        console.log('All textures preloaded');
    }

    resizeImageToFitScreen(imageUrl, callback) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function () {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Use original image dimensions
            canvas.width = img.width;
            canvas.height = img.height;

            // Draw image at full size
            ctx.drawImage(img, 0, 0);

            const texture = new THREE.CanvasTexture(canvas);
            texture.flipY = false;
            texture.encoding = THREE.sRGBEncoding;
            callback(texture);
        };
        img.src = imageUrl;
    }

    changeImage() {
        if (!this.model) {
            console.warn('Model not loaded yet.');
            return;
        }

        this.model.traverse((child) => {
            if (child.isMesh && child.name === 'tab_1') {
                this.displayGifAsVideo(glassesUrl, (texture) => {
                    texture.wrapS = THREE.RepeatWrapping;
                    texture.wrapT = THREE.RepeatWrapping;

                    child.material = new THREE.MeshBasicMaterial({
                        map: texture,
                        side: THREE.DoubleSide,
                        toneMapped: false
                    });

                    child.material.map.repeat.set(1, 1);
                    child.material.map.offset.set(0, 0);

                    child.material.needsUpdate = true;
                });
            }
        });
    }

    displayGifAsVideo(videoUrl, callback) {
        const video = document.createElement('video');
        video.src = videoUrl;
        video.loop = true;
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;

        video.addEventListener('loadeddata', () => {
            const texture = new THREE.VideoTexture(video);
            texture.wrapS = THREE.ClampToEdgeWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;
            texture.flipY = false;
            texture.encoding = THREE.sRGBEncoding;

            callback(texture);
        });

        video.play();
    }

    changeImageBag() {
        if (!this.model) {
            console.warn('Model not loaded yet.');
            return;
        }

        this.model.traverse((child) => {
            if (child.isMesh && child.name === 'tab_1') {
                this.resizeImageToFitScreen(bagUrl, (newTexture) => {
                    // Dispose of old texture
                    if (child.material.map) {
                        child.material.map.dispose();
                    }

                    // Apply settings
                    newTexture.wrapS = THREE.RepeatWrapping;
                    newTexture.wrapT = THREE.RepeatWrapping;

                    // Update material
                    child.material = new THREE.MeshBasicMaterial({
                        map: newTexture,
                        side: THREE.DoubleSide,
                        toneMapped: false
                    });
                    child.material.map.repeat.set(1, 1);
                    child.material.map.offset.set(0, 0);
                    child.material.map.wrapS = THREE.ClampToEdgeWrapping;
                    child.material.map.wrapT = THREE.ClampToEdgeWrapping;

                    child.material.needsUpdate = true;
                });
            }
        });
    }


    changeImageToProduct(imageUrl, logo = false, demonstratingType = 'tablet') {
        // if (!this.model) {
        //     const logoImg = this.shadowRoot.querySelector('.logo-image');
        //     if (logoImg) {
        //         if (logo) {
        //             logoImg.src = logoUrl;
        //         } else {
        //             logoImg.src = imageUrl;
        //         }
        //     }
        //     return;
        // }

        // Check if it's full screen (video) or tablet (image)
        if (demonstratingType == 'full-size' || !this.model) {
            this.displayFullScreenImage(imageUrl);
        } else if (demonstratingType == 'tablet') {
        this.applyCachedTexture(this.tab1Mesh, imageUrl);
            // this.displayOnTablet(imageUrl);
        }
    }

    displayOnTablet(imageUrl) {
        this.model.traverse((child) => {
            if (child.isMesh && child.name === 'tab_1') {
                this.resizeImageToFitScreen(imageUrl, (texture) => {
                    texture.wrapS = THREE.RepeatWrapping;
                    texture.wrapT = THREE.RepeatWrapping;

                    child.material = new THREE.MeshBasicMaterial({
                        map: texture,
                        side: THREE.DoubleSide,
                        toneMapped: false
                    });

                    child.material.needsUpdate = true;
                });
            }
        });
    }

    displayFullScreenImage(imageUrl) {
        // Remove any existing full screen image
        this.removeFullScreenImage();

        // Create image element
        const image = document.createElement('img');
        image.src = imageUrl;
        image.crossOrigin = 'anonymous'; // Handle CORS issues

        // Style the image to overlay the model
        image.style.position = 'absolute';
        image.style.top = '0';
        image.style.left = '0';
        image.style.width = '100%';
        image.style.height = '100%';
        image.style.objectFit = 'cover';
        image.style.zIndex = '10';
        image.style.pointerEvents = 'none'; // Allow interaction with model underneath

        // Add image to the container
        const container = this.shadowRoot.querySelector('.container') || this.shadowRoot;
        image.classList.add('fullscreen-image');
        container.appendChild(image);

        // Store reference for removal
        this.fullScreenImage = image;

        // Optional: Add loading and error handling
        image.onload = () => {
            console.log('Fullscreen image loaded successfully');
        };

        image.onerror = (error) => {
            console.error('Error loading fullscreen image:', error);
            this.removeFullScreenImage(); // Remove failed image
        };
    }

    removeFullScreenImage() {
        if (this.fullScreenImage) {
            this.fullScreenImage.remove();
            this.fullScreenImage = null;
        }

        // Also remove any existing fullscreen images
        const existingImages = this.shadowRoot.querySelectorAll('.fullscreen-image');
        existingImages.forEach(image => image.remove());
    }



    changeBackgroundImage(imageUrl) {
        const loader = new THREE.TextureLoader();
        loader.load(
            imageUrl,
            (texture) => {
                if ('SRGBColorSpace' in THREE) texture.colorSpace = THREE.SRGBColorSpace;
                else texture.encoding = THREE.sRGBEncoding;

                if (!this._bg) {
                    // если фон ещё не создан — создаём его
                    this._bg = {};
                    this._bg.scene = new THREE.Scene();
                    this._bg.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

                    const material = new THREE.MeshBasicMaterial({
                        map: texture,
                        depthTest: false,
                        depthWrite: false,
                        toneMapped: false
                    });

                    this._bg.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
                    this._bg.scene.add(this._bg.mesh);

                    this.renderer.autoClear = false;

                    this._bg.updateCover = () => {
                        const size = this.renderer.getSize(new THREE.Vector2());
                        const viewAspect = size.x / size.y;
                        const imgAspect = texture.image.width / texture.image.height;

                        let sx = 1, sy = 1;
                        if (viewAspect > imgAspect) {
                            sx = viewAspect / imgAspect;
                        } else {
                            sy = imgAspect / viewAspect;
                        }
                        this._bg.mesh.scale.set(sx, sy, 1);
                    };

                    this._bg.updateCover();
                    window.addEventListener('resize', this._bg.updateCover);

                    // Перехватываем render
                    const originalRender = this.renderer.render.bind(this.renderer);
                    this.renderer.render = (scene, camera) => {
                        this.renderer.clear();
                        originalRender(this._bg.scene, this._bg.camera);
                        originalRender(scene, camera);
                    };
                } else {
                    // фон уже есть — просто меняем текстуру
                    this._bg.mesh.material.map = texture;
                    this._bg.mesh.material.needsUpdate = true;
                    this._bg.updateCover && this._bg.updateCover();
                }
            },
            undefined,
            (err) => {
                console.error('Ошибка загрузки фона:', err);
            }
        );
    }


    setupModelMaterials(model) {
        model.traverse((node) => {
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;

                if (node.material?.isMeshStandardMaterial) {
                    node.material.metalness = 0.1;
                    node.material.roughness = 0.8;
                    node.material.needsUpdate = true;
                }
            }
        });
    }

    clearModel() {
        if (this.model) {
            this.scene.remove(this.model);
            this.model.traverse((node) => {
                if (node.isMesh) {
                    node.geometry.dispose();
                    if (node.material) {
                        if (Array.isArray(node.material)) {
                            node.material.forEach(material => material.dispose());
                        } else {
                            node.material.dispose();
                        }
                    }
                }
            });
            this.model = null;
        }

        if (this.mixer) {
            this.mixer.stopAllAction();
            this.mixer = null;
        }

        this.animations.clear();
        this.currentAction = null;

        // Reset camera distance for new model
        this.initialCameraDistance = null;
    }

    setupAnimations(animations) {
        if (!animations || animations.length === 0) return;

        this.mixer = new THREE.AnimationMixer(this.model);
        this.animations.clear();

        animations.forEach((clip) => {
            const action = this.mixer.clipAction(clip);
            this.animations.set(clip.name, action);
        });

        this.dispatchEvent(new CustomEvent('animations-loaded', {
            detail: { animations: Array.from(this.animations.keys()) }
        }));
    }

    adjustCameraToModel() {
        if (!this.model) return;

        // Calculate and store model bounds and camera distance
        this.updateCameraView();

        // Set flag that camera was auto-adjusted
        this.cameraAutoAdjusted = true;
    }

    playBlendedAnimation(primaryAnimation, secondaryAnimation, primaryWeight = 0.7) {
        if (!this.model) return;
        if (!this.animations.has(primaryAnimation) || !this.animations.has(secondaryAnimation)) {
            console.warn(`One of the animations not found: ${primaryAnimation}, ${secondaryAnimation}`);
            return;
        }

        const primaryAction = this.animations.get(primaryAnimation);
        const secondaryAction = this.animations.get(secondaryAnimation);

        // Stop current animations
        if (this.currentAction && this.currentAction !== primaryAction && this.currentAction !== secondaryAction) {
            this.currentAction.fadeOut(this.transitionTime / 1000);
        }

        // Set up primary animation (speaking)
        primaryAction.reset();
        primaryAction.setLoop(THREE.LoopRepeat);
        primaryAction.play();

        // Set up secondary animation (emotion)
        secondaryAction.reset();
        secondaryAction.setEffectiveWeight(primaryWeight);
        secondaryAction.play();

        // Store both actions
        this.currentAction = primaryAction;
        this.currentSecondaryAction = secondaryAction;

        // const currentAnimationEl = this.shadowRoot.querySelector('#current-animation');
        // currentAnimationEl.textContent = `Playing: ${primaryAnimation} + ${secondaryAnimation}`;
    }

    // Add method to stop blended animations
    stopBlendedAnimation() {
        if (this.currentAction) {
            this.currentAction.fadeOut(this.transitionTime / 1000);
            this.currentAction = null;
        }
        if (this.currentSecondaryAction) {
            this.currentSecondaryAction.fadeOut(this.transitionTime / 1000);
            this.currentSecondaryAction = null;
        }
    }

    playAnimation(name, loop = false) {
        if (!this.model) return;
        if (!this.animations.has(name)) {
            console.warn(`Animation "${name}" not found`);
            return;
        }

        const newAction = this.animations.get(name);

        // Unsubscribe from previous animation finished event
        if (this.currentAction) {
            this.currentAction.off?.('finished');
        }

        if (this.currentAction && this.currentAction !== newAction) {
            this.currentAction.fadeOut(this.transitionTime / 1000);
            newAction.reset().fadeIn(this.transitionTime / 1000);
        } else {
            newAction.reset();
        }

        newAction.setLoop(
            name === 'just_speaking' || name === 'neutral'
                ? THREE.LoopRepeat
                : THREE.LoopOnce
        );
        newAction.clampWhenFinished = true;
        newAction.play();

        // If animation is not looped - after completion, play "neutral"
        if (newAction.loop === THREE.LoopOnce) {
            newAction.getMixer().addEventListener('finished', (e) => {
                if (e.action === newAction) {
                    this.playAnimation('neutral', true);
                }
            });
        }

        this.currentAction = newAction;

        // const currentAnimationEl = this.shadowRoot.querySelector('#current-animation');
        // currentAnimationEl.textContent = `Playing: ${name}`;

        this.dispatchEvent(new CustomEvent('animation-changed', {
            detail: { animation: name }
        }));
    }

    stopAnimation() {
        if (this.currentAction) {
            this.currentAction.fadeOut(this.transitionTime / 1000);
            this.currentAction = null;

            // const currentAnimationEl = this.shadowRoot.querySelector('#current-animation');
            // currentAnimationEl.textContent = 'No animation';
        }
    }

    pauseAnimation() {
        if (this.currentAction) {
            this.currentAction.paused = true;
        }
    }

    resumeAnimation() {
        if (this.currentAction) {
            this.currentAction.paused = false;
        }
    }

    getAnimations() {
        return Array.from(this.animations.keys());
    }

    setTransitionTime(time) {
        this.transitionTime = time;
        this.setAttribute('transition-time', time.toString());
    }

    // Asset loading utilities
    async loadFromAssets(modelPath) {
        const basePath = '/models/';
        const modelUrl = basePath + modelPath;

        return await this.loadModel(modelUrl);
    }

    playBlendedAnimationSimple(mouthAnimation, bodyAnimation) {
        if (!this.model) return;
        if (!this.animations.has(mouthAnimation) || !this.animations.has(bodyAnimation)) {
            console.warn(`One of the animations not found: ${mouthAnimation}, ${bodyAnimation}`);
            return;
        }

        // Function to filter mouth animation tracks to only face/mouth bones
        const filterMouthAnimation = (originalClip, allowedBones) => {
            const filteredTracks = originalClip.tracks.filter(track => {
                const trackNameLower = track.name.toLowerCase();
                return allowedBones.some(boneName => trackNameLower.includes(boneName.toLowerCase()));
            });
            return new THREE.AnimationClip(originalClip.name, originalClip.duration, filteredTracks);
        };

        // Adjust this list based on your model's bone names
        const allowedMouthBones = [
            "jaw", "mouth", "upperlip", "lowerlip",
            "lipupper", "liplower", "teeth", "tongue"
        ];

        if (bodyAnimation == 'demonstrating') {
            this.playAnimation('demonstrating.001', false);
            bodyAnimation = 'demonstrating.002';
        }


        // Filter the mouth animation clip
        const mouthClip = this.animations.get(mouthAnimation)._clip;
        const filteredMouthClip = filterMouthAnimation(mouthClip, allowedMouthBones);

        // Get actions from filtered mouth and normal body animations
        const mouthAction = this.mixer.clipAction(filteredMouthClip);
        const bodyAction = this.animations.get(bodyAnimation);

        if (this.currentAction) {
            this.currentAction.fadeOut(0.1);
        }
        if (this.currentSecondaryAction) {
            this.currentSecondaryAction.fadeOut(0.1);
        }
        // Reset and configure
        mouthAction.reset();
        mouthAction.setLoop(THREE.LoopRepeat);
        mouthAction.setEffectiveWeight(1.0);
        mouthAction.play();

        bodyAction.reset();
        bodyAction.setLoop(THREE.LoopRepeat ? bodyAnimation == 'demonstrating.002' : THREE.LoopOnce);
        bodyAction.setEffectiveWeight(1.0);
        bodyAction.play();


        if (bodyAction.loop === THREE.LoopOnce) {
            bodyAction.getMixer().addEventListener('finished', (e) => {
                if (e.action === bodyAction) {
                    this.playAnimation('just_speaking', true);
                }
            });
        }

        this.currentAction = mouthAction;
        this.currentSecondaryAction = bodyAction;

        // UI update
        // const currentAnimationEl = this.shadowRoot.querySelector('#current-animation');
        // currentAnimationEl.textContent = `Playing blended: ${mouthAnimation} + ${bodyAnimation}`;
    }


    // Updated function for updating animation in your render loop
    updateAnimations(deltaTime) {
        if (this.mixer) {
            this.mixer.update(deltaTime);
        }

        // Update custom mixer if used
        if (this.customMixer) {
            this.customMixer.update(deltaTime);
        }
    }
}

// Register the custom element
customElements.define('threejs-animation-viewer', ThreeJSAnimationViewer)

// Export for module usage
export { ThreeJSAnimationViewer }
// js/emotion-controller.js

import modelUrl from '@/assets/models/john_animation.glb?url'
export default class EmotionController {
    constructor(viewerOrElement = null) {
    // 1) Accept an actual DOM element...
    if (viewerOrElement instanceof HTMLElement) {
      this.viewer = viewerOrElement;

    // 2) ...or a selector string
    } else if (typeof viewerOrElement === 'string') {
      this.viewer = document.querySelector(viewerOrElement);

    // 3) ...or nothing
    } else {
      this.viewer = null;
    }

  this.currentEmotion = 'neutral';
        this.isInitialized = false;
        this.queuedEmotions = [];
        
        // Animation mapping
        this.animationMap = {
            'thinking': 'thinking',
            'neutral': 'neitral',
            'speaking': 'speaking',
        };
        
        // Asset paths
        this.assetPaths = {
            model: 'john_animation.glb',
            hair: 'hair.glb',
        };
        
        if (this.viewer) {
            this.setupEventListeners();
        }
    }
    
    setupEventListeners() {
        if (!this.viewer) {
            console.error('Animation viewer not found');
            return;
        }
        
        // Listen for viewer events
        this.viewer.addEventListener('animations-loaded', (event) => {
            console.log('Available animations:', event.detail.animations);
            this.availableAnimations = event.detail.animations;
            this.processQueuedEmotions();
        });
        
        this.viewer.addEventListener('animation-changed', (event) => {
            console.log('Animation changed to:', event.detail.animation);
        });
        
        // Listen for API events
        document.addEventListener('emotion-update', (event) => {
            this.handleEmotionUpdate(event.detail);
        });
        
        document.addEventListener('bot-response', (event) => {
            this.handleBotResponse(event.detail);
        });
    }
    
    async initialize() {
        if (this.isInitialized) return;
        
        if (!this.viewer) {
            throw new Error('Animation viewer not found');
        }
        
        try {
            console.log('Initializing emotion controller...');
            
            // Set up event listeners if not already done
            if (!this.viewer.hasEventListeners) {
                this.setupEventListeners();
                this.viewer.hasEventListeners = true;
            }
            
            // Load model and hair - use the correct method name
            await this.viewer.loadModel(
                modelUrl
            );
            
            // Start with neutral emotion
            this.playEmotion('neutral');
            
            this.isInitialized = true;
            console.log('Emotion controller initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize emotion controller:', error);
            throw error;
        }
    }
    
    processQueuedEmotions() {
        // Process any emotions that were queued before initialization
        this.queuedEmotions.forEach(emotion => {
            this.playEmotion(emotion);
        });
        this.queuedEmotions = [];
    }
    
    playEmotion(emotion) {
        if (!this.isInitialized) {
            this.queuedEmotions.push(emotion);
            return;
        }
        
        const animation = this.animationMap[emotion];
        if (!animation) {
            console.warn(`No animation mapped for emotion: ${emotion}`);
            return;
        }
        
        if (this.currentEmotion !== emotion) {
            this.viewer.playAnimation(animation);
            this.currentEmotion = emotion;
            
            // Dispatch emotion change event
            document.dispatchEvent(new CustomEvent('emotion-changed', {
                detail: { emotion, animation }
            }));
        }
    }
    
    handleEmotionUpdate(data) {
        const { emotion, duration } = data;
        
        this.playEmotion(emotion);
        
        // Auto-return to neutral after duration
        if (duration) {
            setTimeout(() => {
                this.playEmotion('neutral');
            }, duration);
        }
    }
    
    handleBotResponse(data) {
        const { emotion, text, isSpeaking, speechDuration } = data;
        
        if (isSpeaking) {
            // Play talking animation
            this.viewer.playAnimation('speaking');
            
            // Return to emotion after speaking
            setTimeout(() => {
                this.playEmotion(emotion || 'neutral');
            }, speechDuration || 3000);
        } else {
            this.playEmotion(emotion || 'neutral');
        }
    }
    
    // Public API methods
    setEmotion(emotion, duration = null) {
        this.handleEmotionUpdate({ emotion, duration });
    }
    
    addEmotionMapping(emotion, animation) {
        this.animationMap[emotion] = animation;
    }
    
    getAvailableEmotions() {
        return Object.keys(this.animationMap);
    }
    
    getCurrentEmotion() {
        return this.currentEmotion;
    }
    
    setTransitionTime(time) {
        this.viewer.setTransitionTime(time);
    }
    
    // Asset management
    async loadCustomModel(modelPath, hairPath = null) {
        this.assetPaths.model = modelPath;
        if (hairPath) {
            this.assetPaths.hair = hairPath;
        }
        
        await this.viewer.loadModel(
            `/models/${this.assetPaths.model}`,
            hairPath ? `/models/${this.assetPaths.hair}` : null
        );
    }
    
    // Animation control
    pauseAnimation() {
        this.viewer.pauseAnimation();
    }
    
    resumeAnimation() {
        this.viewer.resumeAnimation();
    }
    
    stopAnimation() {
        this.viewer.stopAnimation();
        this.currentEmotion = 'neutral';
    }
}
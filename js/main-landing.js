/**
 * ====================================
 * LANDING PAGE - LIVING INTERFACE
 * 50 Colorful Rectangles Animation
 * No gradients, white background
 * ====================================
 */

class LivingInterface {
    constructor() {
        this.rectangles = [];
        this.container = null;
        this.center = { x: 0, y: 0 };
        this.mouse = { x: 0, y: 0 };
        this.animationId = null;
        this.isIdle = true;
        this.idleTimer = 0;
        this.lastTime = 0;
        
        // Configuration
        this.config = {
            numRectangles: 50,
            maxDisplacement: 80,
            responseSpeed: 0.08,
            idleBreathSpeed: 0.002,
            idleBreathAmplitude: 8,
            compressionStrength: 0.3
        };
        
        // 20 vibrant colors (solid, no gradients)
        this.colors = [
            '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
            '#EC4899', '#06B6D4', '#F97316', '#14B8A6', '#6366F1',
            '#84CC16', '#0EA5E9', '#D946EF', '#F43F5E', '#22C55E',
            '#A855F7', '#FACC15', '#2DD4BF', '#FB7185', '#38BDF8'
        ];
        
        // Size variations
        this.sizes = [
            { w: 40, h: 40 },
            { w: 60, h: 60 },
            { w: 80, h: 80 },
            { w: 100, h: 50 },
            { w: 50, h: 100 },
            { w: 120, h: 40 },
            { w: 40, h: 120 },
            { w: 70, h: 70 },
            { w: 90, h: 45 },
            { w: 45, h: 90 }
        ];
        
        this.state = {
            breathingPhase: 0,
            scrollProgress: 0
        };
        
        this.init();
    }

    init() {
        this.container = document.getElementById('rectangles-container');
        if (!this.container) {
            console.error('Rectangles container not found');
            return;
        }
        
        this.calculateCenter();
        this.createRectangles();
        this.setupEventListeners();
        this.startAnimationLoop();
        
        console.log('Living Interface initialized with', this.config.numRectangles, 'rectangles');
    }

    calculateCenter() {
        const hero = document.getElementById('hero');
        if (hero) {
            const rect = hero.getBoundingClientRect();
            this.center = {
                x: rect.width / 2,
                y: rect.height / 2
            };
        } else {
            this.center = {
                x: window.innerWidth / 2,
                y: window.innerHeight / 2
            };
        }
        this.mouse = { ...this.center };
    }

    createRectangles() {
        // Clear existing
        this.container.innerHTML = '';
        this.rectangles = [];
        
        for (let i = 0; i < this.config.numRectangles; i++) {
            const rect = this.createSingleRectangle(i);
            this.container.appendChild(rect.element);
            this.rectangles.push(rect);
        }
    }

    createSingleRectangle(index) {
        const element = document.createElement('div');
        element.className = 'rect';
        
        // Random color from palette
        const color = this.colors[index % this.colors.length];
        
        // Random size variation
        const sizeVariant = this.sizes[index % this.sizes.length];
        
        // Position rectangles on LEFT and RIGHT sides only (not in center)
        const isLeftSide = index % 2 === 0; // Alternate between left and right
        const verticalPosition = (index / this.config.numRectangles) * window.innerHeight;
        
        let baseX, baseY;
        if (isLeftSide) {
            // Left side: 0 to 30% of screen width
            baseX = Math.random() * (this.center.x * 0.6);
            baseY = verticalPosition + (Math.random() - 0.5) * 200;
        } else {
            // Right side: 70% to 100% of screen width
            baseX = this.center.x * 1.4 + Math.random() * (this.center.x * 0.6);
            baseY = verticalPosition + (Math.random() - 0.5) * 200;
        }
        
        // Apply styles
        element.style.width = sizeVariant.w + 'px';
        element.style.height = sizeVariant.h + 'px';
        element.style.backgroundColor = color;
        element.style.left = baseX + 'px';
        element.style.top = baseY + 'px';
        element.style.opacity = 0.6 + Math.random() * 0.4;
        element.style.borderRadius = (8 + Math.random() * 16) + 'px';
        element.style.zIndex = Math.floor(Math.random() * 20);
        
        // Random rotation
        const rotation = Math.random() * 30 - 15;
        
        return {
            element,
            index,
            baseX,
            baseY,
            width: sizeVariant.w,
            height: sizeVariant.h,
            currentX: 0,
            currentY: 0,
            targetX: 0,
            targetY: 0,
            rotation,
            depth: 0.3 + Math.random() * 0.7, // How much it responds to cursor
            breathOffset: Math.random() * Math.PI * 2
        };
    }

    setupEventListeners() {
        // Mouse movement
        document.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            this.isIdle = false;
            this.idleTimer = 0;
        }, { passive: true });

        // Touch movement
        document.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0) {
                this.mouse.x = e.touches[0].clientX;
                this.mouse.y = e.touches[0].clientY;
                this.isIdle = false;
                this.idleTimer = 0;
            }
        }, { passive: true });

        // Mouse leave - return to center
        document.addEventListener('mouseleave', () => {
            this.isIdle = true;
        });

        // Scroll events
        window.addEventListener('scroll', () => {
            this.handleScroll();
        }, { passive: true });

        // Resize
        window.addEventListener('resize', () => {
            this.calculateCenter();
        }, { passive: true });
    }

    handleScroll() {
        const scrollY = window.scrollY;
        const heroHeight = document.getElementById('hero')?.offsetHeight || window.innerHeight;
        
        this.state.scrollProgress = Math.min(1, scrollY / (heroHeight * 0.5));
        
        // Fade and scale rectangles on scroll
        this.rectangles.forEach((rect, i) => {
            const delay = i * 0.02;
            const progress = Math.max(0, this.state.scrollProgress - delay);
            const opacity = Math.max(0, 1 - progress * 1.5);
            const scale = Math.max(0.5, 1 - progress * 0.3);
            
            rect.element.style.opacity = opacity * (0.6 + Math.random() * 0.4);
            rect.element.style.transform = `translate(${rect.currentX}px, ${rect.currentY}px) scale(${scale}) rotate(${rect.rotation}deg)`;
        });
    }

    updateIdleAnimation() {
        this.state.breathingPhase += this.config.idleBreathSpeed;
        
        this.rectangles.forEach((rect) => {
            // Breathing effect - gentle floating
            const breathX = Math.sin(this.state.breathingPhase + rect.breathOffset) * this.config.idleBreathAmplitude;
            const breathY = Math.cos(this.state.breathingPhase * 0.7 + rect.breathOffset) * this.config.idleBreathAmplitude * 0.6;
            
            // Smooth interpolation
            rect.currentX += (breathX - rect.currentX) * 0.02;
            rect.currentY += (breathY - rect.currentY) * 0.02;
            
            // Apply transform
            rect.element.style.transform = `translate(${rect.currentX}px, ${rect.currentY}px) rotate(${rect.rotation}deg)`;
        });
    }

    updateCursorInteraction() {
        // Calculate vector from center to mouse
        const dx = this.mouse.x - this.center.x;
        const dy = this.mouse.y - this.center.y;
        
        // Normalize distance
        const distance = Math.sqrt(dx * dx + dy * dy);
        const maxDistance = Math.min(this.center.x, this.center.y);
        const normalizedDistance = Math.min(distance / maxDistance, 1);
        
        // Direction unit vector
        const dirX = distance > 0 ? dx / distance : 0;
        const dirY = distance > 0 ? dy / distance : 0;
        
        this.rectangles.forEach((rect) => {
            // Calculate displacement based on depth and distance
            const displacement = normalizedDistance * this.config.maxDisplacement * rect.depth;
            
            rect.targetX = dirX * displacement;
            rect.targetY = dirY * displacement;
            
            // Smooth movement
            rect.currentX += (rect.targetX - rect.currentX) * this.config.responseSpeed;
            rect.currentY += (rect.targetY - rect.currentY) * this.config.responseSpeed;
            
            // Compression effect - rectangles closer to cursor compress
            let scaleX = 1;
            let scaleY = 1;
            
            if (normalizedDistance > 0.2) {
                const compression = (normalizedDistance - 0.2) * this.config.compressionStrength * rect.depth;
                scaleX = 1 - compression * Math.abs(dirX) * 0.3;
                scaleY = 1 - compression * Math.abs(dirY) * 0.3;
            }
            
            // Apply transform
            rect.element.style.transform = `translate(${rect.currentX}px, ${rect.currentY}px) scale(${scaleX}, ${scaleY}) rotate(${rect.rotation}deg)`;
        });
    }

    startAnimationLoop() {
        const animate = (currentTime) => {
            // Delta time calculation
            const deltaTime = currentTime - this.lastTime;
            this.lastTime = currentTime;
            
            // Update idle timer (approximately 60fps)
            this.idleTimer++;
            if (this.idleTimer > 180) { // ~3 seconds
                this.isIdle = true;
            }
            
            // Only animate if not scrolled too far
            if (this.state.scrollProgress < 0.8) {
                if (this.isIdle) {
                    this.updateIdleAnimation();
                } else {
                    this.updateCursorInteraction();
                }
            }
            
            this.animationId = requestAnimationFrame(animate);
        };
        
        this.animationId = requestAnimationFrame(animate);
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}

// Navigation scroll effect
class Navigation {
    constructor() {
        this.nav = document.querySelector('.nav');
        this.init();
    }

    init() {
        if (!this.nav) return;
        
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                this.nav.classList.add('scrolled');
            } else {
                this.nav.classList.remove('scrolled');
            }
        }, { passive: true });
    }
}

// Smooth scroll for anchor links
class SmoothScroll {
    constructor() {
        this.init();
    }

    init() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(anchor.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    }
}

// Intersection Observer for animations
class ScrollAnimations {
    constructor() {
        this.init();
    }

    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        // Observe elements with animation class
        document.querySelectorAll('.animate-on-scroll').forEach(el => {
            observer.observe(el);
        });
    }
}

// Features Section Scroll Animation
class FeaturesScrollAnimation {
    constructor() {
        this.featuresSection = document.querySelector('.features-animated');
        this.sectionNumber = document.querySelector('.features-animated .section-number');
        this.sectionTitle = document.querySelector('.features-animated .section-title');
        this.words = document.querySelectorAll('.features-animated .section-subtitle .word');
        this.featureItems = document.querySelectorAll('.features-animated .feature-item');
        this.progressBar = document.querySelector('.features-progress');
        this.progressFill = document.querySelector('.features-progress-fill');
        
        this.isInView = false;
        this.headerAnimated = false;
        this.lastScrollY = 0;
        
        if (this.featuresSection) {
            this.init();
        }
    }

    init() {
        // Create intersection observer for section entry
        this.setupObserver();
        
        // Scroll listener for continuous animations
        window.addEventListener('scroll', () => this.onScroll(), { passive: true });
        
        console.log('Features Scroll Animation initialized');
    }

    setupObserver() {
        // Observer for when section comes into view
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                this.isInView = entry.isIntersecting;
                
                if (this.isInView && !this.headerAnimated) {
                    this.animateHeader();
                }
                
                // Show/hide progress bar
                if (this.progressBar) {
                    this.progressBar.classList.toggle('visible', this.isInView);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '-100px 0px -100px 0px'
        });

        sectionObserver.observe(this.featuresSection);
    }

    animateHeader() {
        this.headerAnimated = true;
        
        // Animate section number (scale up)
        setTimeout(() => {
            if (this.sectionNumber) {
                this.sectionNumber.classList.add('animate-scale');
            }
        }, 100);

        // Animate title (blur to clear)
        setTimeout(() => {
            if (this.sectionTitle) {
                this.sectionTitle.classList.add('animate-blur-clear');
            }
        }, 400);

        // Animate words (typewriter effect)
        this.words.forEach((word, index) => {
            setTimeout(() => {
                word.classList.add('visible');
            }, 800 + (index * 100)); // Stagger each word by 100ms
        });
    }

    onScroll() {
        if (!this.isInView) return;

        const scrollY = window.scrollY;
        const sectionTop = this.featuresSection.offsetTop;
        const sectionHeight = this.featuresSection.offsetHeight;
        const viewportHeight = window.innerHeight;
        
        // Calculate scroll progress within the section
        const sectionStart = sectionTop - viewportHeight;
        const sectionEnd = sectionTop + sectionHeight;
        const totalScrollDistance = sectionEnd - sectionStart;
        const currentProgress = (scrollY - sectionStart) / totalScrollDistance;
        const clampedProgress = Math.max(0, Math.min(1, currentProgress));

        // Update progress bar
        if (this.progressFill) {
            this.progressFill.style.height = `${clampedProgress * 100}%`;
        }

        // Animate each feature item based on scroll position
        this.animateFeatureItems(clampedProgress);

        this.lastScrollY = scrollY;
    }

    animateFeatureItems(overallProgress) {
        const itemCount = this.featureItems.length;
        
        this.featureItems.forEach((item, index) => {
            // Calculate the scroll range for this specific item
            // Each item takes up a portion of the scroll
            const itemStartProgress = (index / itemCount) * 0.7; // Start at different points
            const itemEndProgress = ((index + 1) / itemCount) * 0.7 + 0.15;
            
            // Normalize progress for this item (0 to 1)
            let itemProgress = 0;
            if (overallProgress >= itemStartProgress) {
                itemProgress = (overallProgress - itemStartProgress) / (itemEndProgress - itemStartProgress);
                itemProgress = Math.min(1, Math.max(0, itemProgress));
            }

            // Phase 1: Vertical bar animation (0% - 40%)
            if (itemProgress > 0) {
                item.classList.add('animate-vertical');
            } else {
                item.classList.remove('animate-vertical');
            }

            // Phase 2: Horizontal bar animation (40% - 70%)
            if (itemProgress > 0.4) {
                item.classList.add('animate-horizontal');
            } else {
                item.classList.remove('animate-horizontal');
            }

            // Phase 3: Content fade in (60% - 100%)
            if (itemProgress > 0.6) {
                item.classList.add('animate-content');
            } else {
                item.classList.remove('animate-content');
            }

            // Apply dynamic transform based on progress
            const verticalBar = item.querySelector('.feature-vertical-bar');
            if (verticalBar && itemProgress > 0 && itemProgress < 0.4) {
                const barProgress = itemProgress / 0.4;
                verticalBar.style.transform = `scaleY(${barProgress})`;
            }
        });
    }

    // Reset animations (useful for re-triggering)
    reset() {
        this.headerAnimated = false;
        
        if (this.sectionNumber) {
            this.sectionNumber.classList.remove('animate-scale');
        }
        if (this.sectionTitle) {
            this.sectionTitle.classList.remove('animate-blur-clear');
        }
        this.words.forEach(word => word.classList.remove('visible'));
        this.featureItems.forEach(item => {
            item.classList.remove('animate-vertical', 'animate-horizontal', 'animate-content');
        });
    }
}

// Technology Section Scroll Animation (Right to Left)
class TechnologyScrollAnimation {
    constructor() {
        this.techSection = document.querySelector('.technology-animated');
        this.sectionNumber = document.querySelector('.technology-animated .section-number');
        this.sectionTitle = document.querySelector('.technology-animated .section-title');
        this.words = document.querySelectorAll('.technology-animated .section-subtitle .word');
        this.techItems = document.querySelectorAll('.technology-animated .tech-item');
        this.progressBar = document.querySelector('.technology-progress');
        this.progressFill = document.querySelector('.technology-progress-fill');
        
        this.isInView = false;
        this.headerAnimated = false;
        this.lastScrollY = 0;
        
        if (this.techSection) {
            this.init();
        }
    }

    init() {
        this.setupObserver();
        window.addEventListener('scroll', () => this.onScroll(), { passive: true });
        console.log('Technology Scroll Animation initialized');
    }

    setupObserver() {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                this.isInView = entry.isIntersecting;
                
                if (this.isInView && !this.headerAnimated) {
                    this.animateHeader();
                }
                
                if (this.progressBar) {
                    this.progressBar.classList.toggle('visible', this.isInView);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '-100px 0px -100px 0px'
        });

        sectionObserver.observe(this.techSection);
    }

    animateHeader() {
        this.headerAnimated = true;
        
        setTimeout(() => {
            if (this.sectionNumber) {
                this.sectionNumber.classList.add('animate-scale');
            }
        }, 100);

        setTimeout(() => {
            if (this.sectionTitle) {
                this.sectionTitle.classList.add('animate-blur-clear');
            }
        }, 400);

        this.words.forEach((word, index) => {
            setTimeout(() => {
                word.classList.add('visible');
            }, 800 + (index * 100));
        });
    }

    onScroll() {
        if (!this.isInView) return;

        const scrollY = window.scrollY;
        const sectionTop = this.techSection.offsetTop;
        const sectionHeight = this.techSection.offsetHeight;
        const viewportHeight = window.innerHeight;
        
        const sectionStart = sectionTop - viewportHeight;
        const sectionEnd = sectionTop + sectionHeight;
        const totalScrollDistance = sectionEnd - sectionStart;
        const currentProgress = (scrollY - sectionStart) / totalScrollDistance;
        const clampedProgress = Math.max(0, Math.min(1, currentProgress));

        if (this.progressFill) {
            this.progressFill.style.height = `${clampedProgress * 100}%`;
        }

        this.animateTechItems(clampedProgress);
        this.lastScrollY = scrollY;
    }

    animateTechItems(overallProgress) {
        const itemCount = this.techItems.length;
        
        this.techItems.forEach((item, index) => {
            const itemStartProgress = (index / itemCount) * 0.6;
            const itemEndProgress = ((index + 1) / itemCount) * 0.6 + 0.2;
            
            let itemProgress = 0;
            if (overallProgress >= itemStartProgress) {
                itemProgress = (overallProgress - itemStartProgress) / (itemEndProgress - itemStartProgress);
                itemProgress = Math.min(1, Math.max(0, itemProgress));
            }

            if (itemProgress > 0) {
                item.classList.add('animate-vertical');
            } else {
                item.classList.remove('animate-vertical');
            }

            if (itemProgress > 0.4) {
                item.classList.add('animate-horizontal');
            } else {
                item.classList.remove('animate-horizontal');
            }

            if (itemProgress > 0.6) {
                item.classList.add('animate-content');
            } else {
                item.classList.remove('animate-content');
            }

            const verticalBar = item.querySelector('.tech-vertical-bar');
            if (verticalBar && itemProgress > 0 && itemProgress < 0.4) {
                const barProgress = itemProgress / 0.4;
                verticalBar.style.transform = `scaleY(${barProgress})`;
            }
        });
    }

    reset() {
        this.headerAnimated = false;
        
        if (this.sectionNumber) {
            this.sectionNumber.classList.remove('animate-scale');
        }
        if (this.sectionTitle) {
            this.sectionTitle.classList.remove('animate-blur-clear');
        }
        this.words.forEach(word => word.classList.remove('visible'));
        this.techItems.forEach(item => {
            item.classList.remove('animate-vertical', 'animate-horizontal', 'animate-content');
        });
    }
}

// Hero Text Morphing Animation (Without -> NO -> Beyond)
class HeroTextMorph {
    constructor() {
        this.element = document.querySelector('.hero-text-morph');
        if (!this.element) return;
        
        this.state = 0; // 0: Without, 1: NO, 2: Beyond
        this.states = ['without', 'no', 'beyond'];
        this.texts = ['Without', 'NO', 'Beyond'];
        
        this.init();
    }
    
    init() {
        this.splitText();
        this.element.addEventListener('mouseenter', () => this.onHover());
        this.element.addEventListener('mouseleave', () => this.onLeave());
    }
    
    splitText() {
        const text = this.element.textContent;
        this.element.innerHTML = '';
        text.split('').forEach(char => {
            const span = document.createElement('span');
            span.className = 'char';
            span.textContent = char;
            this.element.appendChild(span);
        });
    }
    
    onHover() {
        if (this.state === 0 || this.state === 2) {
            // Chaos states (Without / Beyond)
            const chars = this.element.querySelectorAll('.char');
            chars.forEach(char => {
                // Random float values for explosion
                const tx = (Math.random() - 0.5) * 40; // Horizontal spread
                const ty = (Math.random() - 0.5) * 40; // Vertical spread
                const r = (Math.random() - 0.5) * 50;  // Rotation
                
                char.style.setProperty('--tx', `${tx}px`);
                char.style.setProperty('--ty', `${ty}px`);
                char.style.setProperty('--r', `${r}deg`);
            });
            this.element.classList.add('expanding');
        } else if (this.state === 1) {
            // NO state (vertical split)
            this.element.classList.add('expanding-vertical');
        }
    }
    
    onLeave() {
        // Start contraction
        this.element.classList.remove('expanding', 'expanding-vertical');
        
        // Morph to next state as it contracts
        // Added partial timeout to allow contraction to visibly start before fading out
        setTimeout(() => {
            this.morphToNextState();
        }, 200); 
    }
    
    morphToNextState() {
        // Fade out
        this.element.classList.add('morphing');
        
        setTimeout(() => {
            // Update State
            this.state = (this.state + 1) % 3;
            
            // Update Content
            this.element.dataset.state = this.states[this.state];
            this.element.textContent = this.texts[this.state];
            this.splitText();
            
            // Fade in
            this.element.classList.remove('morphing');
        }, 200);
    }
}

// Stats counter animation
class StatsCounter {
    constructor() {
        this.init();
    }

    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.animateValue(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        document.querySelectorAll('.stat-number').forEach(el => {
            observer.observe(el);
        });
    }

    animateValue(element) {
        const target = parseInt(element.dataset.value) || 0;
        const suffix = element.dataset.suffix || '';
        const duration = 2000;
        const start = 0;
        const startTime = performance.now();

        const update = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const current = Math.floor(start + (target - start) * easeOutQuart);
            
            element.textContent = current.toLocaleString() + suffix;
            
            if (progress < 1) {
                requestAnimationFrame(update);
            }
        };

        requestAnimationFrame(update);
    }
}

// Initialize everything when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Initialize Living Interface (main animation)
    window.livingInterface = new LivingInterface();
    
    // Initialize other components
    new Navigation();
    new SmoothScroll();
    new ScrollAnimations();
    new FeaturesScrollAnimation();
    new TechnologyScrollAnimation();
    new HeroTextMorph();
    new StatsCounter();
    
    console.log('Landing page initialized!');
});

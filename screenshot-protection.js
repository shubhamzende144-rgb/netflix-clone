// ============================================
// 🔒 SCREENSHOT ATTEMPT DETECTION & WARNING
// ============================================

class ScreenshotProtection {
    constructor() {
        this.userUID = null;
        this.initializeUser();
        this.createWarningOverlay();
        this.setupScreenshotDetection();
    }

    // Get user UID from Firebase
    initializeUser() {
        if (typeof firebase !== 'undefined' && firebase.auth) {
            firebase.auth().onAuthStateChanged((user) => {
                this.userUID = user ? user.uid : 'guest';
            });
        } else {
            this.userUID = 'guest';
        }
    }

    // Create warning overlay
    createWarningOverlay() {
        const overlay = document.createElement('div');
        overlay.id = 'screenshot-warning-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.85);
            z-index: 99999;
            display: none;
            justify-content: center;
            align-items: center;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
        `;
        
        overlay.innerHTML = `
            <div style="
                background: rgba(20, 20, 20, 0.98);
                border: 2px solid #e50914;
                border-radius: 12px;
                padding: 40px;
                max-width: 450px;
                text-align: center;
                color: white;
                box-shadow: 0 12px 48px rgba(0, 0, 0, 0.95);
            ">
                <div style="font-size: 48px; margin-bottom: 20px;">📸</div>
                <h2 style="margin: 0 0 15px 0; color: #e50914; font-size: 24px; font-weight: 600;">Screenshot Detected</h2>
                <p style="margin: 15px 0; font-size: 15px; color: #ddd; line-height: 1.6;">
                    Screenshots and screen recordings of this content are not permitted.
                </p>
                <p style="margin: 15px 0; font-size: 13px; color: #999;">
                    This attempt has been logged for security purposes.
                </p>
            </div>
        `;
        
        document.body.appendChild(overlay);
        this.warningOverlay = overlay;
    }

    // Show warning
    showWarning() {
        this.warningOverlay.style.display = 'flex';
        
        // Hide after 3 seconds
        setTimeout(() => {
            this.warningOverlay.style.display = 'none';
        }, 3000);
    }

    // Log event to Firebase
    logEvent(eventType) {
        if (typeof firebase === 'undefined' || !firebase.firestore) {
            console.warn('Firebase not available for logging');
            return;
        }

        const db = firebase.firestore();
        const timestamp = new Date();
        
        const logData = {
            event_type: eventType,
            timestamp: timestamp,
            page_url: window.location.href,
            user_uid: this.userUID,
            device_info: {
                user_agent: navigator.userAgent,
                platform: navigator.platform,
                screen_resolution: `${window.screen.width}x${window.screen.height}`,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                language: navigator.language
            }
        };

        db.collection('screenshot_attempts')
            .add(logData)
            .then(() => {
                console.log(`✅ Screenshot attempt logged: ${eventType}`);
            })
            .catch((error) => {
                console.error('Error logging event:', error);
            });
    }

    // Setup screenshot detection
    setupScreenshotDetection() {
        // 1️⃣ Detect PrintScreen key
        document.addEventListener('keydown', (event) => {
            if (event.key === 'PrintScreen') {
                event.preventDefault();
                console.warn('⚠️ Screenshot attempt detected (PrintScreen)');
                this.showWarning();
                this.logEvent('PRINTSCREEN_ATTEMPT');
                return false;
            }
        });

        // 2️⃣ Detect Screen Share / Screen Recording API
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
            const originalGetDisplayMedia = navigator.mediaDevices.getDisplayMedia;
            
            navigator.mediaDevices.getDisplayMedia = async function(...args) {
                console.warn('⚠️ Screenshot/Screen Recording attempt detected (getDisplayMedia)');
                
                // Show warning to user
                const self = window.screenshotProtection;
                if (self) {
                    self.showWarning();
                    self.logEvent('SCREEN_SHARE_ATTEMPT');
                }
                
                // Block the screen share
                throw new Error('Screen sharing and recording are not permitted');
            };
        }

        // 3️⃣ Detect Canvas Image Capture
        if (HTMLCanvasElement.prototype.toDataURL) {
            const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
            
            HTMLCanvasElement.prototype.toDataURL = function(...args) {
                console.warn('⚠️ Canvas capture attempt detected');
                
                const self = window.screenshotProtection;
                if (self) {
                    self.showWarning();
                    self.logEvent('CANVAS_CAPTURE_ATTEMPT');
                }
                
                return 'data:image/png;base64,';
            };
        }

        console.log('✅ Screenshot protection system initialized');
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.screenshotProtection = new ScreenshotProtection();
    });
} else {
    window.screenshotProtection = new ScreenshotProtection();
}

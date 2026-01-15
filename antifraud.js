// ============================================
// 🔒 SUSPICIOUS BEHAVIOR DETECTION & LOGGING
// ============================================

class AntiFraudSystem {
    constructor() {
        this.warningCount = 0;
        this.maxWarnings = 3;
        this.isWarningActive = false;
        this.userUID = null;
        this.logQueue = [];
        this.lastEventTime = 0;
        this.eventDebounceTime = 1000; // 1 second debounce
        
        this.initializeUser();
        this.setupEventListeners();
        this.createWarningOverlay();
    }

    // Get current user UID from Firebase
    initializeUser() {
        if (typeof firebase !== 'undefined' && firebase.auth) {
            firebase.auth().onAuthStateChanged((user) => {
                this.userUID = user ? user.uid : 'guest';
                console.log(`🔐 Anti-Fraud System initialized for user: ${this.userUID}`);
            });
        } else {
            this.userUID = 'guest';
        }
    }

    // Create warning overlay element
    createWarningOverlay() {
        const overlay = document.createElement('div');
        overlay.id = 'antifraud-warning-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            backdrop-filter: blur(5px);
            -webkit-backdrop-filter: blur(5px);
            z-index: 99998;
            display: none;
            justify-content: center;
            align-items: center;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
        `;
        
        overlay.innerHTML = `
            <div style="
                background: rgba(20, 20, 20, 0.95);
                border: 2px solid #e50914;
                border-radius: 12px;
                padding: 30px;
                max-width: 400px;
                text-align: center;
                color: white;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.9);
            ">
                <div style="font-size: 40px; margin-bottom: 15px;">⚠️</div>
                <h2 style="margin: 0 0 10px 0; color: #e50914; font-size: 20px;">Suspicious Activity Detected</h2>
                <p style="margin: 10px 0; font-size: 14px; color: #ccc;">
                    We detected unusual behavior on your account.
                </p>
                <p style="margin: 10px 0; font-size: 13px; color: #999;">
                    Stay focused to continue watching.
                </p>
                <p style="margin: 20px 0 0 0; font-size: 12px; color: #666;">
                    Warnings remaining: <span id="warning-count" style="color: #e50914; font-weight: bold;">3</span>
                </p>
            </div>
        `;
        
        document.body.appendChild(overlay);
        this.warningOverlay = overlay;
    }

    // Show warning with blur effect
    showWarning(eventType) {
        if (this.isWarningActive) return;
        
        const now = Date.now();
        if (now - this.lastEventTime < this.eventDebounceTime) return;
        this.lastEventTime = now;

        this.warningCount++;
        console.warn(`⚠️ Warning ${this.warningCount}/${this.maxWarnings} - Event: ${eventType}`);
        
        // Update warning count display
        const countElement = document.getElementById('warning-count');
        if (countElement) {
            countElement.textContent = Math.max(0, this.maxWarnings - this.warningCount);
        }

        // Show overlay
        this.isWarningActive = true;
        this.warningOverlay.style.display = 'flex';

        // Log event to Firebase
        this.logEvent(eventType);

        // Hide after 2 seconds
        setTimeout(() => {
            this.warningOverlay.style.display = 'none';
            this.isWarningActive = false;
        }, 2000);

        // Auto-logout after max warnings
        if (this.warningCount >= this.maxWarnings) {
            console.error('❌ Maximum warnings exceeded - Auto-logging out');
            setTimeout(() => this.autoLogout(), 1500);
        }
    }

    // Log event to Firebase Firestore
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
            },
            warning_count: this.warningCount,
            session_id: this.getSessionId()
        };

        // Add to Firestore
        db.collection('suspicious_activities')
            .add(logData)
            .then(() => {
                console.log(`✅ Event logged: ${eventType}`);
            })
            .catch((error) => {
                console.error('Error logging event:', error);
            });
    }

    // Get or create session ID
    getSessionId() {
        let sessionId = sessionStorage.getItem('antifraud_session_id');
        if (!sessionId) {
            sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            sessionStorage.setItem('antifraud_session_id', sessionId);
        }
        return sessionId;
    }

    // Auto logout user
    autoLogout() {
        console.warn('🔐 Initiating auto-logout due to suspicious activity');
        
        if (typeof firebase !== 'undefined' && firebase.auth) {
            firebase.auth().signOut().then(() => {
                alert('⛔ Your session has been terminated due to suspicious activity.\nPlease log in again.');
                window.location.href = window.location.pathname;
            }).catch((error) => {
                console.error('Logout error:', error);
            });
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // 1️⃣ Tab/Window Hidden
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.showWarning('TAB_HIDDEN');
                document.title = '🔒 Content Paused - Tab Inactive';
            } else {
                document.title = 'Netflix Clone';
            }
        });

        // 2️⃣ Window Blur (Focus Lost)
        window.addEventListener('blur', () => {
            this.showWarning('WINDOW_BLUR');
            console.warn('⚠️ Window lost focus');
        });

        // 3️⃣ Page Visibility Change
        document.addEventListener('webkitvisibilitychange', () => {
            if (document.webkitHidden) {
                this.showWarning('WEBKIT_VISIBILITY_CHANGE');
            }
        });

        // 4️⃣ Page Unload (Attempting to close)
        window.addEventListener('beforeunload', (e) => {
            this.logEvent('PAGE_UNLOAD');
        });

        // 5️⃣ Prevent keyboard shortcuts for recording/dev tools
        document.addEventListener('keydown', (event) => {
            // Block F12
            if (event.key === 'F12') {
                event.preventDefault();
                this.showWarning('DEVTOOLS_F12_ATTEMPT');
                return false;
            }
            
            // Block Ctrl+Shift+I
            if (event.ctrlKey && event.shiftKey && event.key === 'I') {
                event.preventDefault();
                this.showWarning('DEVTOOLS_SHORTCUT_ATTEMPT');
                return false;
            }
            
            // Block Cmd+Option+I (Mac)
            if (event.metaKey && event.altKey && event.key === 'i') {
                event.preventDefault();
                this.showWarning('DEVTOOLS_MAC_ATTEMPT');
                return false;
            }

            // Block Ctrl+U (View Source)
            if (event.ctrlKey && event.key === 'u') {
                event.preventDefault();
                this.showWarning('VIEW_SOURCE_ATTEMPT');
                return false;
            }

            // Block Ctrl+S (Save)
            if (event.ctrlKey && event.key === 's') {
                event.preventDefault();
                this.showWarning('SAVE_ATTEMPT');
                return false;
            }

            // Block Ctrl+P (Print)
            if (event.ctrlKey && event.key === 'p') {
                event.preventDefault();
                this.showWarning('PRINT_ATTEMPT');
                return false;
            }
        });

        // 6️⃣ Right-click blocking
        document.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.logEvent('RIGHTCLICK_ATTEMPT');
            return false;
        });

        // 7️⃣ Copy/Paste blocking
        document.addEventListener('copy', (e) => {
            e.preventDefault();
            this.logEvent('COPY_ATTEMPT');
        });

        document.addEventListener('cut', (e) => {
            e.preventDefault();
            this.logEvent('CUT_ATTEMPT');
        });

        document.addEventListener('paste', (e) => {
            e.preventDefault();
            this.logEvent('PASTE_ATTEMPT');
        });

        // 8️⃣ Selection blocking
        document.addEventListener('selectstart', (e) => {
            e.preventDefault();
            return false;
        });

        console.log('✅ All event listeners attached');
    }

    // Get activity report
    getActivityReport() {
        return {
            warnings_issued: this.warningCount,
            user_uid: this.userUID,
            session_id: this.getSessionId(),
            page_url: window.location.href,
            timestamp: new Date()
        };
    }
}

// Initialize anti-fraud system when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.antiFraudSystem = new AntiFraudSystem();
    });
} else {
    window.antiFraudSystem = new AntiFraudSystem();
}

console.log('🔒 Anti-Fraud System loaded');
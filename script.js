// 🔥 Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDSkLxJhrIb3U1wtGYGwD4EehRg3zRy5Tk",
    authDomain: "netflix-clone-2ea1e.firebaseapp.com",
    projectId: "netflix-clone-2ea1e",
    storageBucket: "netflix-clone-2ea1e.firebasestorage.app",
    messagingSenderId: "165935146302",
    appId: "1:165935146302:web:4040fd6a25a82c151c786f",
    measurementId: "G-H66VSWHHV5"
};

const API_KEY = "3dd58095a39e7afdcf4be3e95959199a"; 
const base_url = "https://image.tmdb.org/t/p/original/";
// Global Firebase handles
let auth = null;
let db = null;

// Wait for Firebase to load, then initialize
document.addEventListener('DOMContentLoaded', function() {
    if (typeof firebase !== 'undefined') {
        initializeFirebase();
    } else {
        setTimeout(initializeFirebase, 500);
    }
});

function initializeFirebase() {
    try {
        if (typeof firebase !== 'undefined') {
            if (!firebase.apps || firebase.apps.length === 0) {
                firebase.initializeApp(firebaseConfig);
            }
            auth = firebase.auth();
            db = firebase.firestore();
            
            console.log("✅ Firebase initialized successfully");
            
            // Setup auth listener
            auth.onAuthStateChanged((user) => {
                const loginScreen = document.getElementById('login-screen');
                const splashScreen = document.getElementById('splash-screen');
                const profileScreen = document.getElementById('profile-screen');
                const homeScreen = document.getElementById('home-screen');

                if (user) {
                    console.log("✅ User is logged in:", user.email);
                    if (loginScreen) loginScreen.style.display = 'none';
                    if (profileScreen) profileScreen.classList.add('hidden');
                    
                    // Play Netflix Splash Intro animation
                    if (splashScreen) {
                        splashScreen.classList.remove('hidden');
                        splashScreen.style.display = 'flex';
                    }

                    loadUserFromFirestore(user.uid);
                    loadApp();

                    setTimeout(() => {
                        if (splashScreen) {
                            splashScreen.classList.add('hidden');
                            splashScreen.style.display = 'none';
                        }
                        if (profileScreen) {
                            profileScreen.classList.remove('hidden');
                            profileScreen.style.display = 'flex';
                        }
                    }, 2500);
                } else {
                    console.log("❌ User is logged out");
                    if (loginScreen) loginScreen.style.display = 'flex';
                    if (splashScreen) {
                        splashScreen.classList.add('hidden');
                        splashScreen.style.display = 'none';
                    }
                    if (profileScreen) {
                        profileScreen.classList.add('hidden');
                        profileScreen.style.display = 'none';
                    }
                    if (homeScreen) {
                        homeScreen.classList.add('hidden');
                        homeScreen.style.display = 'none';
                    }
                }
            });
        }
    } catch (error) {
        console.error("Firebase initialization error:", error);
    }
}

// 🟢 Google Sign-In Function
async function signInWithGoogle() {
    try {
        if (typeof firebase === 'undefined' || !firebase.auth) {
            alert("Firebase is still loading. Please wait 2 seconds and try again.");
            return;
        }
        if (!firebase.apps || firebase.apps.length === 0) {
            firebase.initializeApp(firebaseConfig);
        }
        
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({
            prompt: 'select_account'
        });

        console.log("🔑 Opening Google Sign-In popup...");
        const result = await firebase.auth().signInWithPopup(provider);
        const user = result.user;
        
        console.log("✅ Google Sign-In Successful:", user.email, user.displayName);
        await saveUserToFirestore(user);
        
    } catch (error) {
        console.error("❌ Google Sign-In Error details:", error);
        
        if (error.code === 'auth/operation-not-allowed') {
            alert("Google Sign-In is disabled in your Firebase Console!\n\nTo enable it:\n1. Go to console.firebase.google.com\n2. Open 'netflix-clone-2ea1e' -> Authentication -> Sign-in method\n3. Click 'Google', select Support Email, and click Save.");
        } else if (error.code === 'auth/unauthorized-domain') {
            alert("This domain is not authorized in Firebase!\n\nTo authorize it:\n1. Go to console.firebase.google.com -> Authentication -> Settings\n2. Scroll to 'Authorized domains' and click 'Add domain'\n3. Add current URL domain.");
        } else if (error.code !== 'auth/popup-closed-by-user') {
            alert("Google Sign-in error (" + (error.code || 'error') + "): " + (error.message || error));
        }
    }
}
window.signInWithGoogle = signInWithGoogle;

// 🟢 Instant Guest Demo Sign-In Fallback
function signInAsGuest() {
    console.log("✅ Instant Guest Sign-In triggered");
    const loginScreen = document.getElementById('login-screen');
    const splashScreen = document.getElementById('splash-screen');
    const profileScreen = document.getElementById('profile-screen');
    
    if (loginScreen) loginScreen.style.display = 'none';
    if (splashScreen) {
        splashScreen.classList.remove('hidden');
        splashScreen.style.display = 'flex';
    }

    loadApp();

    setTimeout(() => {
        if (splashScreen) {
            splashScreen.classList.add('hidden');
            splashScreen.style.display = 'none';
        }
        if (profileScreen) {
            profileScreen.classList.remove('hidden');
            profileScreen.style.display = 'flex';
        }
    }, 2000);
}
window.signInAsGuest = signInAsGuest;

// Banner Slider Variables
let bannerMovies = [];
let currentBannerIndex = 0;
let bannerInterval = null;

// App Start Logic
async function loadApp() {
    // 1. Profiles Load karo
    const response = await fetch('data.json');
    const localData = await response.json();
    const profileList = document.getElementById('profile-list');
    profileList.innerHTML = '';

    localData.users.forEach(user => {
        const div = document.createElement('div');
        div.className = 'profile-card';
        div.innerHTML = `<img src="${user.avatar}"><span>${user.name}</span>`;
        div.onclick = () => selectProfile(user);
        profileList.appendChild(div);
    });

    // 2. Start Banner Slider (NEW CODE)
    startBannerSlider();

    // 3. Baki Movies ki rows load karo
    fetchMovies(`https://api.themoviedb.org/3/trending/all/week?api_key=${API_KEY}`, 'row-trending');
    fetchMovies(`https://api.themoviedb.org/3/discover/movie?api_key=${API_KEY}&with_genres=28`, 'row-action');
}

// 🟢 NEW: Banner Slider Function - Fetches top 5 trending movies and auto-switches every 4 seconds
async function startBannerSlider() {
    try {
        // Fetch trending movies from TMDB API
        const url = `https://api.themoviedb.org/3/trending/movie/week?api_key=${API_KEY}&language=en-US`;
        const response = await fetch(url);
        const data = await response.json();

        // Take top 5 movies
        bannerMovies = data.results.slice(0, 5);

        if (bannerMovies.length === 0) {
            console.error("No trending movies found");
            return;
        }

        // Display the first movie
        updateBannerDisplay();

        // Auto-switch every 4 seconds
        bannerInterval = setInterval(() => {
            currentBannerIndex = (currentBannerIndex + 1) % bannerMovies.length;
            updateBannerDisplay();
        }, 4000);

    } catch (error) {
        console.error("Banner Slider Error:", error);
    }
}

// Helper function to update banner display with current movie
function updateBannerDisplay() {
    const movie = bannerMovies[currentBannerIndex];

    // Update background image, title, and description
    document.querySelector(".banner").style.backgroundImage = `url("${base_url}${movie.backdrop_path}")`;
    document.querySelector(".banner_title").innerText = movie.title || movie.name;
    document.querySelector(".banner_description").innerText = movie.overview;

    // Update Play button's onclick to call playTrailer for current movie
    const playBtn = document.querySelector('.banner_buttons .banner_button');
    if (playBtn) {
        playBtn.onclick = () => playTrailer(movie.id);
    }
}

// Movies Rows Display karna
async function fetchMovies(url, elementId) {
    const response = await fetch(url);
    const data = await response.json();
    const row = document.getElementById(elementId);

    data.results.forEach(movie => {
        if(movie.backdrop_path) {
            const img = document.createElement('img');
            img.className = 'row_poster';
            img.src = `${base_url}${movie.backdrop_path}`;
            img.onclick = () => playTrailer(movie.id); 
            row.appendChild(img);
        }
    });
}

// Trailer Play Logic
async function playTrailer(movieId) {
    try {
        const url = `https://api.themoviedb.org/3/movie/${movieId}/videos?api_key=${API_KEY}&language=en-US`;
        const response = await fetch(url);
        const data = await response.json();
        
        // Check if results exist before using find()
        if (!data.results || data.results.length === 0) {
            playTvTrailer(movieId);
            return;
        }
        
        const trailer = data.results.find(video => video.type === "Trailer" && video.site === "YouTube");

        if (trailer) {
            const overlay = document.getElementById('video-overlay');
            const player = document.getElementById('youtube-player');
            player.src = `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
            overlay.classList.remove('hidden'); 
            overlay.style.display = 'flex';
        } else {
            // Agar Movie me nahi mila, to TV show me try karo (Stranger Things ke liye)
            playTvTrailer(movieId);
        }
    } catch (error) {
        console.error("Error playing video:", error);
        alert("Trailer not available for this movie");
    }
}

// Extra: TV Shows ke trailer ke liye fallback
async function playTvTrailer(tvId) {
     const url = `https://api.themoviedb.org/3/tv/${tvId}/videos?api_key=${API_KEY}&language=en-US`;
     const response = await fetch(url);
     const data = await response.json();
     const trailer = data.results.find(video => video.type === "Trailer" && video.site === "YouTube");
     if (trailer) {
        const overlay = document.getElementById('video-overlay');
        const player = document.getElementById('youtube-player');
        player.src = `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
        overlay.classList.remove('hidden'); 
        overlay.style.display = 'flex';
     } else {
        alert("Trailer not found");
     }
}

function closeVideo() {
    const overlay = document.getElementById('video-overlay');
    const player = document.getElementById('youtube-player');
    player.src = "";
    overlay.classList.add('hidden');
}

function selectProfile(user) {
    currentUser = user; // Store the current user
    document.getElementById('profile-screen').style.display = 'none';
    document.getElementById('home-screen').style.display = 'block';
    document.getElementById('current-user-avatar').src = user.avatar;
    
    // Populate the dropdown with user info
    document.getElementById('dropdown-avatar').src = user.avatar;
    document.getElementById('dropdown-username').innerText = user.name;
    
    // Load user data from Firestore
    loadUserFromFirestore(auth.currentUser.uid);
}

// 🟢 Toggle Profile Dropdown Menu
function toggleProfileMenu() {
    const dropdown = document.getElementById('profile-dropdown');
    dropdown.classList.toggle('hidden');
}

// 🟢 Sign Out Function - Return to Login Screen
function signOut() {
    currentUser = null;
    document.getElementById('profile-dropdown').classList.add('hidden');
    document.getElementById('home-screen').style.display = 'none';
    document.getElementById('profile-screen').classList.add('hidden');
    
    // Sign out from Firebase
    firebase.auth().signOut().then(() => {
        console.log("✅ User signed out from Firebase");
        document.getElementById('login-screen').style.display = 'flex';
    }).catch((error) => {
        console.error("Sign-out error:", error);
    });
}

// ========== FIRESTORE FUNCTIONS (Firebase 8.x syntax) ==========

// 🟢 Save User Data to Firestore
async function saveUserToFirestore(user) {
    try {
        await firebase.firestore().collection("users").doc(user.uid).set({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || "User",
            photoURL: user.photoURL || "",
            myList: [],
            watchHistory: [],
            createdAt: new Date(),
            lastLogin: new Date()
        }, { merge: true });
        console.log("✅ User saved to Firestore");
    } catch (error) {
        console.error("Error saving user:", error);
    }
}

// 🟢 Load User Data from Firestore
async function loadUserFromFirestore(userId) {
    try {
        const userDoc = await firebase.firestore().collection("users").doc(userId).get();
        if (userDoc.exists) {
            currentUserData = userDoc.data();
            console.log("✅ User data loaded:", currentUserData);
            loadMyList();
        } else {
            console.log("User document doesn't exist, creating...");
            await saveUserToFirestore(firebase.auth().currentUser);
        }
    } catch (error) {
        console.error("Error loading user:", error);
    }
}

// ========== MY LIST FUNCTIONS ==========

// 🟢 Add Movie to My List
async function addToMyList(movieId) {
    if (!firebase.auth().currentUser) return;
    try {
        await firebase.firestore().collection("users").doc(firebase.auth().currentUser.uid).update({
            myList: firebase.firestore.FieldValue.arrayUnion(movieId)
        });
        console.log("✅ Movie added to My List");
        loadMyList();
    } catch (error) {
        console.error("Error adding to My List:", error);
    }
}

// 🟢 Remove Movie from My List
async function removeFromMyList(movieId) {
    if (!firebase.auth().currentUser) return;
    try {
        await firebase.firestore().collection("users").doc(firebase.auth().currentUser.uid).update({
            myList: firebase.firestore.FieldValue.arrayRemove(movieId)
        });
        console.log("✅ Movie removed from My List");
        loadMyList();
    } catch (error) {
        console.error("Error removing from My List:", error);
    }
}

// 🟢 Load and Display My List
async function loadMyList() {
    if (!firebase.auth().currentUser) return;
    try {
        const userDoc = await firebase.firestore().collection("users").doc(firebase.auth().currentUser.uid).get();
        const myListIds = userDoc.data().myList || [];
        const myListDiv = document.getElementById('row-mylist');
        myListDiv.innerHTML = '';
        
        for (let movieId of myListIds) {
            const response = await fetch(`https://api.themoviedb.org/3/movie/${movieId}?api_key=${API_KEY}`);
            const movie = await response.json();
            
            if (movie.poster_path) {
                const img = document.createElement('img');
                img.className = 'row_poster';
                img.src = `${base_url}${movie.poster_path}`;
                img.onclick = () => playTrailer(movie.id);
                myListDiv.appendChild(img);
            }
        }
    } catch (error) {
        console.error("Error loading My List:", error);
    }
}

// ========== WATCH HISTORY FUNCTIONS ==========

// 🟢 Save Movie to Watch History
async function saveWatchHistory(movieId, movieTitle) {
    if (!firebase.auth().currentUser) return;
    try {
        const watchEntry = {
            movieId: movieId,
            movieTitle: movieTitle,
            watchedAt: new Date().toISOString()
        };
        
        await firebase.firestore().collection("users").doc(firebase.auth().currentUser.uid).update({
            watchHistory: firebase.firestore.FieldValue.arrayUnion(watchEntry)
        });
        console.log("✅ Watch history saved");
    } catch (error) {
        console.error("Error saving watch history:", error);
    }
}

// 🟢 Load and Display Watch History
async function loadWatchHistory() {
    if (!firebase.auth().currentUser) return;
    try {
        const userDoc = await firebase.firestore().collection("users").doc(firebase.auth().currentUser.uid).get();
        const watchHistory = userDoc.data().watchHistory || [];
        const historyList = document.getElementById('watch-history-list');
        historyList.innerHTML = '';
        
        if (watchHistory.length === 0) {
            historyList.innerHTML = '<p style="color: #808080;">No movies watched yet</p>';
            return;
        }
        
        watchHistory.reverse().forEach(entry => {
            const date = new Date(entry.watchedAt).toLocaleDateString();
            const item = document.createElement('div');
            item.className = 'watch-history-item';
            item.innerHTML = `
                <div class="watch-history-item-title">${entry.movieTitle}</div>
                <div class="watch-history-item-date">Watched on ${date}</div>
            `;
            historyList.appendChild(item);
        });
    } catch (error) {
        console.error("Error loading watch history:", error);
    }
}

// ========== SEARCH & FILTER FUNCTIONS ==========

// 🟢 Search Movies
async function searchMovies(query) {
    if (query.length < 2) return;
    try {
        const url = `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=${query}`;
        const response = await fetch(url);
        const data = await response.json();
        displaySearchResults(data.results);
    } catch (error) {
        console.error("Search error:", error);
    }
}

// 🟢 Filter by Genre
async function filterByGenre(genreId) {
    if (!genreId) {
        loadApp();
        return;
    }
    try {
        const url = `https://api.themoviedb.org/3/discover/movie?api_key=${API_KEY}&with_genres=${genreId}`;
        const response = await fetch(url);
        const data = await response.json();
        displayFilterResults(data.results);
    } catch (error) {
        console.error("Filter error:", error);
    }
}

// 🟢 Display Search Results
function displaySearchResults(movies) {
    const trendingRow = document.getElementById('row-trending');
    const actionRow = document.getElementById('row-action');
    trendingRow.innerHTML = '';
    actionRow.innerHTML = '';
    
    movies.forEach(movie => {
        if (movie.poster_path) {
            const img = document.createElement('img');
            img.className = 'row_poster';
            img.src = `${base_url}${movie.poster_path}`;
            img.onclick = () => playTrailer(movie.id);
            trendingRow.appendChild(img);
        }
    });
}

// 🟢 Display Filter Results
function displayFilterResults(movies) {
    const actionRow = document.getElementById('row-action');
    actionRow.innerHTML = '';
    
    movies.forEach(movie => {
        if (movie.poster_path) {
            const img = document.createElement('img');
            img.className = 'row_poster';
            img.src = `${base_url}${movie.poster_path}`;
            img.onclick = () => playTrailer(movie.id);
            actionRow.appendChild(img);
        }
    });
}

// ========== PROFILE UPDATE FUNCTIONS ==========

// 🟢 Open Profile Edit Modal
function openProfileModal() {
    document.getElementById('profile-modal').classList.remove('hidden');
    if (currentUserData) {
        document.getElementById('edit-name').value = currentUserData.displayName || '';
        document.getElementById('edit-avatar').value = currentUserData.photoURL || '';
    }
}

// 🟢 Close Profile Edit Modal
function closeProfileModal() {
    document.getElementById('profile-modal').classList.add('hidden');
}

// 🟢 Save Profile Changes
async function saveProfileChanges() {
    if (!firebase.auth().currentUser) return;
    
    const newName = document.getElementById('edit-name').value;
    const newAvatar = document.getElementById('edit-avatar').value;
    
    try {
        // Update Firestore
        await firebase.firestore().collection("users").doc(firebase.auth().currentUser.uid).update({
            displayName: newName,
            photoURL: newAvatar
        });
        
        // Update UI
        currentUserData.displayName = newName;
        currentUserData.photoURL = newAvatar;
        document.getElementById('current-user-avatar').src = newAvatar;
        document.getElementById('dropdown-username').innerText = newName;
        document.getElementById('dropdown-avatar').src = newAvatar;
        
        alert("Profile updated successfully!");
        closeProfileModal();
    } catch (error) {
        console.error("Error updating profile:", error);
        alert("Error updating profile. Please try again.");
    }
}

// ========== MODAL FUNCTIONS ==========

// 🟢 Open Watch History Modal
function openWatchHistory() {
    document.getElementById('watch-history-modal').classList.remove('hidden');
    loadWatchHistory();
    document.getElementById('profile-dropdown').classList.add('hidden');
}

// 🟢 Close Watch History Modal
function closeWatchHistory() {
    document.getElementById('watch-history-modal').classList.add('hidden');
}

// ========== SEARCH EVENT LISTENERS ==========
document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('search-input');
    const genreFilter = document.getElementById('genre-filter');
    
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            if (e.target.value) {
                searchMovies(e.target.value);
            } else {
                loadApp();
            }
        });
    }
    
    if (genreFilter) {
        genreFilter.addEventListener('change', (e) => {
            filterByGenre(e.target.value);
        });
    }
});
// --- Basic Security: Disable Right-Click and Shortcuts ---

// 1. Disable Right-Click (Context Menu)
document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    alert("Content is protected! Right-click is disabled.");
});

// 2. Disable Keyboard Shortcuts (PrintScreen, F12, Ctrl+U, etc.)
document.addEventListener('keydown', (event) => {
    // Prevent F12 (Developer Tools)
    if (event.key === 'F12') {
        event.preventDefault();
        return;
    }

    // Prevent Ctrl + Shift + I (Developer Tools)
    if (event.ctrlKey && event.shiftKey && event.key === 'I') {
        event.preventDefault();
        return;
    }

    // Prevent Ctrl + U (View Source Code)
    if (event.ctrlKey && event.key === 'u') {
        event.preventDefault();
        return;
    }

    // Attempt to interfere with Print Screen (Screenshots)
    if (event.key === 'PrintScreen') {
        // Clear the clipboard so they can't paste the screenshot
        navigator.clipboard.writeText(''); 
        alert("Screenshots are not allowed!");
        
        // Optional: Flicker the screen to ruin the screenshot
        document.body.style.visibility = 'hidden';
        setTimeout(() => {
             document.body.style.visibility = 'visible';
        }, 1000);
    }
});
// ============================================
// 🔒 PRIVACY & SECURITY FEATURE BLOCK
// ============================================

// 1️⃣ Disable Developer Tools & Screenshot Shortcuts
document.addEventListener('keydown', (event) => {
    // Block F12 (Developer Tools)
    if (event.key === 'F12') {
        event.preventDefault();
        return false;
    }
    
    // Block Ctrl+Shift+I (Developer Tools)
    if (event.ctrlKey && event.shiftKey && event.key === 'I') {
        event.preventDefault();
        return false;
    }
    
    // Block Ctrl+U (View Source)
    if (event.ctrlKey && event.key === 'u') {
        event.preventDefault();
        return false;
    }
    
    // Block PrintScreen
    if (event.key === 'PrintScreen') {
        event.preventDefault();
        return false;
    }
});

// 2️⃣ Handle PrintScreen - Clear Clipboard & Hide Content
document.addEventListener('keyup', (event) => {
    if (event.key === 'PrintScreen') {
        // Clear clipboard
        navigator.clipboard.writeText('').catch(() => {});
        
        // Temporarily hide page content
        document.body.style.opacity = '0';
        document.body.style.pointerEvents = 'none';
        
        setTimeout(() => {
            document.body.style.opacity = '1';
            document.body.style.pointerEvents = 'auto';
        }, 500);
    }
});

// 3️⃣ Detect Tab Switch & Change Document Title
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        document.title = "Don't Record!";
    } else {
        document.title = "Netflix Clone";
    }
});
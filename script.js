// ============================================================
// TEST CASES
// ------------------------------------------------------------
// Test Case 1: Valid Search
//   Input          : "nature"
//   Expected Output: Images displayed in grid
//
// Test Case 2: Empty Search
//   Input          : (empty string)
//   Expected Output: Toast warning "Please enter a search term!"
//
// Test Case 3: API Failure
//   Input          : No response (network error / API down)
//   Expected Output: Error handled → Toast "⚠️ Failed to fetch images. Please try again."
// ============================================================

const accessKey = "RZEIOVfPhS7vMLkFdd2TSKGFBS4o9_FmcV1Nje3FSjw";

const formEl = document.querySelector("form");
const searchInputEl = document.getElementById("search-input");
const searchResultsEl = document.querySelector(".search-results");
const showMoreButtonEl = document.getElementById("show-more-button");
const themeToggleEl = document.getElementById("theme-toggle");

// Favorites Elements
const favoritesToggleEl = document.getElementById("favorites-toggle");
const favoritesPanelEl = document.getElementById("favorites-panel");
const closeFavoritesEl = document.getElementById("close-favorites");
const favoritesListEl = document.getElementById("favorites-list");
const favoritesCountEl = document.getElementById("favorites-count");

// History Elements
const historyToggleEl = document.getElementById("history-toggle");
const historyPanelEl = document.getElementById("history-panel");
const closeHistoryEl = document.getElementById("close-history");
const historyListEl = document.getElementById("history-list");

// Modal Elements
const modalEl = document.getElementById("image-modal");
const modalImgEl = document.getElementById("modal-img");
const closeModalBtn = document.querySelector(".close-modal");

const toastEl = document.getElementById("toast-notification");
let toastTimeout;

function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toastEl.classList.remove("show");
    }, 3000);
}

let inputData = "";
let page = 1;
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
let searchHistory = JSON.parse(localStorage.getItem('searchHistory')) || [];

// ===== Image Search =====
async function searchImages() {
    inputData = searchInputEl.value;

    if (page === 1 && inputData.trim()) {
        const query = inputData.trim();
        searchHistory = searchHistory.filter(item => item !== query);
        searchHistory.unshift(query);
        if (searchHistory.length > 50) {
            searchHistory.pop();
        }
        localStorage.setItem("searchHistory", JSON.stringify(searchHistory));
        updateHistoryUI();
    }

    const url = `https://api.unsplash.com/search/photos?page=${page}&query=${inputData}&client_id=${accessKey}`;

    // Test Case 3: API Failure — Input: No response | Expected Output: Error handled
    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        if (page === 1) {
            searchResultsEl.innerHTML = "";
        }

        const results = data.results;

        results.map((result, index) => {
            const imageWrapper = document.createElement("div");
            imageWrapper.classList.add("search-result");
            imageWrapper.style.animationDelay = `${index * 0.08}s`;

            const image = document.createElement("img");
            image.src = result.urls.small;
            image.alt = result.alt_description;
            image.style.cursor = "zoom-in";
            image.addEventListener("click", () => {
                if (modalEl && modalImgEl) {
                    modalImgEl.src = result.urls.regular || result.urls.full || result.urls.small;
                    modalEl.classList.add("show");
                }
            });

            const imageLink = document.createElement("a");
            imageLink.href = result.links.html;
            imageLink.target = "_blank";
            imageLink.textContent = result.alt_description;

            const heartBtn = document.createElement("button");
            heartBtn.classList.add("heart-btn");
            heartBtn.setAttribute("data-id", result.id);
            const isFavorited = favorites.some(f => f.id === result.id);
            heartBtn.innerHTML = isFavorited ? "❤️" : "🤍";
            if (isFavorited) heartBtn.classList.add("favorited");

            heartBtn.addEventListener("click", (e) => {
                e.preventDefault();
                toggleFavorite(result.id, result.urls.small, result.alt_description, result.links.html);
            });

            imageWrapper.appendChild(image);
            imageWrapper.appendChild(heartBtn);
            imageWrapper.appendChild(imageLink);
            searchResultsEl.appendChild(imageWrapper);
        });

        updateFavoritesUI();

        page++;

        if (page > 1) {
            showMoreButtonEl.style.display = "block";
        }

    } catch (error) {
        // API Failure — Error handled
        console.error("API Failure:", error);
        showToast("⚠️ Failed to fetch images. Please try again.");
    }
}

formEl.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!searchInputEl.value.trim()) {
        showToast("⚠️ Please enter a search term!");
        return;
    }
    page = 1;
    searchImages();
});

showMoreButtonEl.addEventListener("click", () => {
    searchImages();
});

// ===== Keyword Chips =====
const chips = document.querySelectorAll(".chip");

chips.forEach((chip) => {
    chip.addEventListener("click", () => {
        // Highlight the clicked chip, clear others
        chips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");

        // Put the keyword into the search input and search
        const keyword = chip.getAttribute("data-keyword");
        searchInputEl.value = keyword;
        page = 1;
        searchImages();
    });
});

// ===== Dark / Light Theme Toggle =====
function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
}

// Load saved theme or default to dark
const savedTheme = localStorage.getItem("theme") || "dark";
setTheme(savedTheme);

themeToggleEl.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
});

// ===== Favorites Logic =====
function updateFavoritesUI() {
    favoritesCountEl.textContent = favorites.length;
    favoritesListEl.innerHTML = "";
    
    favorites.forEach(fav => {
        const item = document.createElement("div");
        item.classList.add("favorite-item");
        item.innerHTML = `
            <img src="${fav.imgSrc}" alt="${fav.alt || 'Favorite image'}">
            <div class="favorite-info">
                <a href="${fav.link}" target="_blank">${fav.alt || 'View Image'}</a>
            </div>
            <button class="remove-favorite" data-id="${fav.id}">✖</button>
        `;
        favoritesListEl.appendChild(item);
    });
    
    document.querySelectorAll(".remove-favorite").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const id = e.target.getAttribute("data-id");
            toggleFavorite(id);
        });
    });
    
    document.querySelectorAll(".heart-btn").forEach(btn => {
        const id = btn.getAttribute("data-id");
        if (favorites.some(f => f.id === id)) {
            btn.innerHTML = "❤️";
            btn.classList.add("favorited");
        } else {
            btn.innerHTML = "🤍";
            btn.classList.remove("favorited");
        }
    });
}

function toggleFavorite(id, imgSrc, alt, link) {
    const index = favorites.findIndex(f => f.id === id);
    if (index > -1) {
        favorites.splice(index, 1);
    } else {
        if (imgSrc) {
            favorites.push({ id, imgSrc, alt, link });
        }
    }
    localStorage.setItem("favorites", JSON.stringify(favorites));
    updateFavoritesUI();
}

favoritesToggleEl.addEventListener("click", () => {
    favoritesPanelEl.classList.add("open");
    historyPanelEl.classList.remove("open");
});

closeFavoritesEl.addEventListener("click", () => {
    favoritesPanelEl.classList.remove("open");
});

// ===== History Logic =====
function updateHistoryUI() {
    if (!historyListEl) return;
    historyListEl.innerHTML = "";
    
    searchHistory.forEach(query => {
        const item = document.createElement("div");
        item.classList.add("favorite-item");
        item.innerHTML = `
            <button class="history-item-btn" data-query="${query}">🔍 ${query}</button>
            <button class="remove-favorite remove-history" data-query="${query}">✖</button>
        `;
        historyListEl.appendChild(item);
    });
    
    document.querySelectorAll(".history-item-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const query = e.target.getAttribute("data-query");
            searchInputEl.value = query;
            page = 1;
            searchImages();
            historyPanelEl.classList.remove("open");
        });
    });

    document.querySelectorAll(".remove-history").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const query = e.target.getAttribute("data-query");
            searchHistory = searchHistory.filter(item => item !== query);
            localStorage.setItem("searchHistory", JSON.stringify(searchHistory));
            updateHistoryUI();
        });
    });
}

if (historyToggleEl) {
    historyToggleEl.addEventListener("click", () => {
        historyPanelEl.classList.add("open");
        favoritesPanelEl.classList.remove("open");
    });
}

if (closeHistoryEl) {
    closeHistoryEl.addEventListener("click", () => {
        historyPanelEl.classList.remove("open");
    });
}

// Modal closing logic
if (closeModalBtn) {
    closeModalBtn.addEventListener("click", () => {
        modalEl.classList.remove("show");
        setTimeout(() => { if (!modalEl.classList.contains("show")) modalImgEl.src = ""; }, 300);
    });
}
if (modalEl) {
    modalEl.addEventListener("click", (e) => {
        if (e.target === modalEl) {
            modalEl.classList.remove("show");
            setTimeout(() => { if (!modalEl.classList.contains("show")) modalImgEl.src = ""; }, 300);
        }
    });
}

// Initialize UI on load
updateFavoritesUI();
updateHistoryUI();
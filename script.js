// =====================================================
// GitHub Profile Finder - script.js
// =====================================================

// ---------- 1. DOM Selection ----------
// Grabbing all the elements we need, one time, at the top.
const searchForm = document.getElementById("search-form");
const usernameInput = document.getElementById("username-input");
const searchBtn = document.querySelector(".search-btn");

const recentSection = document.getElementById("recent-section");
const recentList = document.getElementById("recent-list");
const clearBtn = document.getElementById("clear-btn");

const loadingBox = document.getElementById("loading");
const errorBox = document.getElementById("error");

const profileCard = document.getElementById("profile");
const avatarImg = document.getElementById("avatar");
const fullNameEl = document.getElementById("full-name");
const userLinkEl = document.getElementById("user-link");
const bioEl = document.getElementById("bio");
const locationEl = document.getElementById("location");
const followersEl = document.getElementById("followers");
const followingEl = document.getElementById("following");
const publicReposEl = document.getElementById("public-repos");

const reposSection = document.getElementById("repos-section");
const repoList = document.getElementById("repo-list");

// ---------- 2. LocalStorage (Recent Searches) ----------

// Read the saved usernames from localStorage.
// localStorage only stores strings, so we use JSON.parse to turn the string back into an array.
function getHistory() {
  const saved = localStorage.getItem("recentSearches");
  if (saved === null) {
    return []; // nothing saved yet
  }
  return JSON.parse(saved);
}

// Add a new username to the history (keep only the last 5).
function saveToHistory(username) {
  let history = getHistory();

  // Remove the username if it is already in the list (so no duplicates)
  history = history.filter(function (name) {
    return name.toLowerCase() !== username.toLowerCase();
  });

  // Put the newest username at the start of the array
  history.unshift(username);

  // Keep only the first 5 items
  history = history.slice(0, 5);

  // JSON.stringify turns the array into a string so localStorage can save it
  localStorage.setItem("recentSearches", JSON.stringify(history));

  showHistory();
}

// Build the "Recent Searches" buttons on the page.
function showHistory() {
  const history = getHistory();

  // Clear old buttons first, otherwise we would get duplicates
  recentList.innerHTML = "";

  // If there is no history, hide the whole section
  if (history.length === 0) {
    recentSection.classList.add("hidden");
    return;
  }

  recentSection.classList.remove("hidden");

  // Create one button for each saved username
  history.forEach(function (name) {
    const chip = document.createElement("button"); // 1. create the element
    chip.textContent = name;                       // 2. put text inside it
    chip.className = "chip";                       // 3. add a CSS class
    chip.type = "button";

    // 4. when clicked, search that username again
    chip.addEventListener("click", function () {
      usernameInput.value = name;
      searchUser(name);
    });

    recentList.appendChild(chip);                  // 5. add it to the page
  });
}

// "Clear History" button
clearBtn.addEventListener("click", function () {
  localStorage.removeItem("recentSearches");
  showHistory();
});

// ---------- 3. Small helper functions for showing / hiding things ----------
// We just add or remove the "hidden" CSS class.

function showLoading() {
  loadingBox.classList.remove("hidden");
  errorBox.classList.add("hidden");
  profileCard.classList.add("hidden");
  reposSection.classList.add("hidden");
  searchBtn.disabled = true; // stop double clicks while loading
}

function hideLoading() {
  loadingBox.classList.add("hidden");
  searchBtn.disabled = false;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

// ---------- 4. Fetch API + JSON ----------

// async function lets us use "await" to wait for the API answer.
async function searchUser(username) {
  showLoading();

  try {
    // ----- Request 1: user profile -----
    const userResponse = await fetch(`https://api.github.com/users/${username}`);

    // response.ok is false when the server sends an error (404, 403, 500...)
    if (!userResponse.ok) {
      if (userResponse.status === 404) {
        throw new Error("User not found. Please check the username and try again.");
      } else if (userResponse.status === 403) {
        throw new Error("GitHub request limit reached. Please wait a bit and try again.");
      } else {
        throw new Error("Something went wrong. Error code: " + userResponse.status);
      }
    }

    // response.json() converts the JSON text from GitHub into a normal JavaScript object
    const user = await userResponse.json();

    // ----- Request 2: latest 5 repositories -----
    const repoResponse = await fetch(
      `https://api.github.com/users/${username}/repos?sort=updated&per_page=5`
    );

    if (!repoResponse.ok) {
      throw new Error("Could not load repositories. Error code: " + repoResponse.status);
    }

    // For repos, the JSON is an array of objects
    const repos = await repoResponse.json();

    // Show everything on the page
    showProfile(user);
    showRepos(repos);

    // Save the real username (with correct capital letters) in history
    saveToHistory(user.login);
  } catch (error) {
    // fetch() throws a TypeError when the internet is off or the request fails completely
    if (error.name === "TypeError") {
      showError("Network error. Please check your internet connection.");
    } else {
      showError(error.message);
    }
  } finally {
    // "finally" runs in both cases (success or error), so we always hide the loader
    hideLoading();
  }
}

// ---------- 5. Show the profile card ----------
function showProfile(user) {
  avatarImg.src = user.avatar_url;

  // Some users have no name / bio / location, so we use a backup text with ||
  fullNameEl.textContent = user.name || user.login;
  userLinkEl.textContent = "@" + user.login;
  userLinkEl.href = user.html_url;
  bioEl.textContent = user.bio || "No bio added.";
  locationEl.textContent = user.location ? "📍 " + user.location : "Location not shared";

  // toLocaleString() adds commas to big numbers (250000 becomes 250,000)
  followersEl.textContent = user.followers.toLocaleString();
  followingEl.textContent = user.following.toLocaleString();
  publicReposEl.textContent = user.public_repos.toLocaleString();

  profileCard.classList.remove("hidden");
}

// ---------- 6. Create the repository cards (Dynamic Element Creation) ----------
function showRepos(repos) {
  // Remove the old cards before adding new ones
  repoList.innerHTML = "";

  // If the user has no repos, show a simple message
  if (repos.length === 0) {
    repoList.innerHTML = '<p class="empty-text">This user has no public repositories yet.</p>';
    reposSection.classList.remove("hidden");
    return;
  }

  // Loop through the array and build one card for each repo
  repos.forEach(function (repo) {
    // The card (outer box)
    const card = document.createElement("div");
    card.className = "repo-card";

    // The repo name as a clickable link
    const nameLink = document.createElement("a");
    nameLink.className = "repo-name";
    nameLink.textContent = repo.name;
    nameLink.href = repo.html_url;
    nameLink.target = "_blank";
    nameLink.rel = "noopener";

    // Language + stars (small info on the right side)
    const meta = document.createElement("div");
    meta.className = "repo-meta";

    const language = document.createElement("span");
    language.textContent = repo.language || "No language";

    const stars = document.createElement("span");
    stars.className = "repo-stars";
    stars.textContent = "★ " + repo.stargazers_count.toLocaleString();

    // Put the small pieces inside their parents
    meta.appendChild(language);
    meta.appendChild(stars);
    card.appendChild(nameLink);
    card.appendChild(meta);

    // Finally add the card to the page
    repoList.appendChild(card);
  });

  reposSection.classList.remove("hidden");
}

// ---------- 7. Event Handling: form submit ----------
searchForm.addEventListener("submit", function (event) {
  // Stop the browser from reloading the page
  event.preventDefault();

  const username = usernameInput.value.trim();

  // Don't search if the input is empty
  if (username === "") {
    showError("Please type a username first.");
    return;
  }

  searchUser(username);
});

// ---------- 8. When the page opens ----------
// Show the saved recent searches right away.
showHistory();

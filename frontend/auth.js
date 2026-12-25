
// Check user authentication

const authToken = localStorage.getItem("token");

let authUser = null;

try {
    authUser = JSON.parse(localStorage.getItem("user") || "null");
} catch (error) {
    localStorage.removeItem("user");
}

// Pages that require login
const protectedPages = [
    "report-lost.html",
    "report-found.html",
    "my-claims.html",
    "admin.html"
];

const currentPage = window.location.pathname
    .split("/")
    .pop()
    .toLowerCase();

// Redirect users who are not logged in
if (protectedPages.includes(currentPage) && !authToken) {
    alert("Please log in to access this page.");
    window.location.href = "login.html";
}

// Admin page requires an admin account
if (currentPage === "admin.html" && authToken) {
    if (!authUser || authUser.role !== "admin") {
        alert("Access denied. Admin privileges required.");
        window.location.href = "index.html";
    }
}

// Update navigation based on login status

const loginNav = document.getElementById("loginNav");
const registerNav = document.getElementById("registerNav");
const logoutNav = document.getElementById("logoutNav");

if (authToken && authUser) {
    if (loginNav) loginNav.style.display = "none";
    if (registerNav) registerNav.style.display = "none";
    if (logoutNav) logoutNav.style.display = "block";
} else {
    if (loginNav) loginNav.style.display = "block";
    if (registerNav) registerNav.style.display = "block";
    if (logoutNav) logoutNav.style.display = "none";
}

// Logout functionality

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function (event) {
        event.preventDefault();

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        window.location.href = "login.html";
    });
}
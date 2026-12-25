
// ========================================
// PART 1: SAVE LOST ITEM REPORT WITH PHOTO
// ========================================


const lostItemForm = document.getElementById("lostItemForm");

if (lostItemForm) {

    lostItemForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const submitButton = lostItemForm.querySelector('button[type="submit"]');
        const successMessage = document.getElementById("successMessage");

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        const photoInput = document.getElementById("photo");
        const file = photoInput.files[0];

        try {

            let photoData = "";

            if (file) {
                photoData = await new Promise((resolve, reject) => {

                    const reader = new FileReader();

                    reader.onload = () => resolve(reader.result);
                    reader.onerror = () => reject(new Error("Photo could not be read"));

                    reader.readAsDataURL(file);
                });
            }

            const token = localStorage.getItem("token");

            const response = await fetch("http://localhost:5000/api/items", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({

                    item_name: document.getElementById("itemName").value,
                    type: "Lost",
                    category: document.getElementById("category").value,
                    description: document.getElementById("description").value,
                    location: document.getElementById("location").value,
                    item_date: document.getElementById("date").value,
                    photo: photoData

                })

            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to submit report");
            }

            if (successMessage) {
                successMessage.textContent = "Lost item reported successfully!";
                successMessage.style.display = "block";
            }

            lostItemForm.reset();

        } catch (error) {

            console.error("Lost item submission error:", error);

            alert(error.message || "Unable to submit lost item report.");

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Submit Lost Item Report";

        }

    });
}

// ========================================
// PART 2: DISPLAY, SEARCH AND DELETE ITEMS
// ========================================

const itemsContainer = document.getElementById("itemsContainer");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const sortFilter = document.getElementById("sortFilter");

if (itemsContainer) {

    let allItems = [];
    // Convert database items into frontend format
    function formatItems(items) {
        return items.map(function (item) {
            return {
                id: item.id,
                itemName: item.item_name,
                type: item.type,
                category: item.category,
                description: item.description,
                location: item.location,
                date: item.item_date,
                photo: item.photo,
                status: item.status
            };
        });
    }

    // Function to display items
    function displayItems(items) {

        itemsContainer.innerHTML = "";

        if (items.length === 0) {
            itemsContainer.innerHTML =
                '<p class="empty-message">No matching items found.</p>';
            return;
        }

        items.forEach(function (item) {

            const card = document.createElement("div");
            card.className = "item-card";
            const formattedDate = new Date(item.date).toLocaleDateString("en-GB");

            card.innerHTML = `
    ${item.photo ? `<img src="${item.photo}" class="item-photo" alt="Item Photo">` : ""}

    <h3>${item.itemName}</h3>
    <p><strong>Report Type:</strong> ${item.type}</p>
    <p><strong>Category:</strong> ${item.category}</p>
    <p><strong>Description:</strong> ${item.description}</p>
    <p><strong>Location:</strong> ${item.location}</p>
    <p><strong>Date:</strong> ${formattedDate}</p>
    ${item.type === "Found"
                    ? `<p><strong>Status:</strong>
        <span class="${item.status === "Claimed" ? "claimed-status" : "available-status"}">
            ${item.status === "Claimed" ? "Claimed" : "Available"}
        </span>
       </p>`
                    : ""}
`;

            // Create Delete button
            const deleteButton = document.createElement("button");
            // Create View Details button
            const viewButton = document.createElement("button");
            viewButton.textContent = "View Details";
            viewButton.className = "view-btn";

            viewButton.addEventListener("click", function () {

                const itemModal = document.getElementById("itemModal");
                const modalDetails = document.getElementById("modalDetails");

                modalDetails.innerHTML = `
        <h2>${item.itemName}</h2>

        ${item.photo
                        ? `<img src="${item.photo}" class="modal-photo" alt="Item Photo">`
                        : ""}

        <p><strong>Report Type:</strong> ${item.type}</p>
        <p><strong>Category:</strong> ${item.category}</p>
        <p><strong>Description:</strong> ${item.description}</p>
        <p><strong>Location:</strong> ${item.location}</p>
        <p><strong>Date:</strong> ${item.date}</p>

        ${item.type === "Found"
                        ? `<p>
        <strong>Status:</strong>
        <span class="${item.status === "Claimed" ? "modal-claimed" : "modal-available"}">
            ${item.status === "Claimed" ? "Claimed" : "Available"}
        </span>
       </p>`
                        : ""}
    `;

                itemModal.style.display = "flex";
                document.body.style.overflow = "hidden";

            });
            deleteButton.textContent =
                item.type === "Found" && item.status === "Claimed"
                    ? "Already Claimed"
                    : "Delete";

            deleteButton.className = "delete-btn";

            if (item.type === "Found" && item.status === "Claimed") {
                deleteButton.disabled = true;
            }

            deleteButton.addEventListener("click", async function () {

                const confirmDelete = confirm(
                    "Are you sure you want to delete this item?"
                );

                if (!confirmDelete) {
                    return;
                }

                try {
                    const token = localStorage.getItem("token");

                    const response = await fetch(
                        `http://localhost:5000/api/items/${item.id}`,
                        {
                            method: "DELETE",
                            headers: {
                                "Authorization": `Bearer ${token}`
                            }
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || "Failed to delete item");
                    }

                    allItems = allItems.filter(function (savedItem) {
                        return savedItem.id !== item.id;
                    });

                    filterItems();

                    alert("Item deleted successfully!");

                } catch (error) {
                    console.error("Delete error:", error);
                    alert(error.message);
                }
            });


            card.appendChild(viewButton);
            card.appendChild(deleteButton);
            itemsContainer.appendChild(card);
        });
    }

    // Display all items initially
    // Load items from MySQL database
    async function loadItems() {

        try {
            const token = localStorage.getItem("token");

            const response = await fetch("http://localhost:5000/api/items", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load items");
            }

            allItems = formatItems(data.items);

            displayItems(allItems);

        } catch (error) {
            console.error("Error loading items:", error);

            itemsContainer.innerHTML =
                '<p class="empty-message">Unable to load items. Please log in again or try later.</p>';
        }
    }

    loadItems();

    // Search and Type Filter Functionality

    function filterItems() {

        const searchText = searchInput
            ? searchInput.value.toLowerCase()
            : "";

        const selectedType = typeFilter
            ? typeFilter.value
            : "All";

        const filteredItems = allItems.filter(function (item) {

            const matchesSearch =
                item.itemName.toLowerCase().includes(searchText);

            const matchesType =
                selectedType === "All" || item.type === selectedType;

            return matchesSearch && matchesType;
        });

        // Sort items by date
        if (sortFilter) {

            filteredItems.sort(function (a, b) {

                const dateA = new Date(a.date);
                const dateB = new Date(b.date);

                if (sortFilter.value === "Newest") {
                    return dateB - dateA;
                } else {
                    return dateA - dateB;
                }

            });
        }

        displayItems(filteredItems);
    }

    // Search event
    if (searchInput) {
        searchInput.addEventListener("input", filterItems);
    }

    // Dropdown event
    if (typeFilter) {
        typeFilter.addEventListener("change", filterItems);
    }

    // Sorting dropdown event
    if (sortFilter) {
        sortFilter.addEventListener("change", filterItems);
    }

}

// ========================================
// PART 3: SAVE FOUND ITEM WITH PHOTO
// ========================================


const foundItemForm = document.getElementById("foundItemForm");

if (foundItemForm) {

    foundItemForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const submitButton = foundItemForm.querySelector('button[type="submit"]');
        const successMessage = document.getElementById("successMessage");

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        const photoInput = document.getElementById("photo");
        const file = photoInput.files[0];

        try {

            let photoData = "";

            if (file) {
                photoData = await new Promise((resolve, reject) => {

                    const reader = new FileReader();

                    reader.onload = () => resolve(reader.result);
                    reader.onerror = () => reject(new Error("Photo could not be read"));

                    reader.readAsDataURL(file);
                });
            }

            const token = localStorage.getItem("token");

            const response = await fetch("http://localhost:5000/api/items", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({

                    item_name: document.getElementById("itemName").value,
                    type: "Found",
                    category: document.getElementById("category").value,
                    description: document.getElementById("description").value,
                    location: document.getElementById("location").value,
                    item_date: document.getElementById("date").value,
                    photo: photoData

                })

            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to submit report");
            }

            if (successMessage) {
                successMessage.textContent = "Found item reported successfully!";
                successMessage.style.display = "block";
            }

            foundItemForm.reset();

        } catch (error) {

            console.error("Found item submission error:", error);

            alert(error.message || "Unable to submit found item report.");

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Submit Found Item Report";

        }

    });
}


// ========================================
// PART 4: LOST AND FOUND MATCHING
// ========================================

const findMatchesBtn = document.getElementById("findMatchesBtn");
const matchResults = document.getElementById("matchResults");

if (findMatchesBtn && matchResults) {

    findMatchesBtn.addEventListener("click", async function () {

        matchResults.innerHTML = "";

        // Store all possible matches
        const matches = [];

        // Get reports from MySQL database
        try {
            const token = localStorage.getItem("token");

            const response = await fetch("http://localhost:5000/api/items", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load items");
            }

            const allItems = data.items.map(function (item) {
                return {
                    id: item.id,
                    itemName: item.item_name,
                    type: item.type,
                    category: item.category,
                    description: item.description,
                    location: item.location,
                    date: item.item_date,
                    photo: item.photo,
                    status: item.status
                };
            });

            const lostItems = allItems.filter(item => item.type === "Lost");
            const foundItems = allItems.filter(item => item.type === "Found");

            foundItems.forEach(function (foundItem) {

                lostItems.forEach(function (lostItem) {

                    // Compare item names
                    const lostName = (lostItem.itemName || "").toLowerCase().trim();
                    const foundName = (foundItem.itemName || "").toLowerCase().trim();

                    let score = 0;

                    if (lostName !== "" && lostName === foundName) {
                        score += 60;
                    }

                    // Compare categories
                    const lostCategory = (lostItem.category || "").toLowerCase().trim();
                    const foundCategory = (foundItem.category || "").toLowerCase().trim();

                    if (lostCategory !== "" && lostCategory === foundCategory) {
                        score += 20;
                    }

                    // Compare locations
                    const lostLocation = (lostItem.location || "").toLowerCase().trim();
                    const foundLocation = (foundItem.location || "").toLowerCase().trim();

                    if (lostLocation !== "" && lostLocation === foundLocation) {
                        score += 10;
                    }
                    // Compare dates
                    const lostDate = (lostItem.date || "").trim();
                    const foundDate = (foundItem.date || "").trim();

                    if (lostDate !== "" && lostDate === foundDate) {
                        score += 10;
                    }

                    // Compare descriptions
                    const lostWords = (lostItem.description || "").toLowerCase().split(/\s+/);
                    const foundWords = (foundItem.description || "").toLowerCase().split(/\s+/);

                    let commonWords = 0;

                    lostWords.forEach(function (word) {
                        if (word.length > 2 && foundWords.includes(word)) {
                            commonWords++;
                        }
                    });

                    score += Math.min(commonWords * 10, 40);

                    // Calculate percentage
                    const percentage = Math.round((score / 140) * 100);

                    // Store possible matches
                    if (percentage >= 40) {

                        matches.push({
                            lostItem: lostItem,
                            foundItem: foundItem,
                            score: score,
                            percentage: percentage
                        });

                    }

                });

            });

            // Sort matches from highest percentage to lowest
            matches.sort(function (a, b) {
                return b.percentage - a.percentage;
            });

            // Display sorted matches
            matches.forEach(function (match) {

                const lostItem = match.lostItem;
                const foundItem = match.foundItem;

                matchResults.innerHTML += `
                <div class="item-card match-card">

                    <h3>Possible Match</h3>
                    <h2>${match.percentage}% Match</h2>

                    <div class="match-comparison">

                        <div class="match-item">
                            <h4>LOST ITEM</h4>

                            ${lostItem.photo
                        ? `<img src="${lostItem.photo}" class="item-photo" alt="Lost Item">`
                        : `<p>No photo available</p>`
                    }

                            <h3>${lostItem.itemName}</h3>
                            <p>${lostItem.description}</p>
                            <p>Location: ${lostItem.location}</p>
                        </div>

                        <div class="match-item">
                            <h4>FOUND ITEM</h4>

                            ${foundItem.photo
                        ? `<img src="${foundItem.photo}" class="item-photo" alt="Found Item">`
                        : `<p>No photo available</p>`
                    }

                            <h3>${foundItem.itemName}</h3>
                            <p>${foundItem.description}</p>
                            <p>Location: ${foundItem.location}</p>
                            ${foundItem.status === "Claimed"
                        ? `<button disabled>Already Claimed</button>`
                        : `<button class="claim-btn" onclick="claimItem(${foundItem.id})">
          Claim This Item
       </button>`
                    }
                        </div>

                    </div>
                </div>
            `;

            });

            // If no matches are found
            if (matches.length === 0) {
                matchResults.innerHTML =
                    "<p>No possible matches found.</p>";
            }

        } catch (error) {
            console.error("Error finding matches:", error);

            matchResults.innerHTML =
                "<p>Unable to find matches. Please try again.</p>";
        }
    });
}

// ========================================
// PART 5: CLAIM FOUND ITEM
// ========================================


async function claimItem(itemId) {

    const claimDescription = prompt(
        "Please describe how you can identify this item as yours:"
    );

    if (claimDescription === null) {
        return;
    }

    if (claimDescription.trim() === "") {
        alert("Please enter a claim description.");
        return;
    }

    try {
        const token = localStorage.getItem("token");

        const response = await fetch("http://localhost:5000/api/claims", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                item_id: itemId,
                claim_description: claimDescription.trim()
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to submit claim");
        }

        alert("Your claim request has been submitted successfully!");

    } catch (error) {
        console.error("Claim error:", error);
        alert(error.message);
    }
}

// ========================================
// PART 6: DISPLAY MY CLAIMS
// ========================================
const claimsContainer = document.getElementById("claimsContainer");

if (claimsContainer) {

    // Load claims from MySQL database
    async function loadMyClaims() {

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                "http://localhost:5000/api/claims/my",
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load claims");
            }

            const claims = data.claims || [];

            claimsContainer.innerHTML = "";

            if (claims.length === 0) {

                claimsContainer.innerHTML =
                    "<p>You have not submitted any claim requests yet.</p>";

                return;
            }

            claims.forEach(function (claim) {

                const claimDate = new Date(claim.created_at)
                    .toLocaleDateString();

                claimsContainer.innerHTML += `
                    <div class="item-card">

                        <h3>Claim Request</h3>

                        <p>Claim ID: ${claim.claim_id}</p>

                        <p>Item Name: ${claim.item_name}</p>

                        <p>Item ID: ${claim.item_id}</p>

                        <p>Claim Description: ${claim.claim_description}</p>

                        <p>Claim Date: ${claimDate}</p>

                        <p>Status: ${claim.claim_status}</p>

                    </div>
                `;

            });

        } catch (error) {

            console.error("My Claims error:", error);

            claimsContainer.innerHTML =
                "<p>Unable to load your claims. Please try again.</p>";
        }
    }

    loadMyClaims();
}

// ========================================
// PART 7: ADMIN DASHBOARD
// ========================================

const adminClaimsContainer =
    document.getElementById("adminClaimsContainer");

if (adminClaimsContainer) {

    displayAdminClaims();

}

// Display all claim requests

async function displayAdminClaims(filterStatus = "All") {

    try {

        const token = localStorage.getItem("token");

        const response = await fetch(
            "http://localhost:5000/api/claims",
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load claims");
        }

        const claims = data.claims || [];

        // Calculate claim statistics
        const total = claims.length;

        const pending = claims.filter(function (claim) {
            return claim.claim_status === "Pending";
        }).length;

        const reviewed = claims.filter(function (claim) {
            return claim.claim_status === "Approved" ||
                claim.claim_status === "Rejected";
        }).length;

        document.getElementById("totalClaims").textContent = total;
        document.getElementById("pendingClaims").textContent = pending;
        document.getElementById("reviewedClaims").textContent = reviewed;

        adminClaimsContainer.innerHTML = "";

        // Filter claims
        const filteredClaims = filterStatus === "All"
            ? claims
            : claims.filter(function (claim) {
                return claim.claim_status === filterStatus;
            });

        if (filteredClaims.length === 0) {
            adminClaimsContainer.innerHTML =
                "<p>No claim requests available.</p>";
            return;
        }

        // Display claims
        filteredClaims.forEach(function (claim) {

            const claimDate =
                new Date(claim.created_at).toLocaleDateString();

            adminClaimsContainer.innerHTML += `
                <div class="item-card">

                    <h3>Claim Request</h3>

                    <p>Claim ID: ${claim.claim_id}</p>

                    <p>Found Item: ${claim.item_name}</p>

                    <p>Item ID: ${claim.item_id}</p>

                    <p>Claim Description: ${claim.claim_description}</p>

                    <p>Claim Date: ${claimDate}</p>

                    <p>Status: <strong>${claim.claim_status}</strong></p>

                    ${claim.claim_status === "Pending"
                    ? `
                        <button onclick="updateClaimStatus(${claim.claim_id}, 'Approved')">
                            Approve
                        </button>

                        <button onclick="updateClaimStatus(${claim.claim_id}, 'Rejected')">
                            Reject
                        </button>
                    `
                    : `
                        <p>This claim has already been reviewed.</p>
                    `}

                </div>
            `;
        });

    } catch (error) {

        console.error("Admin claims error:", error);

        adminClaimsContainer.innerHTML =
            "<p>Unable to load claim requests. Please try again.</p>";

    }
}

// ========================================
// ADMIN CLAIM FILTER
// ========================================

const claimFilter = document.getElementById("claimFilter");

if (claimFilter) {

    claimFilter.addEventListener("change", function () {

        displayAdminClaims(this.value);

    });

}

// ========================================
// UPDATE CLAIM STATUS
// ========================================

async function updateClaimStatus(claimId, newStatus) {

    try {

        const token = localStorage.getItem("token");

        const response = await fetch(
            `http://localhost:5000/api/claims/${claimId}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to update claim status");
        }

        alert("Claim status updated to " + newStatus);

        // Refresh Admin Dashboard
        const claimFilter = document.getElementById("claimFilter");

        displayAdminClaims(
            claimFilter ? claimFilter.value : "All"
        );

    } catch (error) {

        console.error("Update claim error:", error);

        alert(error.message);

    }
}

// Close Item Details Modal

const itemModal = document.getElementById("itemModal");
const closeModal = document.getElementById("closeModal");

if (itemModal && closeModal) {

    // Close using X button
    closeModal.addEventListener("click", function () {
        itemModal.style.display = "none";
        document.body.style.overflow = "auto";
    });

    // Close by clicking outside modal
    itemModal.addEventListener("click", function (event) {
        if (event.target === itemModal) {
            itemModal.style.display = "none";
            document.body.style.overflow = "auto";
        }
    });

    // Close using Escape key
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            itemModal.style.display = "none";
            document.body.style.overflow = "auto";
        }
    });
}
// ========================================
// BACK TO TOP BUTTON
// ========================================

const backToTop = document.getElementById("backToTop");

// Show button when scrolling down
window.addEventListener("scroll", function () {

    if (backToTop) {
        if (window.scrollY > 300) {
            backToTop.style.display = "block";
        } else {
            backToTop.style.display = "none";
        }
    }

});

// Scroll smoothly to top when clicked
if (backToTop) {

    backToTop.addEventListener("click", function () {

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    });

}
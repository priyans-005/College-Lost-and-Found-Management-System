
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Import MySQL connection
const db = require("./db");

// Create Express application
const app = express();

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.send("Lost and Found Backend API is running!");
});

// Health check route
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Backend server is working"
    });
});

// Database test route
app.get("/api/db-test", verifyToken, verifyAdmin, (req, res) => {

    db.query("SELECT 1 AS result", (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Database connection failed"
            });
        }

        res.json({
            success: true,
            message: "MySQL Database is connected!",
            result: results[0].result
        });
    });
});


// Get all Lost and Found items
app.get("/api/items", verifyToken, (req, res) => {

    const sql = "SELECT * FROM items ORDER BY created_at DESC";

    db.query(sql, (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to fetch items"
            });
        }

        res.json({
            success: true,
            count: results.length,
            items: results
        });
    });
});


// Add a new Lost or Found item
app.post("/api/items", verifyToken, (req, res) => {
    const {
        item_name,
        type,
        category,
        description,
        location,
        item_date,
        photo
    } = req.body;

    // Validate required fields
    if (!item_name || !type) {
        return res.status(400).json({
            success: false,
            message: "Item name and type are required"
        });
    }

    if (!["Lost", "Found"].includes(type)) {
        return res.status(400).json({
            success: false,
            message: "Type must be Lost or Found"
        });
    }

    const sql = `
    INSERT INTO items
    (user_id, item_name, type, category, description,
     location, item_date, photo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`;

    const values = [
        req.user.id,
        item_name,
        type,
        category || null,
        description || null,
        location || null,
        item_date || null,
        photo || null
    ];
    db.query(sql, values, (err, result) => {

        if (err) {
            console.error("Error adding item:", err.message);

            return res.status(500).json({
                success: false,
                message: "Failed to add item"
            });
        }

        res.status(201).json({
            success: true,
            message: "Item added successfully",
            itemId: result.insertId
        });
    });
});


app.get("/api/items/:id", verifyToken, (req, res) => {

    const itemId = req.params.id;

    const sql = "SELECT * FROM items WHERE id = ?";

    db.query(sql, [itemId], (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to fetch item"
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        res.json({
            success: true,
            item: results[0]
        });
    });
});

// Delete an item by ID
app.delete("/api/items/:id", verifyToken, (req, res) => {

    const itemId = req.params.id;
    const userId = req.user.id;
    const userRole = req.user.role;

    const sql = `
        DELETE FROM items
        WHERE id = ?
        AND (user_id = ? OR ? = 'admin')
        AND NOT (type = 'Found' AND status = 'Claimed')
    `;

    db.query(sql, [itemId, userId, userRole], (err, result) => {

        if (err) {
            console.error("Error deleting item:", err.message);

            return res.status(500).json({
                success: false,
                message: "Failed to delete item"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Item not found, access denied, or item already claimed"
            });
        }

        res.json({
            success: true,
            message: "Item deleted successfully"
        });
    });
});


// Submit a claim for a found item
app.post("/api/claims", verifyToken, (req, res) => {

    const { item_id, claim_description } = req.body;

    // Check required fields
    if (!item_id || !claim_description || !claim_description.trim()) {
        return res.status(400).json({
            success: false,
            message: "Item ID and claim description are required"
        });
    }

    // Check whether the item exists
    const checkSql = "SELECT * FROM items WHERE id = ?";

    db.query(checkSql, [item_id], (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to check item"
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        const item = results[0];

        // Only Found items can be claimed
        if (item.type !== "Found") {
            return res.status(400).json({
                success: false,
                message: "Only found items can be claimed"
            });
        }

        // Check item availability
        if (item.status !== "Available") {
            return res.status(409).json({
                success: false,
                message: "This item has already been claimed"
            });
        }

        // Insert claim into database
        const insertSql = `
    INSERT INTO claims (item_id, user_id, claim_description)
    VALUES (?, ?, ?)
`;

        db.query(insertSql, [item_id, req.user.id, claim_description.trim()], (err, result) => {

            if (err) {
                console.error("Claim database error:", err.message);

                return res.status(500).json({
                    success: false,
                    message: "Failed to submit claim"
                });
            }

            res.status(201).json({
                success: true,
                message: "Claim submitted successfully",
                claimId: result.insertId
            });
        }
        );
    });
});


// Get all submitted claims
app.get("/api/claims", verifyToken, verifyAdmin, (req, res) => {

    const sql = `
        SELECT
            claims.id AS claim_id,
            claims.item_id,
            claims.claim_description,
            claims.status AS claim_status,
            claims.created_at,
            items.item_name,
            items.type,
            items.category,
            items.location
        FROM claims
        JOIN items ON claims.item_id = items.id
        ORDER BY claims.created_at DESC
    `;

    db.query(sql, (err, results) => {

        if (err) {
            console.error("Error fetching claims:", err.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch claims"
            });
        }

        res.json({
            success: true,
            count: results.length,
            claims: results
        });
    });
});



// Update claim status and item status
app.put("/api/claims/:id/status", verifyToken, verifyAdmin, (req, res) => {

    const claimId = req.params.id;
    const { status } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Status must be Approved or Rejected"
        });
    }

    db.beginTransaction((err) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Transaction failed"
            });
        }

        const findSql = `
            SELECT item_id, status
            FROM claims
            WHERE id = ?
            FOR UPDATE
        `;

        db.query(findSql, [claimId], (err, results) => {

            if (err || results.length === 0) {
                return db.rollback(() => {
                    res.status(err ? 500 : 404).json({
                        success: false,
                        message: err
                            ? "Failed to find claim"
                            : "Claim not found"
                    });
                });
            }

            const claim = results[0];

            const updateClaim = (callback) => {
                db.query(
                    "UPDATE claims SET status = ? WHERE id = ?",
                    [status, claimId],
                    callback
                );
            };

            if (status === "Approved") {

                if (claim.status !== "Pending") {
                    return db.rollback(() => {
                        res.status(409).json({
                            success: false,
                            message: "Only pending claims can be approved"
                        });
                    });
                }

                const updateItem = `
                    UPDATE items
                    SET status = 'Claimed'
                    WHERE id = ? AND status = 'Available'
                `;

                db.query(updateItem, [claim.item_id], (err, result) => {

                    if (err || result.affectedRows === 0) {
                        return db.rollback(() => {
                            res.status(err ? 500 : 409).json({
                                success: false,
                                message: err
                                    ? "Failed to update item"
                                    : "Item is already claimed"
                            });
                        });
                    }

                    updateClaim((err) => {
                        if (err) {
                            return db.rollback(() => {
                                res.status(500).json({
                                    success: false,
                                    message: "Failed to update claim"
                                });
                            });
                        }

                        db.commit((err) => {
                            if (err) {
                                return db.rollback(() => {
                                    res.status(500).json({
                                        success: false,
                                        message: "Transaction failed"
                                    });
                                });
                            }

                            res.json({
                                success: true,
                                message: "Claim approved and item marked as Claimed"
                            });
                        });
                    });
                });

            } else {

                if (claim.status !== "Pending") {
                    return db.rollback(() => {
                        res.status(409).json({
                            success: false,
                            message: "Only pending claims can be rejected"
                        });
                    });
                }

                updateClaim((err) => {

                    if (err) {
                        return db.rollback(() => {
                            res.status(500).json({
                                success: false,
                                message: "Failed to reject claim"
                            });
                        });
                    }

                    db.commit((err) => {

                        if (err) {
                            return db.rollback(() => {
                                res.status(500).json({
                                    success: false,
                                    message: "Transaction failed"
                                });
                            });
                        }

                        res.json({
                            success: true,
                            message: "Claim rejected successfully"
                        });
                    });
                });
            }
        });
    });
});


// Get claims submitted by a particular user
app.get("/api/claims/my", verifyToken, (req, res) => {

    const sql = `
        SELECT
            claims.id AS claim_id,
            claims.item_id,
            claims.claim_description,
            claims.status AS claim_status,
            claims.created_at,
            items.item_name,
            items.type,
            items.category,
            items.location
        FROM claims
        JOIN items ON claims.item_id = items.id
        WHERE claims.user_id = ?
        ORDER BY claims.created_at DESC
    `;

    db.query(sql, [req.user.id], (err, results) => {

        if (err) {
            console.error("Error fetching user claims:", err.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch user claims"
            });
        }

        res.json({
            success: true,
            count: results.length,
            claims: results
        });
    });
});


// Student Registration API
app.post("/api/register", async (req, res) => {

    const { full_name, email, password } = req.body;

    // Check required fields
    if (!full_name || !email || !password) {
        return res.status(400).json({
            success: false,
            message: "All fields are required"
        });
    }

    // Check password length
    if (password.length < 6) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 6 characters long"
        });
    }

    try {

        // Check whether email already exists
        const checkSql = "SELECT id FROM users WHERE email = ?";

        db.query(checkSql, [email], async (err, results) => {

            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Database error"
                });
            }

            if (results.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "Email already registered"
                });
            }

            // Encrypt password using bcrypt
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert student into database
            const insertSql = `
                INSERT INTO users (full_name, email, password, role)
                VALUES (?, ?, ?, 'student')
            `;

            db.query(
                insertSql,
                [full_name, email, hashedPassword],
                (err, result) => {

                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: "Registration failed"
                        });
                    }

                    res.status(201).json({
                        success: true,
                        message: "Student registered successfully",
                        userId: result.insertId
                    });
                }
            );
        });

    } catch (error) {

        console.error("Registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
});


// Student Login API
app.post("/api/login", (req, res) => {

    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required"
        });
    }

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email], async (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = results[0];

        try {

            // Compare entered password with encrypted password
            const isMatch = await bcrypt.compare(
                password,
                user.password
            );

            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password"
                });
            }

            // Generate JWT token
            const token = jwt.sign(
                {
                    id: user.id,
                    email: user.email,
                    role: user.role
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "1d"
                }
            );

            // Login successful
            res.json({
                success: true,
                message: "Login successful",
                token: token,
                user: {
                    id: user.id,
                    full_name: user.full_name,
                    email: user.email,
                    role: user.role
                }
            });

        } catch (error) {

            console.error("Login error:", error.message);

            res.status(500).json({
                success: false,
                message: "Something went wrong"
            });
        }
    });
});

// JWT Authentication Middleware
function verifyToken(req, res, next) {

    // Get token from request header
    const authHeader = req.headers["authorization"];

    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided."
        });
    }

    // Extract token from Bearer header
    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Invalid token format"
        });
    }

    // Verify JWT token
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {

        if (err) {
            return res.status(403).json({
                success: false,
                message: "Invalid or expired token"
            });
        }

        // Store logged-in user information
        req.user = decoded;

        next();
    });
}

// Admin verification middleware
function verifyAdmin(req, res, next) {

    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin privileges required."
        });
    }

    next();
}


// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

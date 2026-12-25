
const registerForm = document.getElementById("registerForm");
const message = document.getElementById("message");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const full_name = document.getElementById("full_name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const response = await fetch("http://localhost:5000/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                full_name,
                email,
                password
            })
        });

        const data = await response.json();

        if (data.success) {
            message.style.color = "green";
            message.textContent = "Registration successful! Please log in.";
            registerForm.reset();
        } else {
            message.style.color = "red";
            message.textContent = data.message;
        }

    } catch (error) {
        console.error("Registration error:", error);
        message.style.color = "red";
        message.textContent = "Unable to connect to the server.";
    }
});
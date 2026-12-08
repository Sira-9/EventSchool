
// ======================================
// EVENT SCHOOL - MAIN JAVASCRIPT
// ======================================

// DATA STORAGE

function getData(key, fallback = []) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return data ?? fallback;
    } catch {
        return fallback;
    }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

let events = getData("events", [
    {
        id: 1,
        title: "Annual Science Fair 2026",
        description: "Students showcase innovative science projects.",
        category: "Academic",
        date: "2026-12-15",
        time: "09:00",
        venue: "School Auditorium",
        limit: 200,
        status: "Open for Registration"
    },
    {
        id: 2,
        title: "Annual Sports Day",
        description: "Inter-house sports competitions.",
        category: "Sports",
        date: "2026-12-20",
        time: "08:00",
        venue: "School Ground",
        limit: 500,
        status: "Planning"
    },
    {
        id: 3,
        title: "Cultural Fest",
        description: "Celebrate creativity and talent.",
        category: "Cultural",
        date: "2027-01-10",
        time: "10:00",
        venue: "Main Auditorium",
        limit: 300,
        status: "Open for Registration"
    }
]);

let registrations = getData("registrations");
let volunteers = getData("volunteers");
let expenses = getData("expenses");
let notifications = getData("notifications");
let feedback = getData("feedback");
let photos = getData("photos");

let currentUser = getData("currentUser", null);
let currentMonth = new Date(2026, 11, 1);
let selectedEvent = null;

saveData("events", events);

// UTILITIES

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function persistAll() {
    saveData("events", events);
    saveData("registrations", registrations);
    saveData("volunteers", volunteers);
    saveData("expenses", expenses);
    saveData("notifications", notifications);
    saveData("feedback", feedback);
    saveData("photos", photos);
}

function addNotification(message) {
    notifications.unshift({
        id: Date.now(),
        message,
        date: new Date().toLocaleString()
    });
    saveData("notifications", notifications);
}

function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function money(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN");
}

// LOGIN

document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    currentUser = {
        name: document.getElementById("username").value.trim(),
        email: document.getElementById("email").value.trim(),
        role: document.getElementById("role").value
    };

    if (!currentUser.name || !currentUser.email) return;

    saveData("currentUser", currentUser);
    addNotification("Welcome to EventSchool, " + currentUser.name + "!");
    startApplication();
});

function startApplication() {
    if (!currentUser) return;

    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");

    document.getElementById("welcomeUser").textContent =
        currentUser.name + " (" + currentUser.role + ")";

    document.querySelectorAll(".admin-only").forEach(element => {
        element.classList.toggle(
            "hidden",
            !["Admin", "Coordinator"].includes(currentUser.role)
        );
    });

    document.querySelectorAll(".sidebar nav a").forEach(link => {
        const label = link.textContent.trim();

        if (currentUser.role === "Student" &&
            ["Volunteers", "Budget", "Reports"].includes(label)) {
            link.classList.add("hidden");
        } else {
            link.classList.remove("hidden");
        }
    });

    showPage("dashboard");
}

function logout() {
    localStorage.removeItem("currentUser");
    currentUser = null;

    document.getElementById("app").classList.add("hidden");
    document.getElementById("loginPage").classList.remove("hidden");
    document.getElementById("loginForm").reset();
}

// NAVIGATION

function showPage(page) {
    if (!currentUser) return;

    if (currentUser.role === "Student" &&
        ["createEvent", "volunteers", "budget", "reports"].includes(page)) {
        alert("This page is available to organizers and administrators.");
        return;
    }

    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    const selectedPage = document.getElementById(page);

    if (!selectedPage) return;

    selectedPage.classList.remove("hidden");

    const titles = {
        dashboard: "Dashboard",
        events: "Events",
        createEvent: "Create Event",
        eventDetails: "Event Details",
        calendar: "Event Calendar",
        registrations: "My Registrations",
        checkin: "QR Check-in",
        notifications: "Notifications",
        volunteers: "Volunteers",
        budget: "Budget Management",
        gallery: "Photo Gallery",
        feedback: "Feedback",
        reports: "Reports & Analytics",
        profile: "My Profile"
    };

    document.getElementById("pageTitle").textContent =
        titles[page] || page;

    if (page === "dashboard") updateDashboard();
    if (page === "events") renderEvents();
    if (page === "calendar") renderCalendar();
    if (page === "registrations") renderRegistrations();
    if (page === "notifications") renderNotifications();
    if (page === "volunteers") renderVolunteers();
    if (page === "budget") renderBudget();
    if (page === "gallery") renderGallery();
    if (page === "feedback") renderFeedback();
    if (page === "reports") renderReports();
    if (page === "profile") renderProfile();
}

// DASHBOARD

function updateDashboard() {
    const mine = registrations.filter(r => r.email === currentUser.email);
    const visibleRegistrations = currentUser.role === "Student"
        ? mine
        : registrations;

    document.getElementById("totalEvents").textContent = events.length;
    document.getElementById("totalRegistrations").textContent =
        visibleRegistrations.length;
    document.getElementById("totalVolunteers").textContent = volunteers.length;
    document.getElementById("totalCheckins").textContent =
        visibleRegistrations.filter(r => r.checkedIn).length;

    const upcoming = events
        .filter(e => e.date >= new Date().toISOString().slice(0, 10))
        .slice(0, 4);

    document.getElementById("upcomingEvents").innerHTML =
        upcoming.length ? upcoming.map(event => `
            <div class="event-card">
                <span class="category">${escapeHTML(event.category)}</span>
                <h3>${escapeHTML(event.title)}</h3>
                <p>${escapeHTML(event.description)}</p>
                <p><i class="fa fa-calendar"></i> ${formatDate(event.date)}</p>
                <p><i class="fa fa-location-dot"></i> ${escapeHTML(event.venue)}</p>
                <button onclick="viewEvent(${event.id})">View Details</button>
            </div>
        `).join("") : "<p>No upcoming events.</p>";
}

// CREATE EVENT

document.getElementById("eventForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const event = {
        id: Date.now(),
        title: document.getElementById("eventTitle").value.trim(),
        description: document.getElementById("eventDescription").value.trim(),
        category: document.getElementById("eventCategory").value,
        date: document.getElementById("eventDate").value,
        time: document.getElementById("eventTime").value,
        venue: document.getElementById("eventVenue").value.trim(),
        limit: Number(document.getElementById("eventLimit").value),
        status: "Open for Registration"
    };

    if (event.date < new Date().toISOString().slice(0, 10)) {
        alert("Choose a current or future date.");
        return;
    }

    events.push(event);
    persistAll();
    addNotification("New event created: " + event.title);

    this.reset();
    alert("Event created successfully!");
    showPage("events");
});

// DISPLAY EVENTS

function renderEvents() {
    const search = document.getElementById("searchEvent").value.toLowerCase();
    const category = document.getElementById("categoryFilter").value;
    const status = document.getElementById("statusFilter").value;

    const filtered = events.filter(event =>
        event.title.toLowerCase().includes(search) &&
        (!category || event.category === category) &&
        (!status || event.status === status)
    );

    document.getElementById("eventList").innerHTML =
        filtered.length ? filtered.map(event => `
            <div class="event-card">
                <span class="category">${escapeHTML(event.category)}</span>
                <h3>${escapeHTML(event.title)}</h3>
                <p>${escapeHTML(event.description)}</p>
                <p>📅 ${formatDate(event.date)}</p>
                <p>🕒 ${escapeHTML(event.time)}</p>
                <p>📍 ${escapeHTML(event.venue)}</p>
                <p><span class="status">${escapeHTML(event.status)}</span></p>
                <button onclick="viewEvent(${event.id})">View Details</button>
                ${["Admin", "Coordinator"].includes(currentUser.role) ?
                    `<button onclick="deleteEvent(${event.id})">Delete</button>` : ""}
            </div>
        `).join("") : "<p>No matching events found.</p>";
}

function viewEvent(id) {
    selectedEvent = events.find(e => e.id === id);
    if (!selectedEvent) return;

    const count = registrations.filter(r => r.eventId === id).length;
    const alreadyRegistered = registrations.some(r =>
        r.eventId === id && r.email === currentUser.email
    );

    document.getElementById("eventDetailContent").innerHTML = `
        <div class="event-card">
            <span class="category">${escapeHTML(selectedEvent.category)}</span>
            <h2>${escapeHTML(selectedEvent.title)}</h2>
            <p>${escapeHTML(selectedEvent.description)}</p>
            <p>📅 ${formatDate(selectedEvent.date)}</p>
            <p>🕒 ${escapeHTML(selectedEvent.time)}</p>
            <p>📍 ${escapeHTML(selectedEvent.venue)}</p>
            <p>👥 ${count} / ${selectedEvent.limit} participants</p>
            <p>Status: ${escapeHTML(selectedEvent.status)}</p>
            ${currentUser.role === "Student" && !alreadyRegistered &&
                selectedEvent.status === "Open for Registration" &&
                count < selectedEvent.limit ?
                `<button onclick="registerEvent(${id})">Register Now</button>` : ""}
            ${alreadyRegistered ? "<p>You are already registered!</p>" : ""}
            ${count >= selectedEvent.limit ? "<p>Registration is full.</p>" : ""}
            <button onclick="showPage('events')">Back to Events</button>
        </div>
    `;

    showPage("eventDetails");
}

// EVENT REGISTRATION

function registerEvent(id) {
    const event = events.find(e => e.id === id);

    if (!event || event.status !== "Open for Registration") return;

    if (event.date < new Date().toISOString().slice(0, 10)) {
        alert("This event has already passed.");
        return;
    }

    if (registrations.some(r =>
        r.eventId === id && r.email === currentUser.email)) {
        alert("You are already registered.");
        return;
    }

    if (registrations.filter(r => r.eventId === id).length >= event.limit) {
        alert("This event is full.");
        return;
    }

    const registration = {
        id: Date.now(),
        eventId: id,
        email: currentUser.email,
        name: currentUser.name,
        checkedIn: false
    };

    registrations.push(registration);
    persistAll();

    addNotification("Successfully registered for " + event.title);

    alert("Registration successful!");
    showPage("registrations");
}

// REGISTRATION LIST

function renderRegistrations() {
    const mine = registrations.filter(r => r.email === currentUser.email);

    document.getElementById("registrationList").innerHTML =
        mine.length ? mine.map(r => {
            const event = events.find(e => e.id === r.eventId);
            if (!event) return "";

            return `
                <div class="data-item">
                    <h3>${escapeHTML(event.title)}</h3>
                    <p>📅 ${formatDate(event.date)}</p>
                    <p>Status: ${r.checkedIn ? "Checked In" : "Not Checked In"}</p>
                    <button onclick="generateQR(${r.id})">View QR Code</button>
                    <button onclick="cancelRegistration(${r.id})">Cancel</button>
                </div>
            `;
        }).join("") : "<p>You have no registrations yet.</p>";
}

function cancelRegistration(id) {
    if (!confirm("Cancel this registration?")) return;

    registrations = registrations.filter(r => r.id !== id);
    persistAll();
    renderRegistrations();
    updateDashboard();
}

// QR CODE GENERATION

function generateQR(id) {
    const registration = registrations.find(r => r.id === id);
    if (!registration) return;

    const event = events.find(e => e.id === registration.eventId);

    if (!event) return;

    showPage("checkin");

    document.getElementById("qrCode").innerHTML = "";

    if (typeof QRCode === "undefined") {
        document.getElementById("qrInfo").textContent =
            "QR library unavailable. Registration ID: " + id;
        return;
    }

    new QRCode(document.getElementById("qrCode"), {
        text: JSON.stringify({
            registrationId: id,
            eventId: event.id,
            email: registration.email
        }),
        width: 180,
        height: 180
    });

    document.getElementById("qrInfo").textContent =
        event.title + " | " + (registration.checkedIn ? "Already Checked In" : "Not Checked In");

    if (["Admin", "Coordinator"].includes(currentUser.role)) {
        const button = document.createElement("button");
        button.textContent = "Mark Attendance";
        button.onclick = () => markCheckin(id);
        document.getElementById("qrCode").appendChild(button);
    }
}

function markCheckin(id) {
    const registration = registrations.find(r => r.id === id);
    if (!registration || registration.checkedIn) {
        alert("Already checked in.");
        return;
    }

    registration.checkedIn = true;
    persistAll();
    alert("Attendance marked successfully!");
    showPage("registrations");
}

// DELETE EVENT

function deleteEvent(id) {
    if (!confirm("Delete this event?")) return;

    events = events.filter(e => e.id !== id);
    registrations = registrations.filter(r => r.eventId !== id);

    persistAll();
    renderEvents();
    updateDashboard();
}

// CALENDAR

function changeMonth(amount) {
    currentMonth.setMonth(currentMonth.getMonth() + amount);
    renderCalendar();
}

function renderCalendar() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    document.getElementById("calendarMonth").textContent =
        currentMonth.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let html = labels.map(day =>
        `<div class="calendar-label">${day}</div>`
    ).join("");

    for (let i = 0; i < firstDay; i++) {
        html += "<div></div>";
    }

    for (let day = 1; day <= totalDays; day++) {
        const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const dayEvents = events.filter(e => e.date === date);

        html += `
            <div class="calendar-day">
                <strong>${day}</strong>
                ${dayEvents.map(e =>
                    `<span class="calendar-event">${escapeHTML(e.title)}</span>`
                ).join("")}
            </div>
        `;
    }

    document.getElementById("calendarGrid").innerHTML = html;
}

// NOTIFICATIONS

function renderNotifications() {
    document.getElementById("notificationList").innerHTML =
        notifications.length ? notifications.map(n => `
            <div class="data-item">
                <p>🔔 ${escapeHTML(n.message)}</p>
                <small>${escapeHTML(n.date)}</small>
            </div>
        `).join("") : "<p>No notifications.</p>";
}

// VOLUNTEERS

document.getElementById("volunteerForm").addEventListener("submit", function(e) {
    e.preventDefault();

    volunteers.push({
        id: Date.now(),
        name: document.getElementById("volunteerName").value.trim(),
        task: document.getElementById("volunteerTask").value.trim()
    });

    persistAll();
    this.reset();
    renderVolunteers();
    updateDashboard();
});

function renderVolunteers() {
    document.getElementById("volunteerList").innerHTML =
        volunteers.map(v => `
            <div class="data-item">
                <h3>${escapeHTML(v.name)}</h3>
                <p>Task: ${escapeHTML(v.task)}</p>
                <button onclick="deleteVolunteer(${v.id})">Remove</button>
            </div>
        `).join("") || "<p>No volunteers added.</p>";
}

function deleteVolunteer(id) {
    volunteers = volunteers.filter(v => v.id !== id);
    persistAll();
    renderVolunteers();
    updateDashboard();
}

// BUDGET MANAGEMENT

document.getElementById("budgetForm").addEventListener("submit", function(e) {
    e.preventDefault();

    expenses.push({
        id: Date.now(),
        name: document.getElementById("budgetName").value.trim(),
        amount: Number(document.getElementById("budgetAmount").value)
    });

    persistAll();
    this.reset();
    renderBudget();
});

function renderBudget() {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);

    document.getElementById("budgetTotal").textContent =
        "Total Expenses: " + money(total);

    document.getElementById("budgetList").innerHTML =
        expenses.map(e => `
            <div class="data-item">
                ${escapeHTML(e.name)} — ${money(e.amount)}
                <button onclick="deleteExpense(${e.id})">Remove</button>
            </div>
        `).join("") || "<p>No expenses recorded.</p>";
}

function deleteExpense(id) {
    expenses = expenses.filter(e => e.id !== id);
    persistAll();
    renderBudget();
}

// PHOTO GALLERY

function uploadPhoto() {
    const file = document.getElementById("photoUpload").files[0];

    if (!file || !file.type.startsWith("image/")) {
        alert("Please select an image.");
        return;
    }

    if (file.size > 1024 * 1024) {
        alert("Choose an image smaller than 1 MB.");
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {
        photos.push({
            id: Date.now(),
            image: reader.result
        });

        try {
            persistAll();
            renderGallery();
            document.getElementById("photoUpload").value = "";
        } catch {
            photos.pop();
            alert("Storage limit reached. Try a smaller image.");
        }
    };

    reader.readAsDataURL(file);
}


const defaultGallery = [
    ["cultural-fest.jpg", "Cultural Fest"],
    ["guest-speaker.jpg", "Guest Speaker"],
    ["welcome-event.jpg", "Welcome Event"],
    ["award-ceremony.jpg", "Award Ceremony"],
    ["student-team.jpg", "Student Team"],
    ["science-exhibition.jpg", "Science Exhibition"],
    ["registration-desk.jpg", "Registration"],
    ["certificate-ceremony.jpg", "Certificate Ceremony"],
    ["event-merchandise.jpg", "Event Merchandise"]
];

function renderGallery() {
    const defaultImages = defaultGallery.map(([file, title]) => `
        <div class="photo-card">
            <img src="images/${file}" alt="${title}">
            <h3>${title}</h3>
        </div>
    `).join("");

    const uploadedImages = photos.map(p => `
        <div class="photo-card">
            <img src="${p.image}" alt="Uploaded event photo">
            <button onclick="deletePhoto(${p.id})">Delete</button>
        </div>
    `).join("");

    document.getElementById("photoGallery").innerHTML =
        defaultImages + uploadedImages;
}

function deletePhoto(id) {
    photos = photos.filter(p => p.id !== id);
    persistAll();
    renderGallery();
}

// FEEDBACK

function renderFeedback() {
    document.getElementById("feedbackEvent").innerHTML =
        events.map(e =>
            `<option value="${e.id}">${escapeHTML(e.title)}</option>`
        ).join("");

    document.getElementById("feedbackList").innerHTML =
        feedback.map(f => `
            <div class="data-item">
                <h3>${escapeHTML(f.event)}</h3>
                <p>Rating: ${"★".repeat(f.rating)}</p>
                <p>${escapeHTML(f.message)}</p>
                <small>${escapeHTML(f.name)}</small>
            </div>
        `).join("") || "<p>No feedback yet.</p>";
}

document.getElementById("feedbackForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const event = events.find(e =>
        e.id === Number(document.getElementById("feedbackEvent").value)
    );

    if (!event) return;

    feedback.push({
        id: Date.now(),
        event: event.title,
        name: currentUser.name,
        rating: Number(document.getElementById("feedbackRating").value),
        message: document.getElementById("feedbackMessage").value
    });

    persistAll();
    this.reset();
    renderFeedback();
    alert("Thank you for your feedback!");
});

// REPORTS

function renderReports() {
    const total = registrations.length;
    const checked = registrations.filter(r => r.checkedIn).length;
    const percentage = total ? Math.round(checked / total * 100) : 0;

    document.getElementById("reportEvents").textContent = events.length;
    document.getElementById("reportRegistrations").textContent = total;
    document.getElementById("reportAttendance").textContent = percentage + "%";

    document.getElementById("reportBreakdown").innerHTML =
        events.map(event => {
            const count = registrations.filter(r => r.eventId === event.id).length;

            return `
                <div class="data-item">
                    <h3>${escapeHTML(event.title)}</h3>
                    <p>Registrations: ${count}</p>
                    <p>Capacity: ${event.limit}</p>
                </div>
            `;
        }).join("");
}

// EXPORT CSV

function exportCSV() {
    const rows = [
        ["Event", "Participant", "Email", "Attendance"]
    ];

    registrations.forEach(r => {
        const event = events.find(e => e.id === r.eventId);

        rows.push([
            event?.title || "Deleted event",
            r.name,
            r.email,
            r.checkedIn ? "Checked In" : "Not Checked In"
        ]);
    });

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "EventSchool_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
}

// PROFILE

function renderProfile() {
    document.getElementById("profileName").value = currentUser.name;
    document.getElementById("profileEmail").value = currentUser.email;
}

document.getElementById("profileForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const oldEmail = currentUser.email;

    currentUser.name = document.getElementById("profileName").value.trim();
    currentUser.email = document.getElementById("profileEmail").value.trim();

    registrations.forEach(r => {
        if (r.email === oldEmail) {
            r.email = currentUser.email;
            r.name = currentUser.name;
        }
    });

    saveData("currentUser", currentUser);
    persistAll();
    document.getElementById("welcomeUser").textContent =
        currentUser.name + " (" + currentUser.role + ")";

    alert("Profile updated!");
});

// DARK MODE

function toggleTheme() {
    document.body.classList.toggle("dark");

    localStorage.setItem(
        "eventSchoolTheme",
        document.body.classList.contains("dark") ? "dark" : "light"
    );
}

// INITIALIZATION

if (localStorage.getItem("eventSchoolTheme") === "dark") {
    document.body.classList.add("dark");
}

if (currentUser) {
    startApplication();
}

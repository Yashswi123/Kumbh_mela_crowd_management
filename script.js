
let statsInterval = null;

function startCamera() {
    const feed = document.getElementById("cameraFeed");
    const placeholder = document.getElementById("cameraPlaceholder");

    feed.src = "/video_feed?t=" + new Date().getTime();
    feed.style.display = "block";
    placeholder.style.display = "none";

    document.getElementById("startBtn").disabled = true;
    document.getElementById("stopBtn").disabled = false;

    document.getElementById("cameraStatus").textContent = "Connecting...";
    document.getElementById("cameraBadge").textContent = "● CONNECTING";

    if (statsInterval) {
        clearInterval(statsInterval);
    }

    updateStats();
    statsInterval = setInterval(updateStats, 1000);
}

async function stopCamera() {
    try {
        await fetch("/stop_camera");

        document.getElementById("cameraFeed").src = "";
        document.getElementById("cameraFeed").style.display = "none";
        document.getElementById("cameraPlaceholder").style.display = "block";

        document.getElementById("startBtn").disabled = false;
        document.getElementById("stopBtn").disabled = true;

        document.getElementById("cameraStatus").textContent = "Offline";
        document.getElementById("cameraBadge").textContent = "● CAMERA OFFLINE";
        document.getElementById("cameraOverview").textContent = "OFFLINE";

        document.getElementById("peopleCount").textContent = "0";
        document.getElementById("overviewFaces").textContent = "0";
        document.getElementById("overviewCrowd").textContent = "LOW";

        if (statsInterval) {
            clearInterval(statsInterval);
            statsInterval = null;
        }

        updateCrowdStatus(0, false);

    } catch (error) {
        console.error("Unable to stop camera:", error);
    }
}

async function updateStats() {
    try {
        const response = await fetch("/stats");
        const data = await response.json();

        const count = Number(data.people) || 0;

        document.getElementById("peopleCount").textContent = count;
        document.getElementById("overviewFaces").textContent = count;

        if (data.camera === "LIVE") {
            document.getElementById("cameraStatus").textContent = "Live";
            document.getElementById("cameraBadge").textContent = "● CAMERA LIVE";
            document.getElementById("cameraOverview").textContent = "LIVE";
        } else {
            document.getElementById("cameraStatus").textContent = "Offline";
            document.getElementById("cameraBadge").textContent = "● CAMERA OFFLINE";
            document.getElementById("cameraOverview").textContent = "OFFLINE";
        }

        updateCrowdStatus(count, data.camera === "LIVE");

    } catch (error) {
        console.error("Error fetching camera statistics:", error);
    }
}

function updateCrowdStatus(count, isLive = true) {
    const status = document.getElementById("crowdStatus");
    const alert = document.getElementById("crowdAlert");
    const overview = document.getElementById("overviewCrowd");

    status.className = "";
    overview.textContent = "LOW";

    if (!isLive) {
        status.textContent = "OFFLINE";
        alert.textContent = "Start the camera to view detection results.";
        alert.style.background = "#edf1f2";
        alert.style.color = "#61717b";
        overview.textContent = "OFFLINE";
        return;
    }

    if (count >= 10) {
        status.textContent = "HIGH";
        status.classList.add("status-high");
        overview.textContent = "HIGH";

        alert.textContent = "High number of visible faces detected. Please review the camera feed.";
        alert.style.background = "#fce8e8";
        alert.style.color = "#c34d4d";

    } else if (count >= 4) {
        status.textContent = "MODERATE";
        status.classList.add("status-moderate");
        overview.textContent = "MODERATE";

        alert.textContent = "Moderate number of visible faces detected.";
        alert.style.background = "#fff3db";
        alert.style.color = "#a87921";

    } else {
        status.textContent = "LOW";
        status.classList.add("status-low");
        overview.textContent = "LOW";

        alert.textContent = "Low number of visible faces detected.";
        alert.style.background = "#e8f5ee";
        alert.style.color = "#21825a";
    }
}


// INCIDENT REPORTS
document.getElementById("incidentForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const type = document.getElementById("incidentType").value;
    const location = document.getElementById("incidentLocation").value.trim();
    const description = document.getElementById("incidentDescription").value.trim();

    if (!type || !location || !description) {
        return;
    }

    const reports = JSON.parse(localStorage.getItem("kumbhIncidentReports") || "[]");

    const report = {
        id: Date.now(),
        type: type,
        location: location,
        description: description,
        date: new Date().toLocaleString()
    };

    reports.unshift(report);

    localStorage.setItem("kumbhIncidentReports", JSON.stringify(reports));

    document.getElementById("incidentMessage").textContent =
        "Report saved on this device for demonstration.";

    this.reset();

    displayIncidentReports();
});


function displayIncidentReports() {
    const reports = JSON.parse(localStorage.getItem("kumbhIncidentReports") || "[]");

    const list = document.getElementById("incidentList");
    const count = document.getElementById("reportCount");

    count.textContent = reports.length + (reports.length === 1 ? " report" : " reports");

    if (reports.length === 0) {
        list.innerHTML = '<p class="empty-reports">No reports saved yet.</p>';
        return;
    }

    list.innerHTML = "";

    reports.forEach(report => {
        const card = document.createElement("div");
        card.className = "incident-record";

        const title = document.createElement("strong");
        title.textContent = report.type;

        const location = document.createElement("p");
        location.textContent = "Location: " + report.location;

        const description = document.createElement("p");
        description.textContent = report.description;

        const date = document.createElement("small");
        date.textContent = report.date;

        card.appendChild(title);
        card.appendChild(location);
        card.appendChild(description);
        card.appendChild(date);

        list.appendChild(card);
    });
}


// SIDEBAR NAVIGATION
document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", function() {
        document.querySelectorAll(".nav-item").forEach(link => {
            link.classList.remove("active");
        });

        this.classList.add("active");
    });
});


// INITIALIZE
document.addEventListener("DOMContentLoaded", function() {
    displayIncidentReports();
});

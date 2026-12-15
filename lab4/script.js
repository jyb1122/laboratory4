const requestForm = document.getElementById("requestForm");
const requestList = document.getElementById("requestList");
const message = document.getElementById("message");
const searchBox = document.getElementById("searchBox");
const statusFilter = document.getElementById("statusFilter");
const detailsCard = document.getElementById("detailsCard");
const detailsList = document.getElementById("details");
const detailStatus = document.getElementById("detailStatus");
const closeDetails = document.getElementById("closeDetails");
const weatherEl = document.getElementById("weather");
const STORAGE_KEY = "studentHelpDeskRequests";
let selectedReference = null;

function getRequests() {
try {
const savedData = localStorage.getItem(STORAGE_KEY);
const requests = savedData ? JSON.parse(savedData) : [];
return Array.isArray(requests) ? requests : [];
} catch (error) {
console.error("Unable to read saved requests:", error);
return [];
}
}

function saveRequests(requests) {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
return true;
} catch (error) {
console.error("Unable to save requests:", error);
return false;
}
}

function generateReferenceNumber() {
return "SH-" + Date.now().toString(36).toUpperCase()
+ "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function formatDate(isoString) {
const date = new Date(isoString);
return isNaN(date) ? "Unknown" : date.toLocaleString();
}

function displayRequests() {
const requests = getRequests();
const term = searchBox.value.trim().toLowerCase();
const status = statusFilter.value;

const visible = requests.filter(function(request) {
const matchesSearch = !term
|| String(request.reference).toLowerCase().includes(term)
|| String(request.category).toLowerCase().includes(term);
const matchesStatus = status === "All" || request.status === status;
return matchesSearch && matchesStatus;
});

requestList.replaceChildren();

if (visible.length === 0) {
const row = document.createElement("tr");
const cell = document.createElement("td");
cell.colSpan = 5;
cell.textContent = requests.length === 0
? "No requests have been submitted yet."
: "No requests match your search or filter.";
row.appendChild(cell);
requestList.appendChild(row);
return;
}

visible.forEach(function(request) {
const row = document.createElement("tr");
row.className = "clickable";
if (request.reference === selectedReference) {
row.classList.add("selected");
}
row.tabIndex = 0;
row.addEventListener("click", function() {
showDetails(request.reference);
});
row.addEventListener("keydown", function(event) {
if (event.key === "Enter" || event.key === " ") {
event.preventDefault();
showDetails(request.reference);
}
});
const values = [
request.reference,
request.studentName,
request.category,
request.priority,
request.status
];
values.forEach(function(value) {
const cell = document.createElement("td");
cell.textContent = value;
row.appendChild(cell);
});
requestList.appendChild(row);
});
}

function showDetails(reference) {
const request = getRequests().find(function(item) {
return item.reference === reference;
});
if (!request) {
return;
}
selectedReference = reference;
detailsList.replaceChildren();
const fields = [
["Reference No.", request.reference],
["Student", request.studentName],
["Category", request.category],
["Priority", request.priority],
["Location", request.location],
["Description", request.description],
["Status", request.status],
["Submitted", formatDate(request.submittedAt)]
];
fields.forEach(function(pair) {
const dt = document.createElement("dt");
const dd = document.createElement("dd");
dt.textContent = pair[0];
dd.textContent = pair[1];
detailsList.appendChild(dt);
detailsList.appendChild(dd);
});
detailStatus.value = request.status;
detailsCard.hidden = false;
displayRequests();
detailsCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

detailStatus.addEventListener("change", function() {
const requests = getRequests();
const request = requests.find(function(item) {
return item.reference === selectedReference;
});
if (!request) {
return;
}
request.status = detailStatus.value;
if (!saveRequests(requests)) {
message.textContent = "Unable to update the status. Check browser storage settings.";
return;
}
showDetails(selectedReference);
});

closeDetails.addEventListener("click", function() {
selectedReference = null;
detailsCard.hidden = true;
displayRequests();
});

searchBox.addEventListener("input", displayRequests);
statusFilter.addEventListener("change", displayRequests);

requestForm.addEventListener("submit", function(event) {
event.preventDefault();
const studentName = document.getElementById("studentName").value.trim();
const category = document.getElementById("category").value;
const priority = document.getElementById("priority").value;
const location = document.getElementById("location").value.trim();
const description = document.getElementById("description").value.trim();

if (!studentName || !category || !priority ||
!location || !description) {
message.textContent = "Please complete all required fields.";
return;
}

const request = {
reference: generateReferenceNumber(),
studentName: studentName,
category: category,
priority: priority,
location: location,
description: description,
status: "Pending",
submittedAt: new Date().toISOString()
};

const requests = getRequests();
requests.unshift(request);
if (!saveRequests(requests)) {
message.textContent =
"Unable to save the request. Check browser storage settings.";
return;
}

message.textContent =
"Request submitted successfully! Reference number: "
+ request.reference;
requestForm.reset();
// reset() clears the message via the reset listener, so set it again.
message.textContent =
"Request submitted successfully! Reference number: "
+ request.reference;
displayRequests();
});

requestForm.addEventListener("reset", function() {
message.textContent = "";
});

/* ---- API enhancement: animated weather forecast (Open-Meteo, no API key) ---- */
function weatherInfo(code) {
if (code === 0) { return { type: "sun", label: "Clear sky" }; }
if (code === 1) { return { type: "sun", label: "Mainly clear" }; }
if (code === 2) { return { type: "partly", label: "Partly cloudy" }; }
if (code === 3) { return { type: "cloud", label: "Overcast" }; }
if (code === 45 || code === 48) { return { type: "fog", label: "Fog" }; }
if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
return { type: "rain", label: "Rain" };
}
if (code >= 95) { return { type: "storm", label: "Thunderstorm" }; }
return { type: "cloud", label: "Cloudy" };
}

function el(tag, className, text) {
const node = document.createElement(tag);
if (className) { node.className = className; }
if (text !== undefined) { node.textContent = text; }
return node;
}

function createIcon(type) {
const icon = el("div", "wx-icon wx-" + type);
if (type === "sun" || type === "partly") {
const sun = el("div", "sun");
sun.appendChild(el("div", "sun-rays"));
sun.appendChild(el("div", "sun-core"));
icon.appendChild(sun);
}
if (type !== "sun") { icon.appendChild(el("div", "cloud")); }
if (type === "rain" || type === "storm") {
for (let i = 0; i < 4; i++) {
const drop = el("span", "drop");
drop.style.left = (0.26 + i * 0.16) + "em";
drop.style.animationDelay = (i * 0.25) + "s";
icon.appendChild(drop);
}
}
if (type === "storm") { icon.appendChild(el("div", "bolt")); }
if (type === "fog") {
for (let i = 0; i < 3; i++) {
const line = el("span", "fog-line");
line.style.animationDelay = (i * 0.5) + "s";
icon.appendChild(line);
}
}
return icon;
}

function countUp(node, target) {
const start = performance.now();
function step(now) {
const progress = Math.min((now - start) / 1000, 1);
node.textContent = Math.round(target * progress) + "°C";
if (progress < 1) { requestAnimationFrame(step); }
}
requestAnimationFrame(step);
}

function renderWeather(data) {
const now = weatherInfo(data.current_weather.weathercode);
document.querySelector("header").dataset.weather = now.type;
weatherEl.replaceChildren();

const current = el("div", "wx-now");
current.appendChild(createIcon(now.type));
const info = el("div");
const temp = el("div", "wx-temp", "0°C");
info.appendChild(temp);
info.appendChild(el("div", "wx-label", now.label));
info.appendChild(el("div", "wx-meta",
"Valencia City, Bukidnon • Wind " + data.current_weather.windspeed + " km/h"));
current.appendChild(info);
weatherEl.appendChild(current);
countUp(temp, Math.round(data.current_weather.temperature));

const days = el("div", "wx-days");
data.daily.time.forEach(function(dateString, index) {
const dayInfo = weatherInfo(data.daily.weathercode[index]);
const card = el("div", "wx-day");
card.style.animationDelay = (0.3 + index * 0.15) + "s";
const name = index === 0 ? "Today"
: new Date(dateString + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });
card.appendChild(el("span", "", name));
card.appendChild(createIcon(dayInfo.type));
card.appendChild(el("b", "", Math.round(data.daily.temperature_2m_max[index]) + "°"));
card.appendChild(el("span", "", Math.round(data.daily.temperature_2m_min[index]) + "°"));
card.title = dayInfo.label;
days.appendChild(card);
});
weatherEl.appendChild(days);
}

function loadWeather() {
// Valencia City, Bukidnon, Philippines
const url = "https://api.open-meteo.com/v1/forecast"
+ "?latitude=7.9064&longitude=125.0940&current_weather=true"
+ "&daily=weathercode,temperature_2m_max,temperature_2m_min"
+ "&timezone=auto&forecast_days=4";
fetch(url)
.then(function(response) {
if (!response.ok) {
throw new Error("HTTP " + response.status);
}
return response.json();
})
.then(renderWeather)
.catch(function(error) {
console.error("Weather API unavailable:", error);
weatherEl.textContent = "Campus weather unavailable (offline).";
});
}

displayRequests();
loadWeather();

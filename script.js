const currentPage = window.location.pathname.split("/").pop();

function getStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function setStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function $(id) {
  return document.getElementById(id);
}

if (currentPage !== "login.html") {
  const user = localStorage.getItem("loggedInUser");

  if (!user) {
    window.location.href = "login.html";
  } else {
    const namePart = user.split("@")[0];
    const userName = $("userName");
    const welcomeName = $("userNameWelcome");
    const avatar = document.querySelector(".avatar");

    if (userName) userName.textContent = namePart;
    if (welcomeName) welcomeName.textContent = namePart;
    if (avatar) avatar.textContent = namePart.charAt(0).toUpperCase() || "U";
  }
}

function logout() {
  localStorage.removeItem("loggedInUser");
  window.location.href = "login.html";
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(password);
}

function validateLength(value, min, max) {
  const length = value.trim().length;
  return length >= min && length <= max;
}

function validatePastOrToday(dateValue) {
  if (!dateValue) return true;
  const selected = new Date(dateValue);
  const today = new Date();
  selected.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return selected <= today;
}

function validateTodayOrFuture(dateValue) {
  if (!dateValue) return false;
  const selected = new Date(dateValue);
  const today = new Date();
  selected.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return selected >= today;
}

function showError(fieldId, message) {
  const input = $(fieldId);
  const error = $(`${fieldId}Error`);
  if (!input || !error) return;
  input.classList.add("invalid");
  input.classList.remove("valid");
  error.textContent = message;
}

function showValid(fieldId) {
  const input = $(fieldId);
  const error = $(`${fieldId}Error`);
  if (!input || !error) return;
  input.classList.remove("invalid");
  input.classList.toggle("valid", Boolean(input.value.trim()));
  error.textContent = "";
}

let toastHost = null;
function getToastHost() {
  if (toastHost) return toastHost;
  toastHost = document.createElement("div");
  toastHost.className = "toast-stack";
  document.body.appendChild(toastHost);
  return toastHost;
}

function showToast(title, message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-mark">${type === "success" ? "OK" : "i"}</div>
    <div>
      <strong>${title}</strong>
      <p>${message}</p>
    </div>
  `;
  getToastHost().appendChild(toast);
  window.setTimeout(() => toast.remove(), 3400);
}

function formatDate(dateValue) {
  if (!dateValue) return "Not added";
  return new Date(dateValue).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function escapeCsv(value) {
  const stringValue = value == null ? "" : String(value);
  return `"${stringValue.replace(/"/g, "\"\"")}"`;
}

const loginForm = $("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = $("email").value.trim();
    const password = $("password").value;
    let valid = true;

    if (!validateEmail(email)) {
      showError("email", "Enter a valid email address.");
      valid = false;
    } else {
      showValid("email");
    }

    if (!validatePassword(password)) {
      showError("password", "Use 8+ characters with upper, lower, number, and symbol.");
      valid = false;
    } else {
      showValid("password");
    }

    if (!valid) return;

    localStorage.setItem("loggedInUser", email);
    showToast("Welcome", "Login successful.", "success");
    window.location.href = "dashboard.html";
  });

  $("email")?.addEventListener("input", () => {
    const value = $("email").value.trim();
    if (!value) showError("email", "Email is required.");
    else if (!validateEmail(value)) showError("email", "Enter a valid email address.");
    else showValid("email");
  });

  $("password")?.addEventListener("input", () => {
    const value = $("password").value;
    if (!value) showError("password", "Password is required.");
    else if (!validatePassword(value)) showError("password", "Use 8+ characters with upper, lower, number, and symbol.");
    else showValid("password");
  });

  $("showPwd")?.addEventListener("change", (event) => {
    $("password").type = event.target.checked ? "text" : "password";
  });
}

let jobs = getStorage("jobs", []);
if (!localStorage.getItem("dummyLoaded")) {
  jobs = [
    { company: "Indeed", role: "Frontend Developer", status: "Interview", location: "Remote", salary: "10 LPA", appliedDate: "2026-03-03", notes: "Second round with design systems team." },
    { company: "Amazon", role: "Backend Developer", status: "Applied", location: "Hyderabad", salary: "14 LPA", appliedDate: "2026-03-01", notes: "Waiting for recruiter response." },
    { company: "Microsoft", role: "Full Stack Developer", status: "Offer", location: "Bengaluru", salary: "18 LPA", appliedDate: "2026-02-26", notes: "Offer details received by email." },
    { company: "Infosys", role: "Software Engineer", status: "Rejected", location: "Chennai", salary: "6.5 LPA", appliedDate: "2026-02-21", notes: "Closed after technical round." }
  ];
  setStorage("jobs", jobs);
  localStorage.setItem("dummyLoaded", "true");
}

let interviews = getStorage("interviews", []);
if (!interviews.length) {
  interviews = [
    { company: "Indeed", role: "Frontend Developer", date: "2026-03-12", time: "11:00", mode: "Online", round: "Technical Round 2", prep: "Review accessibility, reusable components, and state management." }
  ];
  setStorage("interviews", interviews);
}

let notes = getStorage("notes", []);
let settings = getStorage("settings", {
  email: localStorage.getItem("loggedInUser") || "",
  reminderDays: "3",
  theme: "Light",
  weeklySummary: "Enabled"
});

let editIndex = null;
let pendingDeleteIndex = null;
let activeStatusFilter = "All";
let activeSearchTerm = "";

const jobRules = {
  company: (value) => (!value.trim() ? "Company name is required." : !validateLength(value, 2, 50) ? "Use 2 to 50 characters." : ""),
  role: (value) => (!value.trim() ? "Job role is required." : !validateLength(value, 2, 60) ? "Use 2 to 60 characters." : ""),
  status: (value) => (!value ? "Select an application status." : ""),
  location: (value) => (value.trim() && !validateLength(value, 2, 50) ? "Use 2 to 50 characters." : ""),
  salary: (value) => (value.trim() && value.trim().length > 25 ? "Keep salary under 25 characters." : ""),
  appliedDate: (value) => (!validatePastOrToday(value) ? "Applied date cannot be in the future." : ""),
  notes: (value) => (value.trim().length > 220 ? "Keep notes under 220 characters." : "")
};

function validateField(fieldId, rules) {
  const input = $(fieldId);
  const rule = rules[fieldId];
  if (!input || !rule) return true;
  const message = rule(input.value);
  if (message) {
    showError(fieldId, message);
    return false;
  }
  showValid(fieldId);
  return true;
}

const jobForm = $("jobForm");
if (jobForm) {
  Object.keys(jobRules).forEach((fieldId) => {
    $(fieldId)?.addEventListener("input", () => validateField(fieldId, jobRules));
    $(fieldId)?.addEventListener("change", () => validateField(fieldId, jobRules));
  });

  const editData = getStorage("editData", null);
  if (editData) {
    $("company").value = editData.job.company || "";
    $("role").value = editData.job.role || "";
    $("status").value = editData.job.status || "";
    $("location").value = editData.job.location || "";
    $("salary").value = editData.job.salary || "";
    $("appliedDate").value = editData.job.appliedDate || "";
    $("notes").value = editData.job.notes || "";
    editIndex = editData.index;
    localStorage.removeItem("editData");
  }

  jobForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const valid = Object.keys(jobRules).every((fieldId) => validateField(fieldId, jobRules));
    if (!valid) return;

    const nextJob = {
      company: $("company").value.trim(),
      role: $("role").value.trim(),
      status: $("status").value,
      location: $("location").value.trim(),
      salary: $("salary").value.trim(),
      appliedDate: $("appliedDate").value,
      notes: $("notes").value.trim()
    };

    if (editIndex !== null) jobs[editIndex] = nextJob;
    else jobs.unshift(nextJob);

    setStorage("jobs", jobs);
    jobForm.reset();
    editIndex = null;
    Object.keys(jobRules).forEach((fieldId) => {
      $(fieldId)?.classList.remove("valid", "invalid");
      const error = $(`${fieldId}Error`);
      if (error) error.textContent = "";
    });
    showToast("Saved", "Application added to your tracker.", "success");
    $("successModal")?.classList.add("show");
  });
}

function closeModal() {
  $("successModal")?.classList.remove("show");
  window.location.href = "applications.html";
}

function updateDashboardStats() {
  if (!$("totalCount")) return;
  $("totalCount").textContent = jobs.length;
  $("interviewCount").textContent = jobs.filter((job) => job.status === "Interview").length;
  $("offerCount").textContent = jobs.filter((job) => job.status === "Offer").length;
}
updateDashboardStats();

const chartCanvas = $("jobChart");
if (chartCanvas && window.Chart) {
  new Chart(chartCanvas, {
    type: "doughnut",
    data: {
      labels: ["Applied", "Interview", "Offer", "Rejected"],
      datasets: [{
        data: [
          jobs.filter((job) => job.status === "Applied").length,
          jobs.filter((job) => job.status === "Interview").length,
          jobs.filter((job) => job.status === "Offer").length,
          jobs.filter((job) => job.status === "Rejected").length
        ],
        backgroundColor: ["#3b82f6", "#f59e0b", "#10b981", "#ef4444"],
        borderWidth: 0,
        hoverOffset: 10
      }]
    },
    options: {
      plugins: {
        legend: {
          position: "bottom",
          labels: { boxWidth: 12, padding: 18, color: "#334155", font: { family: "Outfit", size: 13 } }
        }
      },
      cutout: "68%"
    }
  });
}

function getFilteredJobs() {
  return jobs.filter((job) => {
    const matchesStatus = activeStatusFilter === "All" || job.status === activeStatusFilter;
    const matchesSearch = [job.company, job.role, job.status, job.location, job.salary, job.notes]
      .join(" ")
      .toLowerCase()
      .includes(activeSearchTerm);
    return matchesStatus && matchesSearch;
  });
}

function updateResultsCount(count) {
  if ($("resultsCount")) $("resultsCount").textContent = `${count} result${count === 1 ? "" : "s"}`;
}

function startEdit(index) {
  setStorage("editData", { job: jobs[index], index });
  window.location.href = "add-application.html";
}

function startView(index) {
  localStorage.setItem("selectedApplicationIndex", String(index));
  window.location.href = "application-details.html";
}

function deleteJob(index) {
  pendingDeleteIndex = index;
  $("deleteModal")?.classList.add("show");
}

function closeDeleteModal() {
  pendingDeleteIndex = null;
  $("deleteModal")?.classList.remove("show");
}

function confirmDelete() {
  if (pendingDeleteIndex === null) return;
  jobs.splice(pendingDeleteIndex, 1);
  setStorage("jobs", jobs);
  closeDeleteModal();
  applyApplicationFilters();
  updateDashboardStats();
  showToast("Deleted", "Application removed successfully.", "success");
}

function renderApplications(jobList) {
  const tableList = $("applicationList");
  const cardList = $("applicationCards");
  const emptyState = $("emptyState");
  if (!tableList || !cardList) return;

  tableList.innerHTML = "";
  cardList.innerHTML = "";

  if (!jobList.length) {
    emptyState?.classList.remove("hidden");
    updateResultsCount(0);
    return;
  }

  emptyState?.classList.add("hidden");
  updateResultsCount(jobList.length);

  jobList.forEach((job) => {
    const originalIndex = jobs.indexOf(job);
    const actions = `
      <div class="app-actions">
        <button type="button" class="edit-btn" onclick="startView(${originalIndex})">View</button>
        <button type="button" class="edit-btn" onclick="startEdit(${originalIndex})">Edit</button>
        <button type="button" class="delete-btn" onclick="deleteJob(${originalIndex})">Delete</button>
      </div>
    `;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="company-cell"><strong>${job.company}</strong><span>${job.location || "Location not added"}</span></td>
      <td><strong>${job.role}</strong><div class="meta-text">${formatDate(job.appliedDate)}</div></td>
      <td><span class="badge ${job.status.toLowerCase()}">${job.status}</span></td>
      <td>${actions}</td>
    `;
    tableList.appendChild(row);

    const card = document.createElement("article");
    card.className = "mobile-card";
    card.innerHTML = `
      <div class="mobile-card-header"><div><h3>${job.company}</h3><p>${job.role}</p></div><span class="badge ${job.status.toLowerCase()}">${job.status}</span></div>
      <div class="mobile-meta">
        <span class="meta-text">Location: ${job.location || "Not added"}</span>
        <span class="meta-text">Applied: ${formatDate(job.appliedDate)}</span>
        <span class="meta-text">Salary: ${job.salary || "Not added"}</span>
      </div>
      <div class="mobile-card-footer"><p>${job.notes || "No notes added yet."}</p>${actions}</div>
    `;
    cardList.appendChild(card);
  });
}

function applyApplicationFilters() {
  renderApplications(getFilteredJobs());
}

if ($("applicationList")) applyApplicationFilters();

$("searchInput")?.addEventListener("input", (event) => {
  activeSearchTerm = event.target.value.trim().toLowerCase();
  applyApplicationFilters();
});

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    activeStatusFilter = button.dataset.status || "All";
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.remove("active"));
    button.classList.add("active");
    applyApplicationFilters();
  });
});

$("exportCsvBtn")?.addEventListener("click", () => {
  const filteredJobs = getFilteredJobs();
  if (!filteredJobs.length) {
    showToast("No data", "There are no applications to export.", "info");
    return;
  }

  const header = ["Company", "Role", "Status", "Location", "Salary", "Applied Date", "Notes"];
  const rows = filteredJobs.map((job) => [job.company, job.role, job.status, job.location || "", job.salary || "", job.appliedDate || "", job.notes || ""]);
  const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "jobtrackr-applications.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Exported", "CSV file downloaded successfully.", "success");
});

$("confirmDeleteBtn")?.addEventListener("click", confirmDelete);
$("cancelDeleteBtn")?.addEventListener("click", closeDeleteModal);

function renderApplicationDetails() {
  if (!$("applicationSummary")) return;
  const savedIndex = Number(localStorage.getItem("selectedApplicationIndex"));
  const job = jobs[savedIndex] || jobs[0];

  if (!job) {
    $("detailTitle").textContent = "No application selected";
    $("detailSubtitle").textContent = "Add an application first to see detailed information.";
    return;
  }

  $("detailTitle").textContent = `${job.company} - ${job.role}`;
  $("detailSubtitle").textContent = `Current status: ${job.status}`;
  $("applicationSummary").innerHTML = `
    <div class="detail-row"><strong>Company</strong><span>${job.company}</span></div>
    <div class="detail-row"><strong>Role</strong><span>${job.role}</span></div>
    <div class="detail-row"><strong>Status</strong><span>${job.status}</span></div>
    <div class="detail-row"><strong>Location</strong><span>${job.location || "Not added"}</span></div>
    <div class="detail-row"><strong>Expected salary</strong><span>${job.salary || "Not added"}</span></div>
    <div class="detail-row"><strong>Applied date</strong><span>${formatDate(job.appliedDate)}</span></div>
    <div class="detail-row"><strong>Notes</strong><span>${job.notes || "No notes added yet."}</span></div>
  `;
  $("applicationTimeline").innerHTML = `
    <div class="timeline-item"><strong>Application created</strong><p>${formatDate(job.appliedDate)}</p></div>
    <div class="timeline-item"><strong>Status update</strong><p>${job.status}</p></div>
    <div class="timeline-item"><strong>Current focus</strong><p>${job.status === "Interview" ? "Prepare interview stories and technical examples." : job.status === "Offer" ? "Review compensation and next steps." : "Track recruiter communication and follow-ups."}</p></div>
  `;
}
renderApplicationDetails();

const interviewRules = {
  interviewCompany: (value) => (!validateLength(value, 2, 50) ? "Use 2 to 50 characters." : ""),
  interviewRole: (value) => (!validateLength(value, 2, 60) ? "Use 2 to 60 characters." : ""),
  interviewDate: (value) => (!validateTodayOrFuture(value) ? "Interview date must be today or later." : ""),
  interviewTime: (value) => (!value ? "Time is required." : ""),
  interviewMode: (value) => (!value ? "Select an interview mode." : ""),
  interviewRound: (value) => (!validateLength(value, 2, 40) ? "Use 2 to 40 characters." : ""),
  interviewPrep: (value) => (value.trim().length > 220 ? "Keep prep notes under 220 characters." : "")
};

function renderInterviews() {
  if (!$("interviewList")) return;
  $("interviewList").innerHTML = "";
  $("interviewEmpty")?.classList.toggle("hidden", interviews.length > 0);
  interviews
    .slice()
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .forEach((item) => {
      const card = document.createElement("article");
      card.className = "stack-item";
      card.innerHTML = `
        <span class="item-kicker">${item.mode}</span>
        <strong>${item.company} - ${item.round}</strong>
        <p>${item.role}</p>
        <p>${formatDate(item.date)} at ${item.time}</p>
        <p>${item.prep || "No prep notes added."}</p>
      `;
      $("interviewList").appendChild(card);
    });
}

const interviewForm = $("interviewForm");
if (interviewForm) {
  Object.keys(interviewRules).forEach((fieldId) => {
    $(fieldId)?.addEventListener("input", () => validateField(fieldId, interviewRules));
    $(fieldId)?.addEventListener("change", () => validateField(fieldId, interviewRules));
  });

  interviewForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const valid = Object.keys(interviewRules).every((fieldId) => validateField(fieldId, interviewRules));
    if (!valid) return;

    interviews.unshift({
      company: $("interviewCompany").value.trim(),
      role: $("interviewRole").value.trim(),
      date: $("interviewDate").value,
      time: $("interviewTime").value,
      mode: $("interviewMode").value,
      round: $("interviewRound").value.trim(),
      prep: $("interviewPrep").value.trim()
    });
    setStorage("interviews", interviews);
    interviewForm.reset();
    renderInterviews();
    showToast("Saved", "Interview schedule saved.", "success");
  });
}
renderInterviews();

const noteRules = {
  noteTitle: (value) => (!validateLength(value, 2, 60) ? "Use 2 to 60 characters." : ""),
  noteCompany: (value) => (value.trim() && !validateLength(value, 2, 50) ? "Use 2 to 50 characters." : ""),
  noteContent: (value) => (!validateLength(value, 6, 260) ? "Use 6 to 260 characters." : "")
};

function renderNotes() {
  if (!$("notesList")) return;
  $("notesList").innerHTML = "";
  $("notesEmpty")?.classList.toggle("hidden", notes.length > 0);
  notes.forEach((note) => {
    const card = document.createElement("article");
    card.className = "stack-item";
    card.innerHTML = `
      <span class="item-kicker">${note.company || "General note"}</span>
      <strong>${note.title}</strong>
      <p>${note.content}</p>
      <p>${formatDate(note.createdAt)}</p>
    `;
    $("notesList").appendChild(card);
  });
}

const noteForm = $("noteForm");
if (noteForm) {
  Object.keys(noteRules).forEach((fieldId) => {
    $(fieldId)?.addEventListener("input", () => validateField(fieldId, noteRules));
  });

  noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const valid = Object.keys(noteRules).every((fieldId) => validateField(fieldId, noteRules));
    if (!valid) return;
    notes.unshift({
      title: $("noteTitle").value.trim(),
      company: $("noteCompany").value.trim(),
      content: $("noteContent").value.trim(),
      createdAt: new Date().toISOString().slice(0, 10)
    });
    setStorage("notes", notes);
    noteForm.reset();
    renderNotes();
    showToast("Saved", "Note added successfully.", "success");
  });
}
renderNotes();

function renderStatusBoard() {
  if (!$("statusBoard")) return;
  const statuses = ["Applied", "Interview", "Offer", "Rejected"];
  $("statusBoard").innerHTML = "";

  statuses.forEach((status) => {
    const column = document.createElement("section");
    column.className = "status-column";
    const items = jobs.filter((job) => job.status === status);
    column.innerHTML = `
      <div class="status-column-header">
        <h3>${status}</h3>
        <span class="status-count">${items.length}</span>
      </div>
      ${items.length ? items.map((job) => `<article class="status-item"><strong>${job.company}</strong><p>${job.role}</p><p>${job.location || "Location not added"}</p></article>`).join("") : '<article class="status-item"><p>No applications in this stage.</p></article>'}
    `;
    $("statusBoard").appendChild(column);
  });
}
renderStatusBoard();

function renderNotifications() {
  if (!$("notificationList")) return;
  const alerts = [];
  interviews.forEach((item) => alerts.push({ title: `${item.company} interview coming up`, text: `${formatDate(item.date)} at ${item.time} for ${item.round}.` }));
  jobs.filter((job) => job.status === "Offer").forEach((job) => alerts.push({ title: `${job.company} sent an offer`, text: `Review salary details and next steps for ${job.role}.` }));
  jobs.filter((job) => job.status === "Interview").forEach((job) => alerts.push({ title: `${job.company} is in interview stage`, text: `Make sure prep notes are updated for ${job.role}.` }));
  if (!alerts.length) alerts.push({ title: "No pending alerts", text: "Your tracker is currently up to date." });

  $("notificationList").innerHTML = alerts.map((item) => `
    <article class="stack-item">
      <span class="item-kicker">Notification</span>
      <strong>${item.title}</strong>
      <p>${item.text}</p>
    </article>
  `).join("");
}
renderNotifications();

function renderReports() {
  if (!$("reportMetrics")) return;

  const applied = jobs.filter((job) => job.status === "Applied").length;
  const interview = jobs.filter((job) => job.status === "Interview").length;
  const offer = jobs.filter((job) => job.status === "Offer").length;
  const rejected = jobs.filter((job) => job.status === "Rejected").length;
  const responseRate = jobs.length ? Math.round(((interview + offer + rejected) / jobs.length) * 100) : 0;
  const offerRate = jobs.length ? Math.round((offer / jobs.length) * 100) : 0;

  $("reportMetrics").innerHTML = `
    <article class="stat-card accent-blue"><p>Total applications</p><h3>${jobs.length}</h3><span>Full pipeline count</span></article>
    <article class="stat-card accent-amber"><p>Response rate</p><h3>${responseRate}%</h3><span>Applications with any outcome</span></article>
    <article class="stat-card accent-green"><p>Offer rate</p><h3>${offerRate}%</h3><span>Offers against all applications</span></article>
  `;

  $("reportInsights").innerHTML = `
    <article class="stack-item"><strong>Applied roles</strong><p>${applied} roles are still awaiting recruiter movement.</p></article>
    <article class="stack-item"><strong>Interview load</strong><p>${interview} roles are currently active in interview stage.</p></article>
    <article class="stack-item"><strong>Closed outcomes</strong><p>${offer + rejected} roles already reached a final decision.</p></article>
  `;

  const companyCounts = {};
  jobs.forEach((job) => {
    companyCounts[job.company] = (companyCounts[job.company] || 0) + 1;
  });

  $("reportCompanies").innerHTML = Object.entries(companyCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([company, count]) => `<article class="stack-item"><strong>${company}</strong><p>${count} application${count === 1 ? "" : "s"} tracked.</p></article>`)
    .join("");
}
renderReports();

const settingsRules = {
  settingsEmail: (value) => (!validateEmail(value.trim()) ? "Enter a valid email address." : ""),
  settingsReminderDays: (value) => {
    const number = Number(value);
    return !number || number < 1 || number > 30 ? "Enter a value between 1 and 30." : "";
  },
  settingsTheme: (value) => (!value ? "Select a theme preference." : ""),
  settingsWeeklySummary: (value) => (!value ? "Select a summary preference." : "")
};

function renderSettingsSummary() {
  if (!$("settingsSummary")) return;
  $("settingsSummary").innerHTML = `
    <div class="detail-row"><strong>Email</strong><span>${settings.email || "Not set"}</span></div>
    <div class="detail-row"><strong>Reminder days</strong><span>${settings.reminderDays || "Not set"}</span></div>
    <div class="detail-row"><strong>Theme</strong><span>${settings.theme || "Not set"}</span></div>
    <div class="detail-row"><strong>Weekly summary</strong><span>${settings.weeklySummary || "Not set"}</span></div>
  `;
}

const settingsForm = $("settingsForm");
if (settingsForm) {
  $("settingsEmail").value = settings.email || "";
  $("settingsReminderDays").value = settings.reminderDays || "";
  $("settingsTheme").value = settings.theme || "";
  $("settingsWeeklySummary").value = settings.weeklySummary || "";

  Object.keys(settingsRules).forEach((fieldId) => {
    $(fieldId)?.addEventListener("input", () => validateField(fieldId, settingsRules));
    $(fieldId)?.addEventListener("change", () => validateField(fieldId, settingsRules));
  });

  settingsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const valid = Object.keys(settingsRules).every((fieldId) => validateField(fieldId, settingsRules));
    if (!valid) return;

    settings = {
      email: $("settingsEmail").value.trim(),
      reminderDays: $("settingsReminderDays").value.trim(),
      theme: $("settingsTheme").value,
      weeklySummary: $("settingsWeeklySummary").value
    };
    setStorage("settings", settings);
    renderSettingsSummary();
    showToast("Saved", "Settings updated successfully.", "success");
  });
}
renderSettingsSummary();

const helpRules = {
  helpName: (value) => (!validateLength(value, 2, 50) ? "Use 2 to 50 characters." : ""),
  helpEmail: (value) => (!validateEmail(value.trim()) ? "Enter a valid email address." : ""),
  helpTopic: (value) => (!validateLength(value, 3, 60) ? "Use 3 to 60 characters." : ""),
  helpMessage: (value) => (!validateLength(value, 10, 260) ? "Use 10 to 260 characters." : "")
};

const helpForm = $("helpForm");
if (helpForm) {
  Object.keys(helpRules).forEach((fieldId) => {
    $(fieldId)?.addEventListener("input", () => validateField(fieldId, helpRules));
  });

  helpForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const valid = Object.keys(helpRules).every((fieldId) => validateField(fieldId, helpRules));
    if (!valid) return;
    helpForm.reset();
    showToast("Sent", "Support request submitted locally.", "success");
  });
}

window.addEventListener("click", (event) => {
  const successModal = $("successModal");
  const deleteModal = $("deleteModal");
  if (successModal && event.target === successModal) closeModal();
  if (deleteModal && event.target === deleteModal) closeDeleteModal();
});

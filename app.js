(function () {
  "use strict";

  const STORAGE_KEY = "nz_static_demo_data_v1";
  const LOGIN_KEY = "nz_static_demo_login_v1";
  const app = document.getElementById("app");
  let data = loadData();
  let loggedIn = sessionStorage.getItem(LOGIN_KEY) === "true";
  let ui = { clientSearch: "", clientStatus: "", clientProgram: "", profileTab: "summary", showAddClient: false, editingClientId: null, editingTeamId: null, showAddEnrollment: false, pendingRemoval: null, plannerFilter: "all", toast: "" };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function loadData() {
    try {
      const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      if (stored?.version === window.NZ_SEED_DATA.version) return stored;
    } catch (_) {}
    const seeded = clone(window.NZ_SEED_DATA);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  function save(message) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (message) {
      ui.toast = message;
      window.setTimeout(() => { ui.toast = ""; render(); }, 2200);
    }
  }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
  }
  function id(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
  function icon(name, size = 18, className = "") {
    const source = window.NZ_ICONS?.[name] || "";
    return source
      .replace('width="24"', `width="${size}"`)
      .replace('height="24"', `height="${size}"`)
      .replace("<svg ", `<svg${className ? ` class="${className}"` : ""} `);
  }
  function initials(name) { return String(name).split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(); }
  function label(value) { return String(value ?? "").replaceAll("_", " ").toLowerCase(); }
  function roleLabel(value) { return ({ ADMIN: "Administrator", CASE_MANAGER: "Youth support", THERAPIST: "Wellness", SUPERVISOR: "Program director" })[value] || value; }
  function status(value) { return `<span class="status status-${esc(String(value).toLowerCase().replaceAll("_", "-"))}">${esc(label(value))}</span>`; }
  function program(idValue) { return data.programs.find((item) => item.id === idValue); }
  function client(idValue) { return data.clients.find((item) => item.id === idValue); }
  function enrollment(clientValue, programId) { return clientValue.programs.find((item) => item.programId === programId); }
  function route() { return (location.hash || "#/dashboard").slice(2).split("?")[0].split("/").filter(Boolean); }
  function go(path) { location.hash = `#/${path}`; }
  function formObject(form) { return Object.fromEntries(new FormData(form).entries()); }

  function render() {
    if (!loggedIn) {
      app.innerHTML = renderLogin();
      return;
    }
    const parts = route();
    const area = parts[0] || "dashboard";
    let content;
    if (area === "clients" && parts[1]) content = renderClientProfile(parts[1]);
    else if (area === "clients") content = renderClients();
    else if (area === "programs" && parts[1]) content = renderProgram(parts[1]);
    else if (area === "programs") content = renderPrograms();
    else if (area === "team") content = renderTeam();
    else content = renderDashboard();
    app.innerHTML = renderShell(area, content) + (ui.toast ? `<div class="static-toast" role="status">${esc(ui.toast)}</div>` : "");
  }

  function renderLogin() {
    return `<main class="login-page">
      <section class="login-shell">
        <div class="login-story">
          <div class="login-logo-panel"><img class="login-logo" src="./assets/nz-logo-blue.webp" alt="The Neutral Zone" /></div>
          <div><span class="eyebrow light">Neutral Zone staff workspace</span><h1>Youth relationships, programs, and progress in one place.</h1><p>A practical workspace built around youth voice, creativity, leadership, and meaningful next steps.</p></div>
          <div class="mission-line">${icon("CheckCircle2", 18)}<span>Supporting young people to embrace their power and shape their futures.</span></div>
        </div>
        <div class="login-box">
          <div><span class="eyebrow">Welcome back</span><h2>Sign in to the workspace</h2><p class="muted">Demo credentials are filled in for this prototype.</p></div>
          <form data-form="login">
            <label>Email<input name="email" type="email" value="admin@neutral-zone.test" required /></label>
            <label>Password<input name="password" type="password" value="password123" required /></label>
            <button class="primary">Sign in</button>
          </form>
          <div class="form-help">Static prototype only. All youth records are fictional.</div>
        </div>
      </section>
    </main>`;
  }

  function renderShell(area, content) {
    const user = data.currentUser;
    return `<div class="app-shell">
      <aside class="sidebar">
        <div class="brand-lockup"><div class="brand-logo-panel"><img class="brand-logo" src="./assets/nz-logo-blue.webp" alt="The Neutral Zone" /></div><span>Youth support workspace</span></div>
        <nav class="nav" aria-label="Main navigation">
          ${navLink("dashboard", "Overview", "LayoutDashboard", area)}
          ${navLink("clients", "Youth", "UsersRound", area)}
          ${navLink("programs", "Programs", "Shapes", area)}
          ${navLink("team", "Team", "UserRoundCog", area)}
        </nav>
        <div class="sidebar-note"><strong>Youth power.</strong><span>Creative futures, shaped together.</span></div>
      </aside>
      <main class="shell-main">
        <header class="topbar"><div class="topbar-context"><span class="eyebrow">Staff workspace</span><span class="topbar-date">Neutral Zone, Ann Arbor</span></div><div class="user-menu"><div class="avatar small">${initials(user.name)}</div><div class="user-copy"><strong>${esc(user.name)}</strong><span>${esc(user.role)}</span></div><button class="icon-button" data-action="logout" title="Log out" aria-label="Log out">${icon("LogOut", 17)}</button></div></header>
        <div class="content">${content}</div>
      </main>
    </div>`;
  }
  function navLink(path, text, iconName, area) { return `<a href="#/${path}" class="${area === path ? "active" : ""}">${icon(iconName, 18)}${text}</a>`; }

  function renderDashboard() {
    const active = data.clients.filter((item) => item.status === "ACTIVE").length;
    const follow = data.clients.filter((item) => item.status === "NEEDS_FOLLOW_UP");
    const openGoals = data.clients.flatMap((item) => item.goals.map((goal) => ({ ...goal, client: item }))).filter((goal) => !["COMPLETED", "DISCONTINUED"].includes(goal.status));
    const enrollments = data.clients.reduce((sum, item) => sum + item.programs.filter((entry) => entry.status === "ACTIVE").length, 0);
    const recentNotes = data.clients.flatMap((item) => item.notes.map((note) => ({ ...note, client: item }))).slice(0, 4);
    const overdue = data.clients.flatMap((item) => item.goals.flatMap((goal) => goal.actions.filter((action) => !action.completed).map((action) => ({ ...action, client: item })))).slice(0, 4);
    const programReach = data.programs.map((item) => ({ ...item, count: programEnrollments(item.id).filter((entry) => entry.enrollment.status === "ACTIVE").length })).filter((item) => item.count > 0).slice(0, 6);
    return `<div class="workspace-stack">
      <section class="page-heading"><div><span class="eyebrow">Youth-centered coordination</span><h1>Youth overview</h1><p>See who needs connection, what young people are working toward, and where they are participating.</p></div><a class="button primary" href="#/clients">${icon("UserPlus", 18)} Add youth</a></section>
      <div class="dashboard-grid">
        <section class="metric-grid full-span">
          ${metric(active, "Active youth", "#/clients?status=ACTIVE", "UsersRound", "blue")}
          ${metric(follow.length, "Need follow-up", "#/clients?status=NEEDS_FOLLOW_UP", "CircleAlert", "coral")}
          ${metric(openGoals.length, "Open goals", "#/clients?goals=open", "Target", "gold")}
          ${metric(enrollments, "Program enrollments", "#/programs", "Shapes", "green")}
        </section>
        <section class="panel span-two"><div class="section-heading"><div><span class="eyebrow">Relationships</span><h2>Follow-up queue</h2></div><a class="text-link" href="#/clients">View all youth ${icon("ArrowRight", 16)}</a></div><div class="record-list">${follow.map((item) => `<a class="person-row" href="#/clients/${item.id}"><div class="avatar">${initials(item.name)}</div><div class="person-main"><strong>${esc(item.name)}</strong><span class="follow-up-action">${esc(item.nextAction)}</span><small>${esc(item.staff)}</small></div><div class="person-meta">${status(item.status)}<span class="date-label">${icon("CalendarClock", 14)} ${esc(item.nextFollowUp)}</span></div></a>`).join("")}</div></section>
        <section class="panel"><div class="section-heading"><div><span class="eyebrow">Participation</span><h2>Programs in reach</h2></div><a class="text-link" href="#/programs">Programs ${icon("ArrowRight", 16)}</a></div><div class="program-reach">${programReach.map((item) => `<div class="program-reach-row"><span class="program-swatch" style="background:${esc(item.color)}"></span><span>${esc(item.name)}</span><strong>${item.count}</strong></div>`).join("")}</div></section>
        <section class="panel span-two"><div class="section-heading"><div><span class="eyebrow">Youth voice</span><h2>Recent notes</h2></div></div><div class="note-list">${recentNotes.map((note) => `<a class="note-row" href="#/clients/${note.client.id}"><div class="note-icon">${icon("CheckCircle2", 17)}</div><div><strong>${esc(note.summary)}</strong><p>${esc(note.body)}</p><span>${esc(note.client.name)} · ${esc(note.author)} · ${esc(note.date)}</span></div></a>`).join("") || `<div class="empty-state">No recent notes.</div>`}</div></section>
        <section class="panel"><div class="section-heading"><div><span class="eyebrow">Next actions</span><h2>Overdue</h2></div></div><div class="task-list">${overdue.map((action) => `<a href="#/clients/${action.client.id}"><span class="task-dot"></span><span><strong>${esc(action.title)}</strong><small>${esc(action.client.name)} · due ${esc(action.dueDate)}</small></span></a>`).join("") || `<div class="empty-state">No overdue actions.</div>`}</div></section>
      </div>
    </div>`;
  }
  function metric(value, text, href, iconName, tone) { return `<a class="metric metric-link" href="${href}"><div class="metric-icon ${tone}">${icon(iconName, 19)}</div><div><strong>${value}</strong><span>${text}</span></div>${icon("ArrowUpRight", 17, "metric-arrow")}</a>`; }

  function renderClients() {
    const params = new URLSearchParams((location.hash.split("?")[1] || ""));
    if (!ui.clientStatus && params.get("status")) ui.clientStatus = params.get("status");
    let clients = data.clients.filter((item) => !ui.clientSearch || `${item.name} ${item.identifier}`.toLowerCase().includes(ui.clientSearch.toLowerCase()));
    if (ui.clientStatus) clients = clients.filter((item) => item.status === ui.clientStatus);
    if (ui.clientProgram) clients = clients.filter((item) => item.programs.some((entry) => entry.programId === ui.clientProgram));
    if (params.get("goals") === "open") clients = clients.filter((item) => item.goals.some((goal) => goal.status !== "COMPLETED"));
    return `<div class="workspace-stack">
      <section class="page-heading"><div><span class="eyebrow">Relationship-centered support</span><h1>Youth</h1><p>Keep participant context, program connections, goals, and follow-ups together.</p></div><button class="primary" data-action="start-add-client">${icon("Plus", 18)} Add youth</button></section>
      ${ui.showAddClient ? renderAddClient() : ""}
      <section class="panel directory-panel">
        <div class="directory-toolbar"><div class="search-field">${icon("Search", 17)}<input aria-label="Search youth" data-filter="client-search" value="${esc(ui.clientSearch)}" placeholder="Search by name or participant ID" /></div><div class="filter-group">${icon("SlidersHorizontal", 17)}<select aria-label="Filter by status" data-filter="client-status"><option value="">All statuses</option>${["ACTIVE","NEEDS_FOLLOW_UP","PAUSED","ALUMNI"].map((item) => `<option value="${item}" ${ui.clientStatus === item ? "selected" : ""}>${esc(label(item))}</option>`).join("")}</select><select aria-label="Filter by program" data-filter="client-program"><option value="">All programs</option>${data.programs.map((item) => `<option value="${item.id}" ${ui.clientProgram === item.id ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></div></div>
        <div class="table-wrap"><table class="directory-table"><thead><tr><th>Youth</th><th>Programs</th><th>Lead staff</th><th>Next follow-up</th><th>Status</th><th>Actions</th></tr></thead><tbody>${clients.map(renderClientRow).join("") || `<tr><td colspan="6"><div class="empty-state">No youth match these filters.</div></td></tr>`}</tbody></table></div>
      </section>
    </div>`;
  }
  function renderAddClient() {
    const editing = ui.editingClientId ? client(ui.editingClientId) : null;
    const value = (field, fallback = "") => esc(editing?.[field] ?? fallback);
    const statuses = ["ACTIVE", "NEEDS_FOLLOW_UP", "PAUSED", "ALUMNI", "INACTIVE"];
    return `<section class="panel form-panel" id="youth-form"><div class="section-heading"><div><span class="eyebrow">Youth record</span><h2>${editing ? `Edit ${esc(editing.name)}` : "Add a young person"}</h2></div><button class="icon-button" data-action="close-client-form" title="Close form" aria-label="Close form">${icon("X", 18)}</button></div><form class="form-layout" data-form="add-client" ${editing ? `data-client="${editing.id}"` : ""}><div class="form-section"><h3>Identity and connection</h3><div class="grid four"><label>Participant ID<input name="identifier" value="${value("identifier", `NZ-${Math.floor(2500 + Math.random() * 400)}`)}" required /></label><label>Preferred name<input name="name" value="${value("name")}" required /></label><label>Legal name<input name="legalName" value="${value("legalName")}" required /></label><label>Pronouns<input name="pronouns" value="${value("pronouns")}" /></label></div><div class="grid two"><label>Status<select name="status">${statuses.map((item) => `<option value="${item}" ${(editing?.status || "ACTIVE") === item ? "selected" : ""}>${esc(label(item))}</option>`).join("")}</select></label><label>Lead staff<select name="staff">${data.team.filter((item) => item.active && item.role.includes("Youth support")).map((item) => `<option ${editing?.staff === item.name ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></label></div></div><div class="form-section"><h3>Pathway and follow-up</h3><div class="grid four"><label>School or pathway<input name="school" value="${value("school")}" /></label><label>Graduation year<input type="number" name="graduationYear" min="2020" max="2040" value="${value("graduationYear")}" /></label><label>Preferred contact<input name="preferredContact" value="${value("preferredContact")}" /></label><label>Next follow-up<input name="nextFollowUp" type="date" value="${value("nextFollowUp")}" /></label></div><label>Next action<input name="nextAction" value="${value("nextAction")}" placeholder="Specific person, action, and intended outcome" /></label><div class="grid two"><label>Interests<input name="tags" value="${esc(editing?.tags?.join(", ") || "")}" placeholder="music, leadership, technology" /></label><label>Strengths<input name="strengths" value="${value("strengths")}" /></label></div></div><div class="form-actions"><button class="primary">${editing ? "Save changes" : "Create youth record"}</button><button type="button" data-action="close-client-form">Cancel</button></div></form></section>`;
  }
  function renderClientRow(item) {
    const active = item.programs.filter((entry) => entry.status === "ACTIVE").slice(0, 2);
    return `<tr><td><a class="person-cell" href="#/clients/${item.id}"><div class="avatar">${initials(item.name)}</div><span><strong>${esc(item.name)}</strong><small>${esc(item.pronouns)} · ${esc(item.identifier)} · ${item.goals.filter((goal) => goal.status !== "COMPLETED").length} open goals</small></span></a></td><td><div class="chip-list">${active.map((entry) => { const p = program(entry.programId); return `<span class="program-chip"><i style="background:${esc(p.color)}"></i>${esc(p.name)}</span>`; }).join("") || `<span class="muted">No active program</span>`}</div></td><td>${esc(item.staff)}</td><td><div class="follow-up-cell"><span>${esc(item.nextFollowUp || "Not scheduled")}</span><small>${esc(item.nextAction)}</small></div></td><td>${status(item.status)}</td><td><div class="row-actions"><button class="icon-button" data-action="edit-client" data-client="${item.id}" title="Edit youth" aria-label="Edit ${esc(item.name)}">${icon("Pencil", 16)}</button><a class="button icon-button" href="#/clients/${item.id}" aria-label="Open ${esc(item.name)}">${icon("ChevronRight", 17)}</a></div></td></tr>`;
  }

  function renderClientProfile(clientId) {
    const item = client(clientId);
    if (!item) return `<div class="notice">Youth record not found. <a href="#/clients">Return to directory</a></div>`;
    const activePrograms = item.programs.filter((entry) => entry.status === "ACTIVE");
    const tabIcons = { summary: "UserRound", programs: "Shapes", goals: "ClipboardList", notes: "MessageSquareText" };
    return `<div class="profile-workspace">
      <a class="back-link" href="#/clients">${icon("ArrowLeft", 16)} Back to youth</a>
      <section class="profile-heading"><div class="profile-identity"><div class="avatar profile-avatar">${initials(item.name)}</div><div><div class="row"><h1>${esc(item.name)}</h1><span class="pronouns">${esc(item.pronouns)}</span></div><p>${esc(item.identifier)} · ${esc(item.school)}</p></div></div><div class="profile-status">${status(item.status)}<span>${esc(item.staff)}</span></div></section>
      <div class="profile-program-strip"><span>Connected programs</span><div class="chip-list">${activePrograms.map((entry) => { const p = program(entry.programId); return `<span class="program-chip"><i style="background:${esc(p.color)}"></i>${esc(p.name)}</span>`; }).join("") || `<span class="muted">No active program enrollment</span>`}</div></div>
      <nav class="tabs" aria-label="Youth profile sections">${["summary","programs","goals","notes"].map((tab) => `<button data-action="profile-tab" data-tab="${tab}" class="${ui.profileTab === tab ? "active" : ""}">${icon(tabIcons[tab], 17)}${tab[0].toUpperCase() + tab.slice(1)}</button>`).join("")}</nav>
      ${renderProfileTab(item)}
    </div>`;
  }
  function renderProfileTab(item) {
    if (ui.profileTab === "programs") return renderClientPrograms(item);
    if (ui.profileTab === "goals") return renderGoals(item);
    if (ui.profileTab === "notes") return renderNotes(item);
    return `<div class="profile-grid"><section class="panel span-two"><div class="section-heading"><div><span class="eyebrow">Youth-defined assets</span><h2>Strengths and interests</h2></div></div><p class="strengths-copy">${esc(item.strengths || "Strengths have not been added yet.")}</p><div class="chip-list">${item.tags.map((tag) => `<span class="interest-chip">${esc(tag)}</span>`).join("")}</div></section><section class="panel follow-up-panel"><span class="eyebrow">Next connection</span><strong>${esc(item.nextFollowUp || "Not scheduled")}</strong><p>${esc(item.nextAction || "No next action has been assigned.")}</p><span>Preferred contact: ${esc(item.preferredContact)}</span></section><section class="panel"><div class="section-heading"><div><span class="eyebrow">Participant details</span><h2>About</h2></div></div><dl class="detail-list"><dt>Legal name</dt><dd>${esc(item.legalName)}</dd><dt>Date of birth</dt><dd>On file</dd><dt>Registration</dt><dd>2026-06-06</dd><dt>Graduation year</dt><dd>${esc(item.graduationYear)}</dd></dl></section><section class="panel"><div class="section-heading"><div><span class="eyebrow">Trusted contacts</span><h2>Contact</h2></div></div><dl class="detail-list"><dt>Parent / trusted adult</dt><dd>Contact on file</dd><dt>Phone</dt><dd>555-0142</dd><dt>Emergency contact</dt><dd>On file</dd></dl></section><section class="panel"><div class="section-heading"><div><span class="eyebrow">Shared staff context</span><h2>General context</h2></div></div><p>Fictional participant record for product demonstration.</p></section></div>`;
  }
  function renderClientPrograms(item) {
    return `<section class="panel"><div class="section-heading"><div><span class="eyebrow">Participation</span><h2>Program connections</h2></div></div><div class="enrollment-list">${item.programs.map((entry) => { const p = program(entry.programId); return `<a class="enrollment-row" href="#/programs/${p.id}"><span class="program-swatch large" style="background:${esc(p.color)}"></span><div><strong>${esc(p.name)}</strong><span>${esc(p.schedule)} · joined ${esc(entry.joinedAt)}</span></div>${status(entry.status)}</a>`; }).join("") || `<div class="empty-state">No program connections.</div>`}</div></section>`;
  }

  function renderGoals(item) {
    return `<div class="goals-layout"><section class="panel"><div class="section-heading"><div><span class="eyebrow">Youth-defined direction</span><h2>Add goal</h2></div></div><form class="grid" data-form="add-goal" data-client="${item.id}"><label>Goal title<input name="title" required placeholder="What does the young person want to work toward?" /></label><div class="grid two"><label>Category<select name="category"><option>Creative Practice</option><option>Education</option><option>Employment</option><option>Leadership</option><option>Life Skills</option><option>Community Impact</option></select></label><label>Target date<input name="targetDate" type="date" /></label></div><label>Why it matters<textarea name="description"></textarea></label><button class="primary">${icon("Plus", 17)} Add goal</button></form></section><div class="goal-list">${item.goals.map((goal) => renderGoal(item, goal)).join("") || `<div class="panel empty-state">No goals yet.</div>`}</div></div>`;
  }
  function renderGoal(item, goal) {
    return `<article class="record-card goal-card"><div class="section-heading"><div><span class="eyebrow">${esc(goal.category)}</span><h3>${esc(goal.title)}</h3></div>${status(goal.status)}</div><p>${esc(goal.description)}</p><div class="progress-track"><span style="width:${Number(goal.progress)}%"></span></div><div class="goal-meta"><span>${Number(goal.progress)}% progress</span><span>Target ${esc(goal.targetDate || "not set")}</span></div><div class="action-list">${goal.actions.map((action) => `<div class="action-row"><span class="check-dot ${action.completed ? "done" : ""}"></span><span><strong>${esc(action.title)}</strong><small>${esc(action.dueDate || "No due date")}</small></span><button class="icon-button ${action.completed ? "undo-button" : ""}" data-action="toggle-action" data-client="${item.id}" data-goal="${goal.id}" data-id="${action.id}" aria-label="${action.completed ? "Undo" : "Complete"} ${esc(action.title)}">${icon(action.completed ? "Undo2" : "Check", 16)}</button></div>`).join("")}</div><form class="inline-form" data-form="add-action" data-client="${item.id}" data-goal="${goal.id}"><input name="title" required placeholder="Add a next action" /><input name="dueDate" type="date" /><button>${icon("Plus", 16)} Add</button></form><div class="form-actions" style="margin-top:12px">${goal.status === "COMPLETED" ? `<button class="undo-button" data-action="reopen-goal" data-client="${item.id}" data-goal="${goal.id}">${icon("Undo2", 16)} Reopen goal</button>` : `<button data-action="progress-goal" data-client="${item.id}" data-goal="${goal.id}" ${goal.status === "IN_PROGRESS" ? "disabled" : ""}>${goal.status === "IN_PROGRESS" ? "In progress" : "Mark in progress"}</button><button data-action="complete-goal" data-client="${item.id}" data-goal="${goal.id}">${icon("Check", 16)} Complete goal</button>`}</div></article>`;
  }

  function renderNotes(item) {
    return `<div class="notes-layout"><section class="panel"><div class="section-heading"><div><span class="eyebrow">Capture the relationship</span><h2>Add note</h2></div></div><form class="grid" data-form="add-note" data-client="${item.id}"><div class="grid two"><label>Note type<select name="type"><option>Youth check-in</option><option>Goal progress</option><option>Program participation</option><option>Education / pathway</option></select></label><label>Date<input name="date" type="date" value="2026-07-12" /></label></div><label>Headline<input name="summary" required /></label><label>Note<textarea name="body" required></textarea></label><button class="primary">${icon("Plus", 17)} Add note</button></form></section><section class="timeline-panel"><div class="section-heading"><div><span class="eyebrow">Relationship history</span><h2>Notes</h2></div></div><div class="timeline">${item.notes.map((note) => `<article class="timeline-item"><div class="timeline-marker"></div><div class="timeline-content"><div class="row between"><div><strong>${esc(note.summary)}</strong><span>${esc(note.type)}</span></div><time>${esc(note.date)}</time></div><p>${esc(note.body)}</p><small>${esc(note.author)} · all staff</small></div></article>`).join("") || `<div class="panel empty-state">No notes yet.</div>`}</div></section></div>`;
  }

  function renderPrograms() {
    const categories = [...new Set(data.programs.map((item) => item.category))];
    return `<div class="workspace-stack"><section class="page-heading"><div><span class="eyebrow">Belonging through shared purpose</span><h1>Programs</h1><p>Connect youth interests, strengths, and goals to Neutral Zone's creative, leadership, and career programs.</p></div></section><div class="program-groups">${categories.map((category) => { const items = data.programs.filter((item) => item.category === category); return `<section><div class="category-heading"><h2>${esc(category)}</h2><span>${items.length} ${items.length === 1 ? "program" : "programs"}</span></div><div class="program-grid">${items.map(renderProgramCard).join("")}</div></section>`; }).join("")}</div></div>`;
  }
  function renderProgramCard(item) {
    const enrollments = programEnrollments(item.id);
    const active = enrollments.filter((entry) => entry.enrollment.status === "ACTIVE").length;
    const interested = enrollments.filter((entry) => entry.enrollment.status === "INTERESTED").length;
    return `<article class="program-card"><div class="program-color" style="background:${esc(item.color)}"></div><div class="program-card-body"><h3>${esc(item.name)}</h3><p>${esc(item.description)}</p><div class="program-meta"><span>${icon("Clock3", 15)} ${esc(item.schedule)}</span><span>${icon("UsersRound", 15)} ${active} active${interested ? ` · ${interested} interested` : ""}</span></div><a class="text-link" href="#/programs/${item.id}">Open program ${icon("ArrowRight", 15)}</a></div></article>`;
  }
  function programEnrollments(programId) {
    return data.clients.flatMap((item) => item.programs.filter((entry) => entry.programId === programId).map((entry) => ({ client: item, enrollment: entry })));
  }
  function renderProgram(programId) {
    const item = program(programId);
    if (!item) return `<div class="notice">Program not found. <a href="#/programs">Return to programs</a></div>`;
    const entries = programEnrollments(item.id);
    const active = entries.filter((entry) => entry.enrollment.status === "ACTIVE").length;
    const interested = entries.filter((entry) => entry.enrollment.status === "INTERESTED").length;
    return `<div class="program-detail-workspace"><a class="back-link" href="#/programs">${icon("ArrowLeft", 16)} Back to programs</a><section class="program-detail-heading"><div class="program-detail-title"><span class="program-swatch large" style="background:${esc(item.color)}"></span><div><span class="eyebrow">${esc(item.category)}</span><h1>${esc(item.name)}</h1><p>${esc(item.description)}</p></div></div></section><div class="program-summary-strip" aria-label="Program summary"><div>${icon("CalendarDays", 18)}<span><small>Schedule</small><strong>${esc(item.schedule)}</strong></span></div><div>${icon("UsersRound", 18)}<span><small>Active youth</small><strong>${active}</strong></span></div><div>${icon("UsersRound", 18)}<span><small>Interested youth</small><strong>${interested}</strong></span></div></div>${item.id === "p6" ? renderFuturePlanner() : ""}${renderProgramRoster(item, entries)}</div>`;
  }

  function renderProgramRoster(item, entries) {
    const enrolledIds = new Set(entries.map((entry) => entry.client.id));
    const available = data.clients.filter((clientItem) => !enrolledIds.has(clientItem.id));
    return `<section class="panel program-roster-panel" id="program-roster"><div class="section-heading"><div><span class="eyebrow">Program relationships</span><h2>Youth in ${esc(item.name)}</h2></div><div class="program-roster-actions"><span class="roster-count">${entries.length} ${entries.length === 1 ? "person" : "people"}</span><button class="primary" data-action="toggle-add-enrollment">${icon(ui.showAddEnrollment ? "X" : "Plus", 17)} ${ui.showAddEnrollment ? "Close" : "Add youth"}</button></div></div>${ui.showAddEnrollment ? `<form class="program-enrollment-form" data-form="add-enrollment" data-program="${item.id}"><label>Youth<select name="clientId" required><option value="">Choose a young person</option>${available.map((clientItem) => `<option value="${clientItem.id}">${esc(clientItem.name)} · ${esc(clientItem.identifier)}</option>`).join("")}</select></label><label>Participation<select name="status"><option value="ACTIVE">Active</option><option value="INTERESTED">Interested</option></select></label><label>Joined<input name="joinedAt" type="date" value="2026-07-12" /></label><label class="program-enrollment-notes">Notes<input name="notes" placeholder="Optional program context" /></label><div class="form-actions"><button class="primary">${icon("Plus", 17)} Add youth</button><button type="button" data-action="toggle-add-enrollment">Cancel</button></div></form>` : ""}<div class="table-wrap"><table class="program-roster-table"><thead><tr><th>Youth</th><th>Participation</th><th>School / pathway</th><th>Lead staff</th><th>Next follow-up</th><th>Actions</th></tr></thead><tbody>${entries.map((entry) => renderEnrollmentRow(item, entry)).join("") || `<tr><td colspan="6"><div class="empty-state">No youth connected yet.</div></td></tr>`}</tbody></table></div></section>`;
  }
  function renderEnrollmentRow(item, entry) {
    const pending = ui.pendingRemoval === `${item.id}:${entry.client.id}`;
    return `<tr><td><a class="person-cell" href="#/clients/${entry.client.id}"><div class="avatar">${initials(entry.client.name)}</div><span><strong>${esc(entry.client.name)}</strong><small>${esc(entry.client.pronouns)} · ${esc(entry.client.identifier)}</small></span></a></td><td>${status(entry.enrollment.status)}<small class="joined-date">Since ${esc(entry.enrollment.joinedAt)}</small></td><td>${esc(entry.client.school)}<small class="joined-date">Class of ${esc(entry.client.graduationYear)}</small></td><td>${esc(entry.client.staff)}</td><td><div class="follow-up-cell"><span>${esc(entry.client.nextFollowUp || "Not scheduled")}</span><small>${esc(entry.client.nextAction)}</small></div></td><td><div class="row-actions">${pending ? `<button class="confirm-remove-button" data-action="confirm-remove-enrollment" data-program="${item.id}" data-client="${entry.client.id}">${icon("Trash2", 15)} Remove</button><button class="icon-button" data-action="cancel-remove" aria-label="Cancel removal">${icon("X", 16)}</button>` : `<button class="icon-button danger" data-action="request-remove-enrollment" data-program="${item.id}" data-client="${entry.client.id}" aria-label="Remove ${esc(entry.client.name)} from ${esc(item.name)}">${icon("Trash2", 16)}</button>`}<a class="button icon-button" href="#/clients/${entry.client.id}" aria-label="Open ${esc(entry.client.name)}">${icon("ChevronRight", 17)}</a></div></td></tr>`;
  }

  function aggregateIntakes(field) {
    const map = new Map();
    data.futureCorpsIntakes.forEach((intake) => intake[field].forEach((selection) => { const value = map.get(selection) || { label: selection, count: 0, people: [] }; value.count += 1; value.people.push(client(intake.clientId)); map.set(selection, value); }));
    return [...map.values()].sort((a,b) => b.count - a.count || a.label.localeCompare(b.label));
  }
  function renderFuturePlanner() {
    const intakes = data.futureCorpsIntakes;
    const events = aggregateIntakes("events");
    const topics = aggregateIntakes("topics");
    const strongest = events[0];
    const support = intakes.filter((item) => item.supportPlan !== "No" || item.englishLearner === "Yes");
    const employed = intakes.filter((item) => !item.employment.toLowerCase().startsWith("not currently"));
    let filtered = intakes;
    let filterLabel = "All saved responses";
    if (ui.plannerFilter === "workshop") { filtered = intakes.filter((item) => item.events.includes(strongest.label)); filterLabel = strongest.label; }
    if (ui.plannerFilter === "support") { filtered = support; filterLabel = "Support considerations"; }
    if (ui.plannerFilter === "employed") { filtered = employed; filterLabel = "Currently employed"; }
    return `<section class="future-planner"><div class="planner-heading"><div><span class="eyebrow">Connected intake responses</span><h2>Cohort planner</h2><p>Fictional responses modeled after the High School Future Corps sign-up form, grouped for outreach and workshop planning.</p></div><a class="button" href="#program-roster">View enrolled youth ${icon("ArrowRight", 16)}</a></div><div class="planner-metrics">${plannerMetric("all", intakes.length, "Saved responses", "UsersRound")}${plannerMetric("workshop", strongest.count, "Top workshop interest", "CalendarDays")}${plannerMetric("support", support.length, "Support considerations", "GraduationCap")}${plannerMetric("employed", employed.length, "Currently employed", "BriefcaseBusiness")}</div><div class="planner-grid"><section class="panel demand-panel"><div class="section-heading"><div><span class="eyebrow">Schedule together</span><h3>Workshop demand</h3></div></div>${renderDemand(events, intakes.length)}</section><section class="panel demand-panel"><div class="section-heading"><div><span class="eyebrow">Shape the content</span><h3>Topic demand</h3></div></div>${renderDemand(topics, intakes.length)}</section></div><section class="panel intake-roster-panel" id="future-roster"><div class="section-heading"><div><span class="eyebrow">One connected roster</span><h3>Future Corps interest list</h3></div><div class="roster-filter-meta"><span>${esc(filterLabel)} · ${filtered.length} youth</span></div></div><div class="table-wrap"><table class="intake-table"><thead><tr><th>Youth</th><th>School / year</th><th>Employment</th><th>Support</th><th>Workshops</th><th>Contact</th></tr></thead><tbody>${filtered.map((intake) => { const youth = client(intake.clientId); const needsSupport = intake.supportPlan !== "No" || intake.englishLearner === "Yes"; return `<tr><td><a href="#/clients/${youth.id}"><strong>${esc(youth.name)}</strong></a><small>${esc(youth.pronouns)}</small></td><td>${esc(youth.school)}<small>Class of ${esc(youth.graduationYear)}</small></td><td>${esc(intake.employment)}</td><td><span class="${needsSupport ? "support-flag" : "muted"}">IEP / 504: ${esc(intake.supportPlan)} · EL: ${esc(intake.englishLearner)}</span></td><td><div class="chip-list">${intake.events.map((event) => `<span class="program-chip">${esc(event.replace(/^\w+ \d+ · /, ""))}</span>`).join("")}</div></td><td><a href="mailto:${esc(intake.email)}">${esc(intake.email)}</a><small>${esc(intake.phone)}</small></td></tr>`; }).join("")}</tbody></table></div></section></section>`;
  }
  function plannerMetric(filter, value, text, iconName) { return `<button class="planner-metric ${ui.plannerFilter === filter ? "active" : ""}" data-action="planner-filter" data-filter-value="${filter}" aria-pressed="${ui.plannerFilter === filter}">${icon(iconName, 18)}<div><strong>${value}</strong><span>${text}</span></div>${icon("ArrowRight", 16, "planner-metric-arrow")}</button>`; }
  function renderDemand(items, total) { return `<div class="demand-list">${items.map((item) => `<div class="demand-row"><div class="row between"><strong>${esc(item.label)}</strong><span>${item.count} youth</span></div><div class="demand-track"><span style="width:${Math.round(item.count / total * 100)}%"></span></div><div class="chip-list">${item.people.map((person) => `<a class="interest-chip" href="#/clients/${person.id}">${esc(person.name)}</a>`).join("")}</div></div>`).join("")}</div>`; }

  function renderTeam() {
    const editing = ui.editingTeamId ? data.team.find((item) => item.id === ui.editingTeamId) : null;
    const roles = ["ADMIN", "CASE_MANAGER", "THERAPIST", "SUPERVISOR"];
    return `<div class="workspace-stack"><section class="page-heading"><div><span class="eyebrow">Youth-adult partnership</span><h1>Team</h1><p>Manage staff access and the roles used to coordinate youth support.</p></div></section><section class="panel"><div class="section-heading"><div><span class="eyebrow">Staff access</span><h2>${editing ? `Edit ${esc(editing.name)}` : "Add team member"}</h2></div></div><form class="grid" data-form="team-member" ${editing ? `data-user="${editing.id}"` : ""}><div class="grid four"><input aria-label="Name" name="name" placeholder="Name" value="${esc(editing?.name || "")}" required /><input aria-label="Email" name="email" type="email" placeholder="Email" value="${esc(editing?.email || "")}" required /><select aria-label="Role" name="roleCode">${roles.map((role) => `<option value="${role}" ${(editing?.roleCode || "CASE_MANAGER") === role ? "selected" : ""}>${esc(roleLabel(role))}</option>`).join("")}</select><input aria-label="Password" name="password" type="password" placeholder="${editing ? "New password optional" : "Password"}" ${editing ? "" : "required"} /></div><label><span class="row"><input type="checkbox" name="active" ${editing?.active === false ? "" : "checked"} style="width:auto" /> Active</span></label><div class="row"><button class="primary">${icon("UserPlus", 17)} ${editing ? "Save team member" : "Create team member"}</button>${editing ? `<button type="button" data-action="cancel-team-edit">Cancel</button>` : ""}</div></form></section><section class="panel"><h2>Team access</h2><div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>${data.team.map((item) => `<tr><td>${esc(item.name)}</td><td>${esc(item.email)}</td><td>${esc(roleLabel(item.roleCode))}</td><td>${item.active ? "Active" : "Inactive"}</td><td><div class="row"><button data-action="edit-team" data-user="${item.id}">${icon("Pencil", 16)} Edit</button><button class="${item.active ? "danger" : ""}" data-action="toggle-team-active" data-user="${item.id}">${icon(item.active ? "UserX" : "UserPlus", 16)} ${item.active ? "Deactivate" : "Reactivate"}</button></div></td></tr>`).join("")}</tbody></table></div></section><section class="panel"><div class="row between"><span class="muted">Static demo controls</span><button data-action="reset">Reset demo data</button></div></section></div>`;
  }

  app.addEventListener("submit", (event) => {
    const form = event.target.closest("form[data-form]");
    if (!form) return;
    event.preventDefault();
    const values = formObject(form);
    const type = form.dataset.form;
    if (type === "login") {
      loggedIn = true; sessionStorage.setItem(LOGIN_KEY, "true"); go("dashboard"); render(); return;
    }
    if (type === "add-client") {
      const fields = { identifier: values.identifier, name: values.name, legalName: values.legalName, pronouns: values.pronouns, school: values.school, graduationYear: Number(values.graduationYear) || "Not set", status: values.status, staff: values.staff, nextFollowUp: values.nextFollowUp, nextAction: values.nextAction, preferredContact: values.preferredContact, strengths: values.strengths, tags: String(values.tags || "").split(",").map((tag) => tag.trim()).filter(Boolean) };
      const existing = form.dataset.client ? client(form.dataset.client) : null;
      if (existing) Object.assign(existing, fields);
      else data.clients.unshift({ id: id("c"), ...fields, programs: [], goals: [], notes: [] });
      ui.showAddClient = false; ui.editingClientId = null; save(existing ? `${values.name} was updated.` : `${values.name} was added.`); render(); return;
    }
    if (type === "add-goal") {
      const youth = client(form.dataset.client);
      youth.goals.unshift({ id: id("g"), title: values.title, category: values.category, description: values.description, targetDate: values.targetDate, status: "NOT_STARTED", progress: 0, previousStatus: null, previousProgress: null, actions: [] });
      save("Goal added."); render(); return;
    }
    if (type === "add-action") {
      const youth = client(form.dataset.client); const goal = youth.goals.find((item) => item.id === form.dataset.goal);
      goal.actions.push({ id: id("a"), title: values.title, dueDate: values.dueDate, completed: false }); save("Next action added."); render(); return;
    }
    if (type === "add-note") {
      const youth = client(form.dataset.client); youth.notes.unshift({ id: id("n"), date: values.date, type: values.type, summary: values.summary, body: values.body, author: data.currentUser.name }); save("Note added."); render(); return;
    }
    if (type === "team-member") {
      const fields = { name: values.name, email: values.email, roleCode: values.roleCode, role: roleLabel(values.roleCode), active: values.active === "on" };
      const existing = form.dataset.user ? data.team.find((item) => item.id === form.dataset.user) : null;
      if (existing) Object.assign(existing, fields);
      else data.team.push({ id: id("u"), ...fields });
      ui.editingTeamId = null; save(existing ? `${values.name} was updated.` : `${values.name} was added.`); render(); return;
    }
    if (type === "add-enrollment") {
      const youth = client(values.clientId); const p = program(form.dataset.program);
      if (youth && !enrollment(youth, p.id)) youth.programs.unshift({ programId: p.id, status: values.status, joinedAt: values.joinedAt, notes: values.notes });
      ui.showAddEnrollment = false; save(`${youth.name} was added to ${p.name}.`); render();
    }
  });

  app.addEventListener("change", (event) => {
    const filter = event.target.dataset.filter;
    if (filter === "client-status") ui.clientStatus = event.target.value;
    if (filter === "client-program") ui.clientProgram = event.target.value;
    if (filter) render();
  });
  app.addEventListener("input", (event) => {
    if (event.target.dataset.filter === "client-search") { ui.clientSearch = event.target.value; render(); const input = document.querySelector('[data-filter="client-search"]'); input?.focus(); input?.setSelectionRange(ui.clientSearch.length, ui.clientSearch.length); }
  });

  app.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "logout") { loggedIn = false; sessionStorage.removeItem(LOGIN_KEY); render(); }
    if (action === "reset") { data = clone(window.NZ_SEED_DATA); sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data)); ui = { clientSearch: "", clientStatus: "", clientProgram: "", profileTab: "summary", showAddClient: false, editingClientId: null, editingTeamId: null, showAddEnrollment: false, pendingRemoval: null, plannerFilter: "all", toast: "Demo data reset." }; go("dashboard"); render(); }
    if (action === "start-add-client") { ui.editingClientId = null; ui.showAddClient = true; render(); document.getElementById("youth-form")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    if (action === "edit-client") { ui.editingClientId = button.dataset.client; ui.showAddClient = true; render(); document.getElementById("youth-form")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    if (action === "close-client-form") { ui.editingClientId = null; ui.showAddClient = false; render(); }
    if (action === "edit-team") { ui.editingTeamId = button.dataset.user; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    if (action === "cancel-team-edit") { ui.editingTeamId = null; render(); }
    if (action === "toggle-team-active") { const member = data.team.find((item) => item.id === button.dataset.user); member.active = !member.active; save(`${member.name} is now ${member.active ? "active" : "inactive"}.`); render(); }
    if (action === "profile-tab") { ui.profileTab = button.dataset.tab; render(); }
    if (action === "toggle-add-enrollment") { ui.showAddEnrollment = !ui.showAddEnrollment; render(); }
    if (action === "request-remove-enrollment") { ui.pendingRemoval = `${button.dataset.program}:${button.dataset.client}`; render(); }
    if (action === "cancel-remove") { ui.pendingRemoval = null; render(); }
    if (action === "confirm-remove-enrollment") {
      const youth = client(button.dataset.client); const p = program(button.dataset.program); youth.programs = youth.programs.filter((item) => item.programId !== p.id); ui.pendingRemoval = null; save(`${youth.name} was removed from ${p.name}.`); render();
    }
    if (action === "planner-filter") { ui.plannerFilter = button.dataset.filterValue; render(); document.getElementById("future-roster")?.scrollIntoView({ block: "start" }); }
    if (["complete-goal","reopen-goal","progress-goal"].includes(action)) {
      const youth = client(button.dataset.client); const goal = youth.goals.find((item) => item.id === button.dataset.goal);
      if (action === "complete-goal") { goal.previousStatus = goal.status; goal.previousProgress = goal.progress; goal.status = "COMPLETED"; goal.progress = 100; }
      if (action === "reopen-goal") { goal.status = goal.previousStatus || "IN_PROGRESS"; goal.progress = goal.previousProgress ?? 0; goal.previousStatus = null; goal.previousProgress = null; }
      if (action === "progress-goal") goal.status = "IN_PROGRESS";
      save(action === "reopen-goal" ? "Goal reopened." : "Goal updated."); render();
    }
    if (action === "toggle-action") {
      const youth = client(button.dataset.client); const goal = youth.goals.find((item) => item.id === button.dataset.goal); const item = goal.actions.find((entry) => entry.id === button.dataset.id); item.completed = !item.completed; save(item.completed ? "Action completed." : "Action reopened."); render();
    }
  });

  window.addEventListener("hashchange", () => {
    ui.profileTab = "summary"; ui.showAddClient = false; ui.editingClientId = null; ui.editingTeamId = null; ui.showAddEnrollment = false; ui.pendingRemoval = null; ui.plannerFilter = "all"; render();
  });
  render();
})();

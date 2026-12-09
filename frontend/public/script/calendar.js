const checkinTab = document.getElementById("checkinTab");
const checkoutTab = document.getElementById("checkoutTab");
const calendarPanel = document.getElementById("calendarPanel");

const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const calHint = document.getElementById("calHint");
const monthsContainer = document.getElementById("months");
const calSummary = document.getElementById("calSummary");
const clearDatesBtn = document.getElementById("clearDates");

const checkinLabel = document.getElementById("checkinLabel");
const checkoutLabel = document.getElementById("checkoutLabel");
const checkinValueInput = document.getElementById("checkinValue");
const checkoutValueInput = document.getElementById("checkoutValue");

const today = new Date();
today.setHours(0, 0, 0, 0);

let viewYear = today.getFullYear();
let viewMonth = today.getMonth();
let checkinDate = null;
let checkoutDate = null;
let activePickerMode = "checkin"; // "checkin" or "checkout"

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isSameDay(a, b) {
  return (
    a &&
    b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function updateDateLabels() {
  if (checkinValueInput) checkinValueInput.value = checkinDate ? toISODate(checkinDate) : "";
  if (checkoutValueInput) checkoutValueInput.value = checkoutDate ? toISODate(checkoutDate) : "";

  if (checkinLabel) {
    checkinLabel.textContent = checkinDate ? formatDisplayDate(checkinDate) : "Select date";
  }
  if (checkoutLabel) {
    checkoutLabel.textContent = checkoutDate ? formatDisplayDate(checkoutDate) : "Select date";
  }

  if (calHint) {
    if (!checkinDate || activePickerMode === "checkin") {
      calHint.textContent = "Pick your check-in date.";
    } else if (!checkoutDate) {
      calHint.textContent = "Pick your check-out date.";
    } else {
      calHint.textContent = "Dates selected.";
    }
  }

  if (calSummary) {
    if (checkinDate && checkoutDate) {
      const nights = Math.max(1, Math.round((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24)));
      calSummary.textContent = `${formatDisplayDate(checkinDate)} → ${formatDisplayDate(checkoutDate)} (${nights} ${nights === 1 ? "night" : "nights"})`;
    } else if (checkinDate) {
      calSummary.textContent = `Check-in: ${formatDisplayDate(checkinDate)}`;
    } else {
      calSummary.textContent = "";
    }
  }
}

function renderMonth(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startWeekday = firstDay.getDay();
  const totalDays = lastDay.getDate();

  const monthTitle = firstDay.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let html = `<div class="month"><h4 class="month-title">${monthTitle}</h4><div class="weekdays">`;
  weekdays.forEach((day) => {
    html += `<span class="weekday">${day}</span>`;
  });
  html += `</div><div class="days">`;

  for (let i = 0; i < startWeekday; i++) {
    html += `<span class="day empty" aria-hidden="true"></span>`;
  }

  for (let day = 1; day <= totalDays; day++) {
    const current = new Date(year, month, day);
    const iso = toISODate(current);
    const isPast = current < today;
    const isStart = isSameDay(current, checkinDate);
    const isEnd = isSameDay(current, checkoutDate);
    const inRange = checkinDate && checkoutDate && current > checkinDate && current < checkoutDate;

    const classes = ["day"];
    if (isPast) classes.push("disabled");
    if (isStart) classes.push("selected", "checkin");
    if (isEnd) classes.push("selected", "checkout");
    if (inRange) classes.push("in-range");

    html += `<button type="button" class="${classes.join(" ")}" data-date="${iso}" ${isPast ? "disabled" : ""}>${day}</button>`;
  }

  html += `</div></div>`;
  return html;
}

function renderCalendar() {
  if (!monthsContainer) return;
  const nextMonthDate = new Date(viewYear, viewMonth + 1, 1);
  monthsContainer.innerHTML =
    renderMonth(viewYear, viewMonth) +
    renderMonth(nextMonthDate.getFullYear(), nextMonthDate.getMonth());
  updateDateLabels();
}

function openCalendar(mode = "checkin") {
  activePickerMode = mode;
  const guestsPop = document.getElementById("guestsPop");
  if (guestsPop) guestsPop.hidden = true;
  if (calendarPanel) calendarPanel.hidden = false;
  renderCalendar();
}

function closeCalendar() {
  if (calendarPanel) calendarPanel.hidden = true;
}

if (checkinTab) {
  checkinTab.addEventListener("click", (e) => {
    e.stopPropagation();
    if (calendarPanel && !calendarPanel.hidden && activePickerMode === "checkin") {
      closeCalendar();
    } else {
      openCalendar("checkin");
    }
  });
}

if (checkoutTab) {
  checkoutTab.addEventListener("click", (e) => {
    e.stopPropagation();
    if (calendarPanel && !calendarPanel.hidden && activePickerMode === "checkout") {
      closeCalendar();
    } else {
      openCalendar("checkout");
    }
  });
}

if (prevMonthBtn) {
  prevMonthBtn.addEventListener("click", () => {
    const minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const candidate = new Date(viewYear, viewMonth - 1, 1);
    if (candidate >= minMonth) {
      viewYear = candidate.getFullYear();
      viewMonth = candidate.getMonth();
      renderCalendar();
    }
  });
}

if (nextMonthBtn) {
  nextMonthBtn.addEventListener("click", () => {
    const candidate = new Date(viewYear, viewMonth + 1, 1);
    viewYear = candidate.getFullYear();
    viewMonth = candidate.getMonth();
    renderCalendar();
  });
}

if (monthsContainer) {
  monthsContainer.addEventListener("click", (e) => {
    const btn = e.target.closest("button.day[data-date]");
    if (!btn || btn.disabled) return;

    const [y, m, d] = btn.dataset.date.split("-").map(Number);
    const picked = new Date(y, m - 1, d);

    if (activePickerMode === "checkin" || !checkinDate || (checkinDate && checkoutDate)) {
      checkinDate = picked;
      checkoutDate = null;
      activePickerMode = "checkout";
    } else if (picked <= checkinDate) {
      checkinDate = picked;
      checkoutDate = null;
      activePickerMode = "checkout";
    } else {
      checkoutDate = picked;
      activePickerMode = "checkin";
      closeCalendar();
    }

    renderCalendar();
  });
}

if (clearDatesBtn) {
  clearDatesBtn.addEventListener("click", () => {
    checkinDate = null;
    checkoutDate = null;
    activePickerMode = "checkin";
    renderCalendar();
  });
}

document.addEventListener("click", (e) => {
  if (!calendarPanel || calendarPanel.hidden) return;
  const insidePanel = calendarPanel.contains(e.target);
  const onCheckin = checkinTab && checkinTab.contains(e.target);
  const onCheckout = checkoutTab && checkoutTab.contains(e.target);
  if (!insidePanel && !onCheckin && !onCheckout) {
    closeCalendar();
  }
});

renderCalendar();
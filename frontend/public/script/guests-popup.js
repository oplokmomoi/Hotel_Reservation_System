const guestsTab = document.getElementById("guestsTab");
const guestsPop = document.getElementById("guestsPop");
const guestsClose = document.getElementById("guestsClose");
const guestsDone = document.getElementById("guestsDone");

const adultsCountEl = document.getElementById("adultsCount");
const childrenCountEl = document.getElementById("childrenCount");
const adultsValueInput = document.getElementById("adultsValue");
const childrenValueInput = document.getElementById("childrenValue");
const guestsLabel = document.getElementById("guestsLabel");

const MIN_ADULTS = 1;
const MAX_ADULTS = 10;
const MIN_CHILDREN = 0;
const MAX_CHILDREN = 8;

let adults = Math.max(MIN_ADULTS, Number(adultsValueInput?.value || adultsCountEl?.textContent || 1));
let children = Math.max(MIN_CHILDREN, Number(childrenValueInput?.value || childrenCountEl?.textContent || 0));

function renderGuests() {
  if (adultsCountEl) adultsCountEl.textContent = String(adults);
  if (childrenCountEl) childrenCountEl.textContent = String(children);
  if (adultsValueInput) adultsValueInput.value = String(adults);
  if (childrenValueInput) childrenValueInput.value = String(children);

  if (guestsLabel) {
    const adultWord = adults === 1 ? "adult" : "adults";
    const childWord = children === 1 ? "child" : "children";
    guestsLabel.textContent = `${adults} ${adultWord}, ${children} ${childWord}`;
  }
}

function openGuestsPop() {
  const calendarPanel = document.getElementById("calendarPanel");
  if (calendarPanel) calendarPanel.hidden = true;
  if (guestsPop) guestsPop.hidden = false;
  if (guestsTab) guestsTab.setAttribute("aria-expanded", "true");
}

function closeGuestsPop() {
  if (guestsPop) guestsPop.hidden = true;
  if (guestsTab) guestsTab.setAttribute("aria-expanded", "false");
}

function toggleGuestsPop() {
  if (!guestsPop) return;
  if (guestsPop.hidden) {
    openGuestsPop();
  } else {
    closeGuestsPop();
  }
}

if (guestsTab) {
  guestsTab.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleGuestsPop();
  });
}

if (guestsClose) {
  guestsClose.addEventListener("click", closeGuestsPop);
}

if (guestsDone) {
  guestsDone.addEventListener("click", closeGuestsPop);
}

if (guestsPop) {
  guestsPop.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-who][data-delta]");
    if (!btn) return;

    const who = btn.dataset.who;
    const delta = Number(btn.dataset.delta || 0);

    if (who === "adults") {
      adults = Math.min(MAX_ADULTS, Math.max(MIN_ADULTS, adults + delta));
    } else if (who === "children") {
      children = Math.min(MAX_CHILDREN, Math.max(MIN_CHILDREN, children + delta));
    }

    renderGuests();
  });
}

document.addEventListener("click", (e) => {
  if (!guestsPop || guestsPop.hidden) return;
  const clickedInsidePop = guestsPop.contains(e.target);
  const clickedTab = guestsTab && guestsTab.contains(e.target);
  if (!clickedInsidePop && !clickedTab) {
    closeGuestsPop();
  }
});

renderGuests();
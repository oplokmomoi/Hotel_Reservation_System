const guestsTab = document.getElementById("guestsTab");
const guestsPop = document.getElementById("guestsPop");
const guestsClose = document.getElementById("guestsClose");
const guestsDone = document.getElementById("guestsDone");

const adultsCountEl = document.getElementById("adultsCount");
const childrenCountEl = document.getElementById("childrenCount");
const adultsValueInput = document.getElementById("adultsValue");
const childrenValueInput = document.getElementById("childrenValue");
const guestsLabel = document.getElementById("guestsLabel");

const ROOM_LIMITS = {
  standard: { maxAdults: 2, maxChildrenAtOneAdult: 2 },
  deluxe: { maxAdults: 3, maxChildrenAtOneAdult: 4 },
  family: { maxAdults: 6, maxChildrenAtOneAdult: 10 },
  executive: { maxAdults: 8, maxChildrenAtOneAdult: 14 },
};

const DEFAULT_LIMITS = { maxAdults: 8, maxChildrenAtOneAdult: 14 };
const MIN_ADULTS = 1;
const MIN_CHILDREN = 0;

function getRoomLimits(roomType) {
  if (!roomType) return DEFAULT_LIMITS;
  const key = String(roomType).trim().toLowerCase();
  return ROOM_LIMITS[key] || DEFAULT_LIMITS;
}

function getMaxChildrenForAdults(roomType, adultCount) {
  const { maxAdults, maxChildrenAtOneAdult } = getRoomLimits(roomType);
  const clampedAdults = Math.min(maxAdults, Math.max(MIN_ADULTS, Number(adultCount) || MIN_ADULTS));

  if (maxAdults <= MIN_ADULTS) {
    return clampedAdults === MIN_ADULTS ? maxChildrenAtOneAdult : MIN_CHILDREN;
  }

  const ratio = (maxAdults - clampedAdults) / (maxAdults - MIN_ADULTS);
  return Math.max(MIN_CHILDREN, Math.round(maxChildrenAtOneAdult * ratio));
}

function canFitGuestsInRoom(roomType, adultCount, childCount) {
  const { maxAdults } = getRoomLimits(roomType);
  const a = Number(adultCount);
  const c = Number(childCount);
  if (a < MIN_ADULTS || a > maxAdults || c < MIN_CHILDREN) return false;
  return c <= getMaxChildrenForAdults(roomType, a);
}

let activeRoomType =
  guestsPop?.dataset.roomType ||
  guestsTab?.dataset.roomType ||
  "";

let adults = Math.max(MIN_ADULTS, Number(adultsValueInput?.value || adultsCountEl?.textContent || 1));
let children = Math.max(MIN_CHILDREN, Number(childrenValueInput?.value || childrenCountEl?.textContent || 0));

function enforceLimits() {
  const { maxAdults } = getRoomLimits(activeRoomType);
  adults = Math.min(maxAdults, Math.max(MIN_ADULTS, adults));
  const maxChildren = getMaxChildrenForAdults(activeRoomType, adults);
  children = Math.min(maxChildren, Math.max(MIN_CHILDREN, children));
}

function renderGuests() {
  enforceLimits();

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

function setSelectedRoomType(roomType) {
  activeRoomType = roomType || "";
  if (guestsPop) guestsPop.dataset.roomType = activeRoomType;
  renderGuests();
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
    const { maxAdults } = getRoomLimits(activeRoomType);

    if (who === "adults") {
      adults = Math.min(maxAdults, Math.max(MIN_ADULTS, adults + delta));
      const maxChildren = getMaxChildrenForAdults(activeRoomType, adults);
      if (children > maxChildren) {
        children = maxChildren;
      }
    } else if (who === "children") {
      const maxChildren = getMaxChildrenForAdults(activeRoomType, adults);
      children = Math.min(maxChildren, Math.max(MIN_CHILDREN, children + delta));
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

window.HotelRoomCapacity = {
  limitsByType: ROOM_LIMITS,
  getLimits: getRoomLimits,
  getMaxChildren: getMaxChildrenForAdults,
  canFit: canFitGuestsInRoom,
  setRoomType: setSelectedRoomType,
};

renderGuests();
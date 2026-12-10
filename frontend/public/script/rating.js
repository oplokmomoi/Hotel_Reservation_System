const stars = document.querySelectorAll("#star-input .star");
const ratingInput = document.getElementById("rating-value");
const ratingForm = document.getElementById("rating-form");
const roomSelect = document.getElementById("room-select");
const statusText = document.getElementById("rating-status");

function renderStars(selectedValue) {
  stars.forEach((star) => {
    const value = Number(star.dataset.value);
    star.classList.toggle("active", value <= selectedValue);
  });
}

stars.forEach((star) => {
  star.addEventListener("click", () => {
    const value = Number(star.dataset.value);
    ratingInput.value = String(value);
    renderStars(value);
  });
});

ratingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const rating = Number(ratingInput.value);
  const room = roomSelect.value;

  if (!rating) {
    statusText.textContent = "Please select a star rating before submitting.";
    return;
  }

  statusText.textContent = `Thank you! You rated ${room} ${rating} out of 5 stars.`;
});
const bookingData = {
    guest_name: fname + " " + lname,
    room_number: localStorage.getItem('selectedRoom'),
    check_in: localStorage.getItem('checkin'),
    check_out: localStorage.getItem('checkout')
};

fetch('http://127.0.0.1:8000/api/book/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bookingData)
})
.then(res => res.json())
.then(data => {
    if (data.status === 'success') {
        // Show confirmation and display `data.booking`
    }
});
document.getElementById('registrationForm').addEventListener('submit', function(event) {
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const displayName = document.getElementById('displayName').value;
    const websiteUrl = document.getElementById('websiteUrl').value;

    let errors = [];

    // Validare username (doar litere și numere, între 3 și 20 caractere)
    if (!/^[a-zA-Z0-9]{3,20}$/.test(username)) {
        errors.push('Username must be between 3 and 20 characters and contain only letters and numbers.');
    }

    // Validare email
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        errors.push('Invalid email format.');
    }

    // Validare parolă (minimum 6 caractere)
    if (password.length < 6) {
        errors.push('Password must be at least 6 characters long.');
    }

    // Confirmarea parolei
    if (password !== confirmPassword) {
        errors.push('Passwords do not match.');
    }

    // Validare nume și prenume (doar litere)
    if (!/^[a-zA-Z]+$/.test(firstName) || !/^[a-zA-Z]+$/.test(lastName)) {
        errors.push('First Name and Last Name must contain only letters.');
    }

    // Validare nume afișat (maxim 30 caractere)
    if (displayName.length > 30) {
        errors.push('Display Name must be less than 30 characters.');
    }

    // Validare URL website
    if (websiteUrl && !/^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/.test(websiteUrl)) {
        errors.push('Invalid website URL.');
    }

    // Dacă există erori, afișăm și oprim trimiterea formularului
    if (errors.length > 0) {
        event.preventDefault();
        alert(errors.join('\n'));
    }
});

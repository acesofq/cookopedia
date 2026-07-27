// ===== АВТОРИЗАЦІЯ =====

const API_URL = 'http://localhost:3000/api';

// Отримання елементів
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const firstNameInput = document.getElementById('firstName');
const lastNameInput = document.getElementById('lastName');
const confirmPasswordInput = document.getElementById('confirmPassword');
const loginUserBtn = document.getElementById('loginUser');
const loginAdminBtn = document.getElementById('loginAdmin');
const registerBtn = document.getElementById('registerBtn');
const authMessage = document.getElementById('authMessage');

// Функція показу повідомлення
function showMessage(text, type = 'success') {
    authMessage.style.display = 'flex';
    authMessage.className = `auth-message ${type}`;
    authMessage.querySelector('.message-text').textContent = text;

    if (type === 'success') {
        authMessage.querySelector('.message-icon').textContent = '✓';
    } else {
        authMessage.querySelector('.message-icon').textContent = '✕';
    }
}

// Функція входу
async function performLogin() {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    // Перевірка заповнення полів
    if (!email || !password) {
        showMessage('Будь ласка, заповніть всі поля', 'error');
        return;
    }

    // Перевірка email формату
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage('Невірний формат email', 'error');
        return;
    }

    try {
        showMessage('Вхід...', 'info');

        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (result.success) {
            // Успішний вхід
            showMessage(`Вітаємо, ${result.data.first_name}! Перенаправлення...`, 'success');

            // Зберігаємо дані користувача та токен
            localStorage.setItem('currentUser', JSON.stringify(result.data));
            localStorage.setItem('authToken', result.data.token);

            // Перенаправлення через 1.5 секунди
            setTimeout(() => {
                if (result.data.roles && result.data.roles.includes('admin')) {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'profile.html';
                }
            }, 1500);
        } else {
            // Помилка входу
            showMessage(result.error || 'Помилка авторизації', 'error');
        }
    } catch (error) {
        console.error('Помилка входу:', error);
        showMessage('Помилка з\'єднання з сервером', 'error');
    }
}

// Функція реєстрації
async function performRegister() {
    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    // Перевірка заповнення полів
    if (!firstName || !lastName || !email || !password) {
        showMessage('Будь ласка, заповніть всі поля', 'error');
        return;
    }

    // Перевірка email формату
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage('Невірний формат email', 'error');
        return;
    }

    // Перевірка довжини паролю
    if (password.length < 6) {
        showMessage('Пароль має містити щонайменше 6 символів', 'error');
        return;
    }

    try {
        showMessage('Реєстрація...', 'info');

        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ first_name: firstName, last_name: lastName, email, password })
        });

        const result = await response.json();

        if (result.success) {
            // Успішна реєстрація
            showMessage('Реєстрація успішна! Вхід...', 'success');

            // Зберігаємо дані користувача та токен
            const userData = { ...result.data };
            delete userData.token; // Не зберігаємо токен в user data
            localStorage.setItem('currentUser', JSON.stringify(userData));
            localStorage.setItem('authToken', result.data.token);

            // Перенаправлення через 1.5 секунди
            setTimeout(() => {
                window.location.href = 'profile.html';
            }, 1500);
        } else {
            // Помилка реєстрації
            showMessage(result.error || 'Помилка реєстрації', 'error');
        }
    } catch (error) {
        console.error('Помилка реєстрації:', error);
        showMessage('Помилка з\'єднання з сервером', 'error');
    }
}

// Функція переключення на форму реєстрації
function showRegisterForm() {
    if (loginForm) loginForm.style.display = 'none';
    if (registerForm) registerForm.style.display = 'block';
    if (formTitle) formTitle.textContent = 'Реєстрація';
    if (switchToRegister) switchToRegister.style.display = 'none';
    if (switchToLogin) switchToLogin.style.display = 'inline';
}

// Функція переключення на форму входу
function showLoginForm() {
    if (registerForm) registerForm.style.display = 'none';
    if (loginForm) loginForm.style.display = 'block';
    if (formTitle) formTitle.textContent = 'Вхід';
    if (switchToLogin) switchToLogin.style.display = 'none';
    if (switchToRegister) switchToRegister.style.display = 'inline';
}

// Обробники подій
if (loginUserBtn) {
    loginUserBtn.addEventListener('click', (e) => {
        e.preventDefault();
        performLogin();
    });
}

if (loginAdminBtn) {
    loginAdminBtn.addEventListener('click', (e) => {
        e.preventDefault();
        performLogin();
    });
}

if (registerBtn) {
    registerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        performRegister();
    });
}

if (switchToRegister) {
    switchToRegister.addEventListener('click', (e) => {
        e.preventDefault();
        showRegisterForm();
    });
}

if (switchToLogin) {
    switchToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        showLoginForm();
    });
}

// Обробка Enter
if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        performLogin();
    });
}

if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        performRegister();
    });
}

// Автозаповнення для тестування (опційно)
document.addEventListener('DOMContentLoaded', () => {
    // Якщо вже є авторизований користувач, перенаправляємо
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) {
        const user = JSON.parse(currentUser);
        if (window.location.pathname.includes('login.html')) {
            if (user.roles && user.roles.includes('Admin')) {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'index.html';
            }
        }
    }
});
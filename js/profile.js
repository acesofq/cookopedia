// ===== ПРОФІЛЬ КОРИСТУВАЧА =====

const API_URL = window.API_URL || 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', () => {
    // Перевірка авторизації
    const currentUser = localStorage.getItem('currentUser');

    if (!currentUser) {
        // Якщо не авторизований, перенаправляємо на логін
        window.location.href = 'login.html';
        return;
    }

    const user = JSON.parse(currentUser);

    // Перевірка ролі (тільки для звичайних користувачів)
    if (user.roles && user.roles.includes('Admin')) {
        window.location.href = 'admin.html';
        return;
    }

    // Завантажуємо повні дані профілю з сервера
    loadUserProfile(user.user_id);
});

// Функція завантаження даних профілю з сервера
async function loadUserProfile(userId) {
    const token = localStorage.getItem('authToken');

    try {
        const response = await fetch(`${API_URL}/users/${userId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (result.success) {
            const user = result.data;

            // Оновлюємо localStorage з повними даними
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            const updatedUser = { ...currentUser, bio: user.bio };
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));

            // Відображення імені користувача
            const userNameDisplay = document.getElementById('userNameDisplay');
            const userName = document.getElementById('userName');
            const userEmail = document.getElementById('userEmail');
            const firstNameInput = document.getElementById('firstName');
            const lastNameInput = document.getElementById('lastName');

            const fullName = `${user.first_name} ${user.last_name}`;
            if (userNameDisplay) userNameDisplay.textContent = fullName;
            if (userName) userName.textContent = user.first_name;
            if (userEmail) userEmail.value = user.email;
            if (firstNameInput) firstNameInput.value = user.first_name;
            if (lastNameInput) lastNameInput.value = user.last_name;

            // Відображення біо
            const bioTextarea = document.getElementById('userBio');
            if (bioTextarea) bioTextarea.value = user.bio || '';

            // Завантажуємо статистику
            loadUserStatistics(userId);
        } else {
            console.error('Помилка завантаження профілю:', result.error);
            showNotification('Помилка завантаження профілю', 'error');
        }
    } catch (error) {
        console.error('Помилка завантаження профілю:', error);
        showNotification('Помилка з\'єднання з сервером', 'error');
    }
}

// Функція завантаження статистики користувача
async function loadUserStatistics(userId) {
    try {
        const response = await fetch(`${API_URL}/users/${userId}/statistics`);
        const result = await response.json();

        if (result.success) {
            const stats = result.data;

            // Оновлюємо відображення статистики
            const statItems = document.querySelectorAll('.stat-item');
            if (statItems.length >= 2) {
                statItems[0].querySelector('.stat-value').textContent = stats.favorites_count || 0;
                statItems[1].querySelector('.stat-value').textContent = stats.ratings_count || 0;
            }
        }
    } catch (error) {
        console.error('Помилка завантаження статистики:', error);
    }
}

// Функція завантаження обраних рецептів користувача
async function loadUserFavorites(userId) {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_URL}/favorites/user/${userId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (result.success) {
            displayUserFavorites(result.data);
        } else {
            console.error('Помилка завантаження обраного:', result.error);
            showNotification('Помилка завантаження обраного', 'error');
        }
    } catch (error) {
        console.error('Помилка завантаження обраного:', error);
        showNotification('Помилка з\'єднання з сервером', 'error');
    }
}

// Функція відображення обраних рецептів
function displayUserFavorites(favorites) {
    const favoritesGrid = document.querySelector('#favorites .recipes-grid');

    if (!favoritesGrid) {
        console.error('Контейнер для обраних рецептів не знайдено');
        return;
    }

    if (favorites.length === 0) {
        favoritesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1; color: #6b7280;">У вас поки що немає обраних рецептів</p>';
        return;
    }

    const gradients = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        'linear-gradient(135deg, #ffa751 0%, #ffe259 100%)'
    ];

    const foodEmojis = ['🍲', '🍖', '🥗', '🍰', '🍕', '🍝', '🥘', '🍜'];

    favoritesGrid.innerHTML = favorites.map((recipe, index) => {
        const hasImage = recipe.image_url && recipe.image_url.trim() !== '' && recipe.image_url !== 'NULL';
        let imagePath = '';
        if (hasImage) {
            if (recipe.image_url.startsWith('http') || recipe.image_url.startsWith('https')) {
                imagePath = recipe.image_url;
            } else {
                let cleanPath = recipe.image_url.startsWith('/') ? recipe.image_url.substring(1) : recipe.image_url;
                cleanPath = cleanPath.replace(/\\/g, '/');
                imagePath = `http://localhost:3000/${cleanPath}`;
            }
        }

        return `
        <article class="recipe-card recipe-card-small" data-id="${recipe.recipe_id}">
            <div class="recipe-card__image">
                ${hasImage ?
                    `<img src="${imagePath}"
                         alt="${recipe.title}"
                         style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;"
                         onerror="this.style.display='none'; this.parentElement.style.background='${gradients[index % gradients.length]}'; this.parentElement.style.display='flex'; this.parentElement.style.alignItems='center'; this.parentElement.style.justifyContent='center'; this.parentElement.innerHTML = '<span style=\\'font-size: 3rem;\\'>${foodEmojis[index % foodEmojis.length]}</span><button class=\\'remove-favorite\\' data-recipe-id=\\'${recipe.recipe_id}\\'><span>✕</span></button>';">`
                    :
                    `<div style="width: 100%; height: 100%; background: ${gradients[index % gradients.length]}; display: flex; align-items: center; justify-content: center; border-radius: 8px;">
                        <span style="font-size: 3rem;">${foodEmojis[index % foodEmojis.length]}</span>
                    </div>`
                }
                <button class="remove-favorite" data-recipe-id="${recipe.recipe_id}" aria-label="Видалити з обраного">
                    <span>✕</span>
                </button>
            </div>
            <div class="recipe-card__content">
                <h3 class="recipe-title">${recipe.title}</h3>
                <div class="recipe-card__meta">
                    <span class="recipe-card__time">⏱ ${recipe.cooking_time} хв</span>
                    <span class="recipe-card__rating">⭐ ${recipe.average_rating || '—'}</span>
                </div>
            </div>
        </article>
        `;
    }).join('');

    // Додаємо обробники після створення карток
    attachFavoriteRemovalHandlers();
}

// Функція додавання обробників для видалення з обраного
function attachFavoriteRemovalHandlers() {
    const removeButtons = document.querySelectorAll('.remove-favorite');

    removeButtons.forEach(button => {
        button.addEventListener('click', async (e) => {
            e.stopPropagation();

            const recipeId = button.dataset.recipeId;
            const recipeCard = button.closest('.recipe-card-small');
            const recipeTitle = recipeCard.querySelector('.recipe-title').textContent;

            // Підтвердження видалення
            if (!confirm(`Видалити "${recipeTitle}" з обраного?`)) {
                return;
            }

            const user = JSON.parse(localStorage.getItem('currentUser'));
            const token = localStorage.getItem('authToken');

            try {
                const response = await fetch(`${API_URL}/favorites/${recipeId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                const result = await response.json();

                if (result.success) {
                    // Анімація видалення
                    recipeCard.style.transform = 'scale(0.9)';
                    recipeCard.style.opacity = '0';

                    setTimeout(() => {
                        recipeCard.remove();
                        showNotification(`"${recipeTitle}" видалено з обраного`);

                        // Оновлюємо статистику
                        loadUserStatistics(user.user_id);

                        // Перевіряємо, чи залишились рецепти
                        const remainingCards = document.querySelectorAll('#favorites .recipe-card-small');
                        if (remainingCards.length === 0) {
                            const favoritesGrid = document.querySelector('#favorites .recipes-grid');
                            favoritesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1; color: #6b7280;">У вас поки що немає обраних рецептів</p>';
                        }
                    }, 300);
                } else {
                    showNotification('Помилка видалення з обраного', 'error');
                }
            } catch (error) {
                console.error('Помилка видалення з обраного:', error);
                showNotification('Помилка з\'єднання з сервером', 'error');
            }
        });
    });

    // Додаємо обробники для відкриття рецепту при кліку на картку
    const recipeCards = document.querySelectorAll('#favorites .recipe-card-small');
    recipeCards.forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('.remove-favorite')) {
                return; // Не відкриваємо рецепт, якщо клікнули на кнопку видалення
            }

            const recipeId = card.dataset.id;
            window.location.href = `recipe.html?id=${recipeId}`;
        });
    });
}

// ===== ТАБУЛЯЦІЯ =====
const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

tabButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetTab = button.dataset.tab;

        // Видаляємо active з усіх кнопок та панелей
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabPanes.forEach(pane => pane.classList.remove('active'));

        // Додаємо active до вибраних
        button.classList.add('active');
        document.getElementById(targetTab).classList.add('active');

        // Завантажуємо дані для відповідної вкладки
        const user = JSON.parse(localStorage.getItem('currentUser'));
        if (targetTab === 'favorites') {
            loadUserFavorites(user.user_id);
        }
    });
});

// ===== ЗБЕРЕЖЕННЯ ПРОФІЛЮ =====
const saveProfileBtn = document.getElementById('saveProfile');

if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', async () => {
        const firstName = document.getElementById('firstName').value.trim();
        const lastName = document.getElementById('lastName').value.trim();
        const email = document.getElementById('userEmail').value.trim();
        const bio = document.getElementById('userBio').value.trim();

        if (!firstName || !lastName || !email) {
            showNotification('Будь ласка, заповніть всі поля', 'error');
            return;
        }

        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const token = localStorage.getItem('authToken');

        try {
            const response = await fetch(`${API_URL}/users/${currentUser.user_id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ first_name: firstName, last_name: lastName, email, bio })
            });

            const result = await response.json();

            if (result.success) {
                // Оновлюємо localStorage
                const updatedUser = { ...currentUser, first_name: firstName, last_name: lastName, email, bio };
                localStorage.setItem('currentUser', JSON.stringify(updatedUser));

                // Оновлюємо відображення
                const fullName = `${firstName} ${lastName}`;
                document.getElementById('userNameDisplay').textContent = fullName;
                document.getElementById('userName').textContent = firstName;

                // Оновлюємо біо в textarea
                const bioTextarea = document.getElementById('userBio');
                if (bioTextarea) bioTextarea.value = bio;

                showNotification('Профіль успішно оновлено!');
            } else {
                showNotification(result.error || 'Помилка оновлення профілю', 'error');
            }
        } catch (error) {
            console.error('Помилка оновлення профілю:', error);
            showNotification('Помилка з\'єднання з сервером', 'error');
        }
    });
}

// ===== ВИДАЛЕННЯ З ОБРАНОГО =====
const removeFavoriteButtons = document.querySelectorAll('.remove-favorite');

removeFavoriteButtons.forEach(button => {
    button.addEventListener('click', (e) => {
        e.stopPropagation();
        
        const recipeCard = button.closest('.recipe-card-small');
        const recipeName = recipeCard.querySelector('.recipe-title').textContent;
        
        // Анімація видалення
        recipeCard.style.transform = 'scale(0.9)';
        recipeCard.style.opacity = '0';
        
        setTimeout(() => {
            recipeCard.remove();
            showNotification(`"${recipeName}" видалено з обраного`);
        }, 300);
    });
});

// ===== ВИХІД =====
const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        if (confirm('Ви впевнені, що хочете вийти?')) {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            showNotification('Ви успішно вийшли з акаунту');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        }
    });
}

// ===== ФУНКЦІЯ СПОВІЩЕНЬ =====
function showNotification(message) {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    notification.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        background-color: #2c3e50;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease;
        font-weight: 500;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}
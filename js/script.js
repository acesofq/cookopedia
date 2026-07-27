// // ===== БУРГЕР-МЕНЮ =====
// const burger = document.querySelector('.burger');
// const nav = document.querySelector('.nav');
// const navLinks = document.querySelectorAll('.nav__link');

// // Відкриття/закриття меню
// burger.addEventListener('click', () => {
//     burger.classList.toggle('active');
//     nav.classList.toggle('active');
//     document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
// });

// // Закриття меню при кліку на посилання
// navLinks.forEach(link => {
//     link.addEventListener('click', () => {
//         burger.classList.remove('active');
//         nav.classList.remove('active');
//         document.body.style.overflow = '';
//     });
// });

// // Закриття меню при кліку поза ним
// document.addEventListener('click', (e) => {
//     if (!nav.contains(e.target) && !burger.contains(e.target) && nav.classList.contains('active')) {
//         burger.classList.remove('active');
//         nav.classList.remove('active');
//         document.body.style.overflow = '';
//     }
// });

// // ===== ПЛАВНА ПРОКРУТКА ДО ЯКОРІВ =====
// document.querySelectorAll('a[href^="#"]').forEach(anchor => {
//     anchor.addEventListener('click', function (e) {
//         e.preventDefault();
//         const targetId = this.getAttribute('href');
        
//         if (targetId === '#') return;
        
//         const targetElement = document.querySelector(targetId);
//         if (targetElement) {
//             const headerOffset = 80;
//             const elementPosition = targetElement.getBoundingClientRect().top;
//             const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

//             window.scrollTo({
//                 top: offsetPosition,
//                 behavior: 'smooth'
//             });
//         }
//     });
// });

// // ===== ДОДАВАННЯ ДО ОБРАНОГО =====
// const favoriteButtons = document.querySelectorAll('.recipe-card__favorite');

// favoriteButtons.forEach(button => {
//     button.addEventListener('click', (e) => {
//         e.stopPropagation(); // Зупиняє спливання події до батьківської картки
        
//         const heart = button.querySelector('span');
        
//         if (heart.textContent === '♡') {
//             heart.textContent = '♥';
//             button.style.color = '#ff6b6b';
//             showNotification('Рецепт додано до обраного!');
//         } else {
//             heart.textContent = '♡';
//             button.style.color = '';
//             showNotification('Рецепт видалено з обраного');
//         }
//     });
// });

// // ===== СПОВІЩЕННЯ =====
// function showNotification(message) {
//     // Перевіряємо, чи існує вже сповіщення
//     const existingNotification = document.querySelector('.notification');
//     if (existingNotification) {
//         existingNotification.remove();
//     }

//     const notification = document.createElement('div');
//     notification.className = 'notification';
//     notification.textContent = message;
    
//     // Додаємо стилі для сповіщення
//     notification.style.cssText = `
//         position: fixed;
//         bottom: 30px;
//         right: 30px;
//         background-color: #2c3e50;
//         color: white;
//         padding: 1rem 1.5rem;
//         border-radius: 12px;
//         box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
//         z-index: 10000;
//         animation: slideIn 0.3s ease;
//         font-weight: 500;
//     `;
    
//     document.body.appendChild(notification);
    
//     // Видаляємо сповіщення через 3 секунди
//     setTimeout(() => {
//         notification.style.animation = 'slideOut 0.3s ease';
//         setTimeout(() => notification.remove(), 300);
//     }, 3000);
// }

// // Додаємо CSS анімації для сповіщень
// const style = document.createElement('style');
// style.textContent = `
//     @keyframes slideIn {
//         from {
//             transform: translateX(400px);
//             opacity: 0;
//         }
//         to {
//             transform: translateX(0);
//             opacity: 1;
//         }
//     }
    
//     @keyframes slideOut {
//         from {
//             transform: translateX(0);
//             opacity: 1;
//         }
//         to {
//             transform: translateX(400px);
//             opacity: 0;
//         }
//     }
// `;
// document.head.appendChild(style);

// // ===== АНІМАЦІЯ ПОЯВИ КАРТОК ПРИ ПРОКРУТЦІ =====
// const observerOptions = {
//     threshold: 0.1,
//     rootMargin: '0px 0px -50px 0px'
// };

// const observer = new IntersectionObserver((entries) => {
//     entries.forEach((entry, index) => {
//         if (entry.isIntersecting) {
//             setTimeout(() => {
//                 entry.target.style.opacity = '1';
//                 entry.target.style.transform = 'translateY(0)';
//             }, index * 100);
//             observer.unobserve(entry.target);
//         }
//     });
// }, observerOptions);

// // Застосовуємо анімацію до карток
// const cards = document.querySelectorAll('.recipe-card, .category-card');
// cards.forEach(card => {
//     card.style.opacity = '0';
//     card.style.transform = 'translateY(30px)';
//     card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
//     observer.observe(card);
// });

// // ===== ПОШУК РЕЦЕПТІВ =====
// const searchInput = document.querySelector('.search-input');
// const searchBtn = document.querySelector('.search-btn');

// searchBtn.addEventListener('click', performSearch);
// searchInput.addEventListener('keypress', (e) => {
//     if (e.key === 'Enter') {
//         performSearch();
//     }
// });

// function performSearch() {
//     const searchTerm = searchInput.value.trim();
    
//     if (searchTerm === '') {
//         showNotification('Введіть інгредієнти для пошуку');
//         return;
//     }
    
//     // Тут буде логіка пошуку (поки що просто показуємо повідомлення)
//     showNotification(`Шукаємо рецепти з: ${searchTerm}`);
    
//     // Прокручуємо до секції рецептів
//     const recipesSection = document.querySelector('#recipes');
//     if (recipesSection) {
//         recipesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
//     }
// }

// // ===== КЛІК НА КАРТКУ РЕЦЕПТУ =====
// const recipeCards = document.querySelectorAll('.recipe-card');

// recipeCards.forEach(card => {
//     card.addEventListener('click', (e) => {
//         // Не виконуємо дію, якщо клікнули на кнопку обраного
//         if (e.target.closest('.recipe-card__favorite')) {
//             return;
//         }
        
//         const recipeName = card.querySelector('.recipe-card__title').textContent;
//         showNotification(`Відкриваємо рецепт: ${recipeName}`);
        
//         // Тут буде логіка відкриття детальної сторінки рецепту
//     });
// });

// // ===== КЛІК НА КАРТКУ КАТЕГОРІЇ =====
// const categoryCards = document.querySelectorAll('.category-card');

// categoryCards.forEach(card => {
//     card.addEventListener('click', () => {
//         const categoryName = card.querySelector('.category-card__title').textContent;
//         showNotification(`Переходимо до категорії: ${categoryName}`);
        
//         // Тут буде логіка фільтрації рецептів за категорією
//     });
// });

// // ===== ЗМІНА СТИЛЮ HEADER ПРИ ПРОКРУТЦІ =====
// let lastScroll = 0;
// const header = document.querySelector('.header');

// window.addEventListener('scroll', () => {
//     const currentScroll = window.pageYOffset;
    
//     if (currentScroll > 100) {
//         header.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.15)';
//     } else {
//         header.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
//     }
    
//     lastScroll = currentScroll;
// });

// // ===== ІНІЦІАЛІЗАЦІЯ ПРИ ЗАВАНТАЖЕННІ =====
// document.addEventListener('DOMContentLoaded', () => {
//     console.log('🍳 Cookopedia завантажено успішно!');
    
//     // Перевірка авторизації
//     checkAuth();
    
//     // Додаємо анімацію для секції пошуку
//     const searchSection = document.querySelector('.search-section');
//     if (searchSection) {
//         searchSection.style.opacity = '0';
//         searchSection.style.transform = 'translateY(-20px)';
        
//         setTimeout(() => {
//             searchSection.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
//             searchSection.style.opacity = '1';
//             searchSection.style.transform = 'translateY(0)';
//         }, 100);
//     }
// });

// // ===== ПЕРЕВІРКА АВТОРИЗАЦІЇ =====
// function checkAuth() {
//     const currentUser = localStorage.getItem('currentUser');
    
//     if (currentUser) {
//         const user = JSON.parse(currentUser);
//         const navList = document.querySelector('.nav__list');
        
//         if (navList) {
//             // Знаходимо кнопку входу
//             const loginItem = navList.querySelector('li:last-child');
            
//             if (loginItem) {
//                 // Замінюємо кнопку входу на профіль/адмін-панель
//                 if (user.role === 'admin') {
//                     loginItem.innerHTML = `<a href="admin.html" class="nav__link nav__link--login">Адмін-панель</a>`;
//                 } else {
//                     loginItem.innerHTML = `<a href="profile.html" class="nav__link nav__link--login">Профіль</a>`;
//                 }
//             }
//         }
//     }
// }
// =====================================================
// ГОЛОВНА СТОРІНКА З API ІНТЕГРАЦІЄЮ
// =====================================================

// =====================================================
// ГОЛОВНА СТОРІНКА З API ІНТЕГРАЦІЄЮ
// =====================================================

window.API_URL = 'http://localhost:3000/api';
const SERVER_URL = 'http://localhost:3000';

// ===== БУРГЕР-МЕНЮ =====
const burger = document.querySelector('.burger');
const nav = document.querySelector('.nav');
const navLinks = document.querySelectorAll('.nav__link');

// Відкриття/закриття меню
if (burger) {
    burger.addEventListener('click', () => {
        burger.classList.toggle('active');
        nav.classList.toggle('active');
        document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
    });
}

// Закриття меню при кліку на посилання
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        if (burger) burger.classList.remove('active');
        if (nav) nav.classList.remove('active');
        document.body.style.overflow = '';
    });
});

// Закриття меню при кліку поза ним
document.addEventListener('click', (e) => {
    if (nav && burger && !nav.contains(e.target) && !burger.contains(e.target) && nav.classList.contains('active')) {
        burger.classList.remove('active');
        nav.classList.remove('active');
        document.body.style.overflow = '';
    }
});

// ===== ПЛАВНА ПРОКРУТКА ДО ЯКОРІВ =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        
        if (targetId === '#') return;
        
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
            const headerOffset = 80;
            const elementPosition = targetElement.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
    });
});

// =====================================================
// ЗАВАНТАЖЕННЯ РЕЦЕПТІВ З API
// =====================================================
async function loadRecipes() {
    try {
        const recipesGrid = document.querySelector('.recipes-grid');
        if (!recipesGrid) {
            console.log('recipes-grid не знайдено');
            return;
        }
        
        // Показуємо завантаження
        recipesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Завантаження рецептів...</p>';
        
        console.log('Завантаження рецептів з API...');
        const response = await fetch(`${API_URL}/recipes`);
        const result = await response.json();
        
        console.log('Отримано рецепти:', result);
        
        if (!result.success) {
            throw new Error(result.error);
        }
        
        if (!result.data || result.data.length === 0) {
            recipesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Рецептів не знайдено. Додайте рецепти через адмін-панель!</p>';
            return;
        }
        
        displayRecipes(result.data);
        
    } catch (err) {
        console.error('Помилка завантаження рецептів:', err);
        const recipesGrid = document.querySelector('.recipes-grid');
        if (recipesGrid) {
            recipesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1; color: #ef4444;">Помилка завантаження рецептів: ' + err.message + '</p>';
        }
    }
}

function displayRecipes(recipes) {
    const recipesGrid = document.querySelector('.recipes-grid');
    if (!recipesGrid) {
        console.log('recipes-grid не знайдено для відображення');
        return;
    }
    
    console.log('Відображення рецептів:', recipes.length);
    
    if (recipes.length === 0) {
        recipesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Рецептів не знайдено</p>';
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
    
    recipesGrid.innerHTML = recipes.map((recipe, index) => {
        const hasImage = recipe.image_url && recipe.image_url.trim() !== '' && recipe.image_url !== 'NULL';
    let imagePath = '';
        if (hasImage) {
            // Перевіряємо, чи це посилання з інтернету (починається на http або https)
            if (recipe.image_url.startsWith('http') || recipe.image_url.startsWith('https')) {
                imagePath = recipe.image_url;
            } else {
                // Якщо ні, то додаємо адресу нашого локального сервера
                // Також чистимо шлях від зайвих слешів
                let cleanPath = recipe.image_url.startsWith('/') ? recipe.image_url.substring(1) : recipe.image_url;
                cleanPath = cleanPath.replace(/\\/g, '/');
                imagePath = `${SERVER_URL}/${cleanPath}`;
            }
        }  
        return `
        <article class="recipe-card" data-id="${recipe.recipe_id}">
            <div class="recipe-card__image">
                ${hasImage ? 
                    `<img src="${imagePath}" 
                         alt="${recipe.title}" 
                         style="width: 100%; height: 100%; object-fit: cover;"
                         onerror="this.style.display='none'; this.parentElement.style.background='${gradients[index % gradients.length]}'; this.parentElement.style.display='flex'; this.parentElement.style.alignItems='center'; this.parentElement.style.justifyContent='center'; this.parentElement.innerHTML = '<span style=\\'font-size: 5rem;\\'>${foodEmojis[index % foodEmojis.length]}</span><button class=\\'recipe-card__favorite\\' data-recipe-id=\\'${recipe.recipe_id}\\'><span>♡</span></button>';">` 
                    : 
                    `<div style="width: 100%; height: 100%; background: ${gradients[index % gradients.length]}; display: flex; align-items: center; justify-content: center;">
                        <span style="font-size: 5rem;">${foodEmojis[index % foodEmojis.length]}</span>
                    </div>`
                }
                <button class="recipe-card__favorite" aria-label="Додати до обраного" data-recipe-id="${recipe.recipe_id}">
                    <span>♡</span>
                </button>
            </div>
            <div class="recipe-card__content">
                <h3 class="recipe-card__title">${recipe.title}</h3>
                <p class="recipe-card__description">${recipe.description || 'Смачна страва, яка сподобається всім!'}</p>
                <div class="recipe-card__meta">
                    <span class="recipe-card__time">⏱ ${recipe.cooking_time} хв</span>
                    <span class="recipe-card__rating">⭐ ${recipe.average_rating || '—'}</span>
                </div>
            </div>
        </article>
        `;
    }).join('');
    
    console.log('Рецепти відображено успішно!');
    
    // Додаємо обробники після створення карток
    attachRecipeEventHandlers();
    animateCards();
}

// =====================================================
// ЗАВАНТАЖЕННЯ КАТЕГОРІЙ З API
// =====================================================
async function loadCategories() {
    try {
        const categoriesGrid = document.querySelector('.categories-grid');
        if (!categoriesGrid) {
            console.log('categories-grid не знайдено');
            return;
        }
        
        console.log('Завантаження категорій з API...');
        const response = await fetch(`${API_URL}/categories`);
        const result = await response.json();
        
        console.log('Отримано категорії:', result);
        
        if (!result.success) {
            throw new Error(result.error);
        }
        
        displayCategories(result.data);
        
    } catch (err) {
        console.error('Помилка завантаження категорій:', err);
        const categoriesGrid = document.querySelector('.categories-grid');
        if (categoriesGrid) {
            categoriesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1; color: #ef4444;">Помилка завантаження категорій</p>';
        }
    }
}

function displayCategories(categories) {
    const categoriesGrid = document.querySelector('.categories-grid');
    if (!categoriesGrid) {
        console.log('categories-grid не знайдено для відображення');
        return;
    }
    
    console.log('Відображення категорій:', categories.length);
    
    const categoryIcons = {
        'Перші страви': '🍲',
        "М'ясні страви": '🍖',
        'Салати': '🥗',
        'Десерти': '🍰',
        'Напої': '🥤',
        'Випічка': '🍞'
    };
    
    categoriesGrid.innerHTML = categories.map(cat => `
        <div class="category-card" data-category-id="${cat.category_id}">
            <div class="category-card__icon">${cat.icon || categoryIcons[cat.category_name] || '📁'}</div>
            <h3 class="category-card__title">${cat.category_name}</h3>
            <p class="category-card__count">${cat.recipes_count || 0} рецептів</p>
        </div>
    `).join('');
    
    console.log('Категорії відображено успішно!');
    
    // Додаємо обробники після створення карток
    attachCategoryEventHandlers();
}

// =====================================================
// ПОШУК РЕЦЕПТІВ
// =====================================================
const searchInput = document.querySelector('.search-input');
const searchBtn = document.querySelector('.search-btn');

if (searchBtn) {
    searchBtn.addEventListener('click', performSearch);
}

if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
}

async function performSearch() {
    const searchTerm = searchInput.value.trim();

    if (searchTerm === '') {
        showNotification('Введіть інгредієнти для пошуку');
        return;
    }

    try {
        const recipesGrid = document.querySelector('.recipes-grid');
        if (recipesGrid) {
            recipesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Шукаємо рецепти...</p>';
        }

        // Розділяємо введені інгредієнти за комою і очищаємо від пробілів
        const ingredients = searchTerm.split(',').map(item => item.trim()).filter(item => item.length > 0).join(',');

        if (ingredients.length === 0) {
            throw new Error('Введіть коректні назви інгредієнтів');
        }

        // Створюємо URL з параметрами для пошуку за інгредієнтами
        const params = new URLSearchParams({
            ingredients: ingredients,
            search_by: 'name',
            mode: 'all'
        });

        const response = await fetch(`${API_URL}/recipes/search/ingredients?${params}`);

        // Перевіряємо статус відповіді перед парсингом JSON
        if (!response.ok) {
            let errorMessage = 'Помилка сервера';
            try {
                const errorData = await response.json();
                errorMessage = errorData.error || errorMessage;
            } catch (e) {
                errorMessage = `Помилка ${response.status}: ${response.statusText}`;
            }
            throw new Error(errorMessage);
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'Помилка пошуку');
        }

        displayRecipes(result.data);

        // Прокручуємо до секції рецептів
        const recipesSection = document.querySelector('#recipes');
        if (recipesSection) {
            recipesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        showNotification(`Знайдено ${result.data.length} рецептів з інгредієнтами: ${searchTerm}`);

    } catch (err) {
        console.error('Помилка пошуку:', err);
        showNotification(err.message || 'Помилка пошуку рецептів', 'error');

        // Показуємо повідомлення про помилку в інтерфейсі
        const recipesGrid = document.querySelector('.recipes-grid');
        if (recipesGrid) {
            recipesGrid.innerHTML = `<p style="text-align: center; grid-column: 1/-1; color: #e74c3c;">${err.message || 'Помилка пошуку рецептів'}</p>`;
        }
    }
}

// =====================================================
// ФІЛЬТРАЦІЯ ЗА КАТЕГОРІЄЮ
// =====================================================
function attachCategoryEventHandlers() {
    const categoryCards = document.querySelectorAll('.category-card');
    
    categoryCards.forEach(card => {
        card.addEventListener('click', async () => {
            const categoryId = card.dataset.categoryId;
            const categoryName = card.querySelector('.category-card__title').textContent;
            
            try {
                const recipesGrid = document.querySelector('.recipes-grid');
                if (recipesGrid) {
                    recipesGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Завантаження...</p>';
                }
                
                const response = await fetch(`${API_URL}/recipes?category=${categoryId}`);
                const result = await response.json();
                
                if (!result.success) {
                    throw new Error(result.error);
                }
                
                displayRecipes(result.data);
                
                // Прокручуємо до секції рецептів
                const recipesSection = document.querySelector('#recipes');
                if (recipesSection) {
                    recipesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                
                showNotification(`Категорія: ${categoryName}`);
                
            } catch (err) {
                console.error('Помилка фільтрації:', err);
                showNotification('Помилка завантаження рецептів', 'error');
            }
        });
    });
}

// =====================================================
// ДОДАВАННЯ ДО ОБРАНОГО
// =====================================================
function attachRecipeEventHandlers() {
    const favoriteButtons = document.querySelectorAll('.recipe-card__favorite');

    favoriteButtons.forEach(button => {
        button.addEventListener('click', async (e) => {
            e.stopPropagation();

            const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
            const token = localStorage.getItem('authToken');

            if (!currentUser || !token) {
                showNotification('Увійдіть, щоб додати до обраного', 'error');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1500);
                return;
            }

            const recipeId = button.dataset.recipeId;
            const heart = button.querySelector('span');

            try {
                const response = await fetch(`${API_URL}/favorites`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        user_id: currentUser.user_id,
                        recipe_id: recipeId
                    })
                });

                if (!response.ok) {
                    if (response.status === 409) {
                        const errorData = await response.json();
                        showNotification(errorData.error, 'error');
                        return;
                    }
                    console.error('Помилка відповіді сервера:', response.status, response.statusText);
                    const text = await response.text();
                    console.error('Відповідь сервера:', text);
                    showNotification('Помилка сервера', 'error');
                    return;
                }

                const result = await response.json();

                if (result.success) {
                    heart.textContent = '♥';
                    button.style.color = '#ff6b6b';
                    showNotification('Рецепт додано до обраного!');
                } else {
                    // Можливо рецепт вже в обраному, спробуємо видалити
                    const deleteResponse = await fetch(`${API_URL}/favorites/${recipeId}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    });

                    if (!deleteResponse.ok) {
                        console.error('Помилка видалення:', deleteResponse.status, deleteResponse.statusText);
                        const deleteText = await deleteResponse.text();
                        console.error('Відповідь видалення:', deleteText);
                        showNotification('Помилка сервера', 'error');
                        return;
                    }

                    const deleteResult = await deleteResponse.json();

                    if (deleteResult.success) {
                        heart.textContent = '♡';
                        button.style.color = '';
                        showNotification('Рецепт видалено з обраного');
                    }
                }

            } catch (err) {
                console.error('Помилка роботи з обраним:', err);
                showNotification('Помилка', 'error');
            }
        });
    });
    
    // Клік на картку рецепту
    const recipeCards = document.querySelectorAll('.recipe-card');
    
    recipeCards.forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('.recipe-card__favorite')) {
                return;
            }
            
            const recipeId = card.dataset.id;
            window.location.href = `recipe.html?id=${recipeId}`;
        });
    });
}

// =====================================================
// СПОВІЩЕННЯ
// =====================================================
function showNotification(message, type = 'success') {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    const bgColors = {
        'success': '#2c3e50',
        'error': '#ef4444',
        'info': '#3b82f6'
    };
    
    notification.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        background-color: ${bgColors[type] || bgColors.success};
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

// Додаємо CSS анімації
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);

// =====================================================
// АНІМАЦІЯ КАРТОК
// =====================================================
function animateCards() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }, index * 100);
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    const cards = document.querySelectorAll('.recipe-card, .category-card');
    cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
}

// =====================================================
// ЗМІНА HEADER ПРИ ПРОКРУТЦІ
// =====================================================
let lastScroll = 0;
const header = document.querySelector('.header');

window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (header) {
        if (currentScroll > 100) {
            header.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.15)';
        } else {
            header.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
        }
    }
    
    lastScroll = currentScroll;
});

// =====================================================
// ПЕРЕВІРКА АВТОРИЗАЦІЇ
// =====================================================
function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    
    if (currentUser) {
        const user = JSON.parse(currentUser);
        const navList = document.querySelector('.nav__list');
        
        if (navList) {
            const loginItem = navList.querySelector('li:last-child');
            
            if (loginItem) {
                if (user.role === 'admin') {
                    loginItem.innerHTML = `<a href="admin.html" class="nav__link nav__link--login">Адмін-панель</a>`;
                } else {
                    loginItem.innerHTML = `<a href="profile.html" class="nav__link nav__link--login">Профіль</a>`;
                }
            }
        }
    }
}

// =====================================================
// ІНІЦІАЛІЗАЦІЯ
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🍳 Cookopedia завантажено успішно!');
    
    checkAuth();
    loadRecipes();
    loadCategories();
    
    // Анімація секції пошуку
    const searchSection = document.querySelector('.search-section');
    if (searchSection) {
        searchSection.style.opacity = '0';
        searchSection.style.transform = 'translateY(-20px)';
        
        setTimeout(() => {
            searchSection.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
            searchSection.style.opacity = '1';
            searchSection.style.transform = 'translateY(0)';
        }, 100);
    }
});
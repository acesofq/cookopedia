// =====================================================
// АДМІН-ПАНЕЛЬ З API ІНТЕГРАЦІЄЮ
// =====================================================

const API_URL = 'http://localhost:3000/api';

// ===== ДОПОМІЖНА ФУНКЦІЯ ДЛЯ ЗАГОЛОВКІВ =====
function getAuthHeaders(includeContentType = true) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const headers = {
        'Authorization': `Bearer ${currentUser.token}`
    };
    if (includeContentType) {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
}

// ===== ПЕРЕВІРКА АВТОРИЗАЦІЇ =====
document.addEventListener('DOMContentLoaded', () => {
    const currentUser = localStorage.getItem('currentUser');
    
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    
    const user = JSON.parse(currentUser);

    if (!user.roles || !user.roles.includes('admin')) {
        alert('Доступ заборонено! Тільки для адміністраторів.');
        window.location.href = 'index.html';
        return;
    }

    const adminName = document.getElementById('adminName');
    if (adminName) {
        adminName.textContent = `${user.first_name} ${user.last_name}`;
    }
    
    // Завантажуємо дані при старті
    loadRecipes();
    loadCategories();
    loadUsers();
    loadStatistics();
});

// ===== НАВІГАЦІЯ МІЖ СЕКЦІЯМИ =====
const navButtons = document.querySelectorAll('.admin-nav-btn');
const sections = document.querySelectorAll('.admin-section');

navButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetSection = button.dataset.section;
        
        navButtons.forEach(btn => btn.classList.remove('active'));
        sections.forEach(section => section.classList.remove('active'));
        
        button.classList.add('active');
        document.getElementById(targetSection).classList.add('active');
        
        // Завантажуємо дані залежно від секції
        if (targetSection === 'recipes') loadRecipes();
        if (targetSection === 'categories') loadCategories();
        if (targetSection === 'users') loadUsers();
    });
});

// =====================================================
// ЗАВАНТАЖЕННЯ СТАТИСТИКИ
// =====================================================
async function loadStatistics() {
    try {
        const response = await fetch(`${API_URL}/admin/statistics`, {
            headers: getAuthHeaders(false)
        });
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error);
        }

        const stats = result.data;

        // Оновлюємо основні показники
        const statCards = document.querySelectorAll('.stat-card .stat-value');
        if (statCards.length >= 4) {
            statCards[0].textContent = stats.total_recipes.toLocaleString();
            statCards[1].textContent = stats.total_users.toLocaleString();
            statCards[2].textContent = stats.total_ratings.toLocaleString();
            statCards[3].textContent = stats.total_favorites.toLocaleString();
        }

        // Оновлюємо діаграму популярних категорій
        const chartList = document.querySelector('.chart-list');
        if (chartList && stats.popular_categories) {
            chartList.innerHTML = stats.popular_categories.map(cat => `
                <div class="chart-item">
                    <span class="chart-label">${cat.name}</span>
                    <div class="chart-bar">
                        <div class="chart-fill" style="width: ${cat.percentage}%;"></div>
                    </div>
                    <span class="chart-value">${cat.percentage}%</span>
                </div>
            `).join('');
        }

        console.log('Статистика завантажена успішно');
    } catch (err) {
        console.error('Помилка завантаження статистики:', err);
        showNotification('Помилка завантаження статистики', 'error');
    }
}

// =====================================================
// ЗАВАНТАЖЕННЯ РЕЦЕПТІВ З БД
// =====================================================
async function loadRecipes() {
    try {
        showLoading('recipesTable');
        
        const response = await fetch(`${API_URL}/recipes`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error);
        }
        
        displayRecipes(result.data);
    } catch (err) {
        console.error('Помилка завантаження рецептів:', err);
        showNotification('Помилка завантаження рецептів', 'error');
    }
}

function displayRecipes(recipes) {
    const tableBody = document.getElementById('recipesTable');

    if (recipes.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center">Рецептів немає</td></tr>';
        return;
    }

    tableBody.innerHTML = recipes.map(recipe => `
        <tr data-id="${recipe.recipe_id}">
            <td>${recipe.recipe_id}</td>
            <td>${recipe.title}</td>
            <td><span class="badge badge-primary">${recipe.category_name}</span></td>
            <td>${recipe.cooking_time} хв</td>
            <td>⭐ ${recipe.average_rating ? recipe.average_rating.toFixed(1) : '—'}</td>
            <td>
                <button class="btn-edit" onclick="editRecipe(${recipe.recipe_id})">✏️</button>
                <button class="btn-delete" onclick="deleteRecipe(${recipe.recipe_id})">🗑️</button>
            </td>
        </tr>
    `).join('');
}

function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element.tagName === 'TBODY') {
        element.innerHTML = '<tr><td colspan="6" style="text-align:center">Завантаження...</td></tr>';
    }
}

// =====================================================
// ЗАВАНТАЖЕННЯ КАТЕГОРІЙ
// =====================================================
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error);
        }
        
        displayCategories(result.data);
    } catch (err) {
        console.error('Помилка завантаження категорій:', err);
        showNotification('Помилка завантаження категорій', 'error');
    }
}

function displayCategories(categories) {
    const container = document.querySelector('.categories-grid');

    if (!container) return;

    container.innerHTML = categories.map(cat => `
        <div class="category-item">
            <div class="category-icon">${cat.icon || '📁'}</div>
            <div class="category-name">${cat.category_name}</div>
            <div class="category-count">${cat.recipes_count || 0} рецептів</div>
            <div class="category-actions">
                <button class="btn-edit" onclick="editCategory(${cat.category_id})">✏️</button>
                <button class="btn-delete" onclick="deleteCategory(${cat.category_id})">🗑️</button>
            </div>
        </div>
    `).join('');
}

// =====================================================
// ЗАВАНТАЖЕННЯ КОРИСТУВАЧІВ
// =====================================================
async function loadUsers() {
    try {
        const response = await fetch(`${API_URL}/users`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error);
        }
        
        displayUsers(result.data);
    } catch (err) {
        console.error('Помилка завантаження користувачів:', err);
        showNotification('Помилка завантаження користувачів', 'error');
    }
}

function displayUsers(users) {
    const tableBody = document.querySelector('#users tbody');

    if (!tableBody) return;

    tableBody.innerHTML = users.map(user => `
        <tr>
            <td>${user.user_id}</td>
            <td>${user.first_name} ${user.last_name}</td>
            <td>${user.email}</td>
            <td><span class="badge badge-info">${user.roles || 'user'}</span></td>
            <td>${new Date(user.created_at).toLocaleDateString('uk-UA')}</td>
            <td>
                <button class="btn-edit" onclick="editUser(${user.user_id})">✏️</button>
                <button class="btn-delete" onclick="deleteUser(${user.user_id})" ${user.roles?.includes('admin') ? 'disabled' : ''}>🗑️</button>
            </td>
        </tr>
    `).join('');
}

// =====================================================
// МОДАЛЬНЕ ВІКНО РЕЦЕПТІВ
// =====================================================
const modal = document.getElementById('recipeModal');
const addRecipeBtn = document.getElementById('addRecipeBtn');
const closeModalBtn = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const recipeForm = document.getElementById('recipeForm');
const modalTitle = document.getElementById('modalTitle');

let isEditMode = false;
let editRecipeId = null;

// =====================================================
// МОДАЛЬНЕ ВІКНО КАТЕГОРІЙ
// =====================================================
const categoryModal = document.getElementById('categoryModal');
const addCategoryBtn = document.getElementById('addCategoryBtn');
const closeCategoryModalBtn = document.getElementById('closeCategoryModal');
const cancelCategoryBtn = document.getElementById('cancelCategoryBtn');
const categoryForm = document.getElementById('categoryForm');
const categoryModalTitle = document.getElementById('categoryModalTitle');

let isEditCategoryMode = false;
let editCategoryId = null;

// =====================================================
// МОДАЛЬНЕ ВІКНО КОРИСТУВАЧІВ
// =====================================================
const userModal = document.getElementById('userModal');
const closeUserModalBtn = document.getElementById('closeUserModal');
const cancelUserBtn = document.getElementById('cancelUserBtn');
const userForm = document.getElementById('userForm');
const userModalTitle = document.getElementById('userModalTitle');

let isEditUserMode = false;
let editUserId = null;

if (addRecipeBtn) {
    addRecipeBtn.addEventListener('click', () => {
        isEditMode = false;
        editRecipeId = null;
        modalTitle.textContent = 'Додати рецепт';
        recipeForm.reset();
        modal.classList.add('active');
        loadCategoriesForModal();
    });
}

function closeModal() {
    modal.classList.remove('active');
    recipeForm.reset();
}

if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

// Обробники для модального вікна категорій
if (addCategoryBtn) {
    addCategoryBtn.addEventListener('click', () => {
        isEditCategoryMode = false;
        editCategoryId = null;
        categoryModalTitle.textContent = 'Додати категорію';
        categoryForm.reset();
        categoryModal.classList.add('active');
    });
}

function closeCategoryModal() {
    categoryModal.classList.remove('active');
    categoryForm.reset();
}

if (closeCategoryModalBtn) closeCategoryModalBtn.addEventListener('click', closeCategoryModal);
if (cancelCategoryBtn) cancelCategoryBtn.addEventListener('click', closeCategoryModal);

categoryModal.addEventListener('click', (e) => {
    if (e.target === categoryModal) closeCategoryModal();
});

// Обробники для модального вікна користувачів
function closeUserModal() {
    userModal.classList.remove('active');
    userForm.reset();
}

if (closeUserModalBtn) closeUserModalBtn.addEventListener('click', closeUserModal);
if (cancelUserBtn) cancelUserBtn.addEventListener('click', closeUserModal);

userModal.addEventListener('click', (e) => {
    if (e.target === userModal) closeUserModal();
});

// Завантаження категорій для випадаючого списку
async function loadCategoriesForModal() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        const result = await response.json();
        
        const select = document.getElementById('recipeCategory');
        select.innerHTML = '<option value="">Оберіть категорію</option>' + 
            result.data.map(cat => 
                `<option value="${cat.category_id}">${cat.category_name}</option>`
            ).join('');
    } catch (err) {
        console.error('Помилка завантаження категорій:', err);
    }
}

// =====================================================
// СТВОРЕННЯ/ОНОВЛЕННЯ РЕЦЕПТУ
// =====================================================
if (recipeForm) {
    recipeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        const recipeData = {
            title: document.getElementById('recipeName').value,
            description: document.getElementById('recipeDescription').value,
            instructions: document.getElementById('recipeIngredients').value || 'Інструкції',
            cooking_time: parseInt(document.getElementById('recipeTime').value),
            servings: 1,
            category_id: parseInt(document.getElementById('recipeCategory').value),
            author_id: 2 // ID адміністратора з БД
        };
        
        try {
            let response;
            
            if (isEditMode && editRecipeId) {
                 // Оновлення
                 response = await fetch(`${API_URL}/recipes/${editRecipeId}`, {
                     method: 'PUT',
                     headers: getAuthHeaders(),
                     body: JSON.stringify(recipeData)
                 });
             } else {
                 // Створення
                 response = await fetch(`${API_URL}/recipes`, {
                     method: 'POST',
                     headers: { 'Content-Type': 'application/json' },
                     body: JSON.stringify(recipeData)
                 });
             }
            
            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error);
            }
            
            showNotification(
                isEditMode ? 'Рецепт оновлено успішно!' : 'Рецепт додано успішно!', 
                'success'
            );
            
            closeModal();
            loadRecipes(); // Перезавантажуємо список
            
        } catch (err) {
            console.error('Помилка збереження рецепту:', err);
            showNotification('Помилка збереження рецепту: ' + err.message, 'error');
        }
    });
}

// =====================================================
// СТВОРЕННЯ/ОНОВЛЕННЯ КАТЕГОРІЇ
// =====================================================
if (categoryForm) {
    categoryForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const categoryData = {
            category_name: document.getElementById('categoryName').value,
            icon: document.getElementById('categoryIcon').value
        };

        try {
            let response;

            if (isEditCategoryMode && editCategoryId) {
                // Оновлення
                response = await fetch(`${API_URL}/categories/${editCategoryId}`, {
                    method: 'PUT',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(categoryData)
                });
            } else {
                // Створення
                response = await fetch(`${API_URL}/categories`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(categoryData)
                });
            }

            const result = await response.json();

            if (!result.success) {
                throw new Error(result.error);
            }

            showNotification(
                isEditCategoryMode ? 'Категорію оновлено успішно!' : 'Категорію додано успішно!',
                'success'
            );

            closeCategoryModal();
            loadCategories(); // Перезавантажуємо список

        } catch (err) {
            console.error('Помилка збереження категорії:', err);
            showNotification('Помилка збереження категорії: ' + err.message, 'error');
        }
    });
}

// =====================================================
// СТВОРЕННЯ/ОНОВЛЕННЯ КОРИСТУВАЧА
// =====================================================
if (userForm) {
    userForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const roleId = parseInt(document.getElementById('userRole').value);

        try {
            const response = await fetch(`${API_URL}/users/${editUserId}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({ role_id: roleId })
            });

            const result = await response.json();

            if (!result.success) {
                throw new Error(result.error);
            }

            showNotification('Роль користувача оновлено успішно!', 'success');

            closeUserModal();
            loadUsers(); // Перезавантажуємо список

        } catch (err) {
            console.error('Помилка оновлення ролі користувача:', err);
            showNotification('Помилка оновлення ролі: ' + err.message, 'error');
        }
    });
}

// =====================================================
// РЕДАГУВАННЯ РЕЦЕПТУ
// =====================================================
async function editRecipe(id) {
    try {
        isEditMode = true;
        editRecipeId = id;
        modalTitle.textContent = 'Редагувати рецепт';
        
        const response = await fetch(`${API_URL}/recipes/${id}`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error);
        }
        
        const recipe = result.data;
        
        // Завантажуємо категорії
        await loadCategoriesForModal();
        
        // Заповнюємо форму
        document.getElementById('recipeName').value = recipe.title;
        document.getElementById('recipeDescription').value = recipe.description || '';
        document.getElementById('recipeTime').value = recipe.cooking_time;
        document.getElementById('recipeCategory').value = recipe.category_id;
        document.getElementById('recipeIngredients').value = recipe.instructions;
        
        modal.classList.add('active');
        
    } catch (err) {
        console.error('Помилка завантаження рецепту:', err);
        showNotification('Помилка завантаження рецепту', 'error');
    }
}

// =====================================================
// ВИДАЛЕННЯ РЕЦЕПТУ
// =====================================================
async function deleteRecipe(id) {
    if (!confirm('Ви впевнені, що хочете видалити цей рецепт?')) {
        return;
    }

    try {
          const response = await fetch(`${API_URL}/recipes/${id}`, {
              method: 'DELETE',
              headers: getAuthHeaders(false)
          });

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error);
        }

        showNotification('Рецепт видалено успішно', 'success');
        loadRecipes(); // Перезавантажуємо список

    } catch (err) {
        console.error('Помилка видалення рецепту:', err);
        showNotification('Помилка видалення: ' + err.message, 'error');
    }
}

// =====================================================
// РЕДАГУВАННЯ КАТЕГОРІЇ
// =====================================================
async function editCategory(id) {
    try {
        isEditCategoryMode = true;
        editCategoryId = id;
        categoryModalTitle.textContent = 'Редагувати категорію';

        const response = await fetch(`${API_URL}/categories`);
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error);
        }

        const category = result.data.find(cat => cat.category_id == id);
        if (!category) {
            throw new Error('Категорію не знайдено');
        }

        // Заповнюємо форму
        document.getElementById('categoryName').value = category.category_name;
        document.getElementById('categoryIcon').value = category.icon || '📁';

        categoryModal.classList.add('active');

    } catch (err) {
        console.error('Помилка завантаження категорії:', err);
        showNotification('Помилка завантаження категорії', 'error');
    }
}

// =====================================================
// ВИДАЛЕННЯ КАТЕГОРІЇ
// =====================================================
async function deleteCategory(id) {
    if (!confirm('Ви впевнені, що хочете видалити цю категорію?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/categories/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(false)
        });

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error);
        }

        showNotification('Категорію видалено успішно', 'success');
        loadCategories(); // Перезавантажуємо список

    } catch (err) {
        console.error('Помилка видалення категорії:', err);
        showNotification('Помилка видалення: ' + err.message, 'error');
    }
}

// =====================================================
// РЕДАГУВАННЯ КОРИСТУВАЧА
// =====================================================
async function editUser(id) {
    try {
        editUserId = id;
        userModalTitle.textContent = 'Змінити роль користувача';

        const response = await fetch(`${API_URL}/users/${id}`);
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error);
        }

        const user = result.data;

        // Заповнюємо форму
        document.getElementById('userName').value = `${user.first_name} ${user.last_name}`;
        document.getElementById('userEmail').value = user.email;

        // Визначаємо поточну роль
        const currentRole = user.roles?.includes('admin') ? 1 : 2;
        document.getElementById('userRole').value = currentRole;

        userModal.classList.add('active');

    } catch (err) {
        console.error('Помилка завантаження користувача:', err);
        showNotification('Помилка завантаження користувача', 'error');
    }
}

// =====================================================
// ВИДАЛЕННЯ КОРИСТУВАЧА
// =====================================================
async function deleteUser(id) {
    if (!confirm('Ви впевнені, що хочете видалити цього користувача?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/users/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(false)
        });

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error);
        }

        showNotification('Користувача видалено успішно', 'success');
        loadUsers(); // Перезавантажуємо список

    } catch (err) {
        console.error('Помилка видалення користувача:', err);
        showNotification('Помилка видалення: ' + err.message, 'error');
    }
}

// =====================================================
// ВИХІД
// =====================================================
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        if (confirm('Ви впевнені, що хочете вийти з адмін-панелі?')) {
            localStorage.removeItem('currentUser');
            showNotification('Вихід виконано успішно');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        }
    });
}

// =====================================================
// ФУНКЦІЯ СПОВІЩЕНЬ
// =====================================================
function showNotification(message, type = 'success') {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = 'notification';
    
    const bgColors = {
        'success': '#10b981',
        'error': '#ef4444',
        'info': '#3b82f6',
        'warning': '#f59e0b'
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
        max-width: 400px;
    `;
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Робимо функції глобальними
window.editRecipe = editRecipe;
window.deleteRecipe = deleteRecipe;
window.editCategory = editCategory;
window.deleteCategory = deleteCategory;
window.editUser = editUser;
window.deleteUser = deleteUser;
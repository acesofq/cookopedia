// =====================================================
// COOKOPEDIA BACKEND SERVER
// Node.js + Express + MS SQL Server
// =====================================================

const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ===== MIDDLEWARE =====
app.use(cors()); // Дозволяє запити з фронтенду
app.use(express.json()); // Парсить JSON у запитах
app.use(express.urlencoded({ extended: true }));

// ===== MIDDLEWARE АВТОРИЗАЦІЇ =====
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, error: 'Токен не надано' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ success: false, error: 'Невірний токен' });
        }
        req.user = user;
        next();
    });
};

// ===== РОЗДАЧА СТАТИЧНИХ ФАЙЛІВ =====
// Шляхи на рівень вище (з cookopedia-backend до WEB)
app.use('/css', express.static(path.join(__dirname, '..', 'css')));
app.use('/js', express.static(path.join(__dirname, '..', 'js')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// =====================================================
// API ENDPOINTS - АДМІН СТАТИСТИКА
// =====================================================

// GET - Отримати статистику для адмін-панелі
app.get('/api/admin/statistics', authenticateToken, async (req, res) => {
    console.log('Admin statistics endpoint called');
    try {
        const user_id = req.user.user_id;

        // Перевіряємо, чи користувач є адміном
        const adminCheck = await pool.request()
            .input('user_id', sql.Int, user_id)
            .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

        if (adminCheck.recordset.length === 0) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав доступу до статистики'
            });
        }

        // Отримуємо загальну статистику
        const statsResult = await pool.request().query(`
            SELECT
                (SELECT COUNT(*) FROM Recipes) AS total_recipes,
                (SELECT COUNT(*) FROM Users) AS total_users,
                (SELECT COUNT(*) FROM Ratings) AS total_ratings,
                (SELECT COUNT(*) FROM Favorites) AS total_favorites
        `);

        const stats = statsResult.recordset[0];

        // Отримуємо популярні категорії з відсотками
        const categoriesResult = await pool.request().query(`
            SELECT TOP 4
                c.category_name,
                COUNT(r.recipe_id) AS recipe_count,
                ROUND(CAST(COUNT(r.recipe_id) AS FLOAT) /
                      (SELECT CAST(COUNT(*) AS FLOAT) FROM Recipes) * 100, 1) AS percentage
            FROM Categories c
            LEFT JOIN Recipes r ON c.category_id = r.category_id
            GROUP BY c.category_id, c.category_name
            HAVING COUNT(r.recipe_id) > 0
            ORDER BY recipe_count DESC
        `);

        const popularCategories = categoriesResult.recordset.map(cat => ({
            name: cat.category_name,
            percentage: cat.percentage
        }));

        res.json({
            success: true,
            data: {
                total_recipes: stats.total_recipes,
                total_users: stats.total_users,
                total_ratings: stats.total_ratings,
                total_favorites: stats.total_favorites,
                popular_categories: popularCategories
            }
        });
    } catch (err) {
        console.error('Помилка отримання статистики:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// Головна сторінка
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'html', 'index.html'));
});

// Інші HTML сторінки
app.get('/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'html', 'index.html'));
});

app.get('/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'html', 'login.html'));
});

app.get('/profile.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'html', 'profile.html'));
});

app.get('/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'html', 'admin.html'));
});

app.get('/recipe.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'html', 'recipe.html'));
});

app.get('/register.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'html', 'register.html'));
});

// ===== КОНФІГУРАЦІЯ БАЗИ ДАНИХ =====
const dbConfig = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'YourPassword',
    server: process.env.DB_SERVER || 'localhost', 
    database: process.env.DB_NAME || 'Cookopedia',
    options: {
        encrypt: true,
        trustServerCertificate: true
    }
};

// ===== ПІДКЛЮЧЕННЯ ДО БД =====
let pool;

// Допоміжна функція для валідації ID
function validateId(id, paramName = 'id') {
    if (!id) {
        throw new Error(`${paramName} обов'язковий`);
    }
    const parsedId = parseInt(id);
    if (isNaN(parsedId) || parsedId <= 0) {
        throw new Error(`Невірний ${paramName}`);
    }
    return parsedId;
}

async function connectDB() {
    try {
        // Спробуємо використати ConnectionPool (для версій 7+)
        try {
            pool = new sql.ConnectionPool(dbConfig);
            pool.on('error', err => {
                console.error('❌ Помилка пулу підключень:', err);
            });
            await pool.connect();
            console.log('✅ Підключено до MS SQL Server (ConnectionPool)');
        } catch (poolErr) {
            // Якщо ConnectionPool не працює, використовуємо старий спосіб
            console.log('⚠️ Спробуємо старий спосіб підключення...');
            pool = await sql.connect(dbConfig);
            console.log('✅ Підключено до MS SQL Server (legacy)');
        }
    } catch (err) {
        console.error('❌ Помилка підключення до БД:', err);
        console.error('Деталі:', {
            message: err.message,
            code: err.code,
            number: err.number
        });
        process.exit(1);
    }
}

// =====================================================
// API ENDPOINTS - РЕЦЕПТИ
// =====================================================

// GET - Пошук рецептів
app.get('/api/recipes/search', async (req, res) => {
    try {
        // Перевірка підключення до БД
        if (!pool) {
            console.error('Помилка: БД не підключена');
            return res.status(500).json({
                success: false,
                error: 'База даних не підключена'
            });
        }

        const { query } = req.query;
        
        if (!query || query.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Параметр пошуку обов\'язковий'
            });
        }
        
        const searchTerm = `%${query.trim()}%`;
        
        const result = await pool.request()
            .input('query', sql.NVarChar, searchTerm)
            .query(`
                SELECT
                    r.recipe_id,
                    r.title,
                    r.description,
                    r.cooking_time,
                    r.image_url,
                    c.category_name,
                    ISNULL((SELECT AVG(CAST(rating AS FLOAT)) FROM Ratings WHERE recipe_id = r.recipe_id), 0) AS average_rating
                FROM Recipes r
                INNER JOIN Categories c ON r.category_id = c.category_id
                WHERE (r.title LIKE @query
                   OR r.description LIKE @query
                   OR r.instructions LIKE @query)
                ORDER BY r.created_at DESC
            `);
        
        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка пошуку рецептів:', err);
        console.error('Деталі помилки:', {
            message: err.message,
            code: err.code,
            number: err.number,
            originalError: err.originalError
        });
        res.status(500).json({
            success: false,
            error: 'Помилка сервера',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// GET - Пошук рецептів за інгредієнтами
// Підтримує пошук за ID або назвами інгредієнтів
// Параметри:
//   - ingredients: рядок з ID або назвами інгредієнтів через кому (наприклад: "1,2,3" або "молоко,яйця,борошно")
//   - mode: "all" (всі інгредієнти повинні бути) або "any" (хотя б один) - за замовчуванням "any"
//   - search_by: "id" або "name" - за замовчуванням "id"
app.get('/api/recipes/search/ingredients', async (req, res) => {
    try {
        const { ingredients, mode = 'any', search_by = 'id' } = req.query;

        if (!ingredients) {
            return res.status(400).json({
                success: false,
                error: 'Список інгредієнтів обов\'язковий'
            });
        }

        const ingredientList = ingredients.split(',').map(item => item.trim()).filter(item => item.length > 0);
        
        if (ingredientList.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Список інгредієнтів не може бути порожнім'
            });
        }

        const request = pool.request();
        let ingredientIds = [];

        // Якщо пошук за назвами, спочатку знаходимо ID інгредієнтів
        if (search_by === 'name') {
            // Створюємо умову для пошуку за назвами (частинне співпадіння)
            const nameConditions = [];
            ingredientList.forEach((name, index) => {
                const paramName = `name${index}`;
                request.input(paramName, sql.NVarChar, `%${name}%`);
                nameConditions.push(`i.ingredient_name LIKE @${paramName}`);
            });

            const nameQuery = `
                SELECT DISTINCT ingredient_id
                FROM Ingredients i
                WHERE ${nameConditions.join(' OR ')}
            `;

            const nameResult = await request.query(nameQuery);
            ingredientIds = nameResult.recordset.map(row => row.ingredient_id);

            if (ingredientIds.length === 0) {
                return res.json({
                    success: true,
                    count: 0,
                    data: [],
                    message: 'Інгредієнти не знайдені'
                });
            }

            // Очищаємо параметри для нового запиту
            request.parameters = {};
        } else {
            // Пошук за ID
            ingredientIds = ingredientList.map(id => {
                const parsed = parseInt(id);
                if (isNaN(parsed)) {
                    throw new Error(`Невірний ID інгредієнта: ${id}`);
                }
                return parsed;
            });
        }

        // Додаємо параметри для кожного ID інгредієнта
        ingredientIds.forEach((id, index) => {
            request.input(`id${index}`, sql.Int, id);
        });

        // Формуємо SQL запит залежно від режиму пошуку
        let havingClause = '';
        if (mode === 'all') {
            // Всі інгредієнти повинні бути в рецепті
            havingClause = `HAVING COUNT(DISTINCT ri.ingredient_id) = ${ingredientIds.length}`;
        } else {
            // Хотя б один інгредієнт повинен бути
            havingClause = `HAVING COUNT(DISTINCT ri.ingredient_id) >= 1`;
        }

        const result = await request.query(`
            SELECT
                r.recipe_id,
                r.title,
                r.description,
                r.cooking_time,
                r.image_url,
                r.created_at,
                c.category_name,
                (SELECT AVG(CAST(rating AS FLOAT)) FROM Ratings WHERE recipe_id = r.recipe_id) AS average_rating,
                COUNT(DISTINCT ri.ingredient_id) AS matching_ingredients,
                (SELECT COUNT(*) FROM RecipeIngredients WHERE recipe_id = r.recipe_id) AS total_ingredients
            FROM Recipes r
            INNER JOIN Categories c ON r.category_id = c.category_id
            INNER JOIN RecipeIngredients ri ON r.recipe_id = ri.recipe_id
            WHERE ri.ingredient_id IN (${ingredientIds.map((_, i) => `@id${i}`).join(',')})
            GROUP BY r.recipe_id, r.title, r.description, r.cooking_time, r.image_url, r.created_at, c.category_name
            ${havingClause}
            ORDER BY matching_ingredients DESC, r.created_at DESC
        `);

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset,
            search_params: {
                ingredients: ingredientList,
                mode: mode,
                search_by: search_by,
                ingredient_ids: ingredientIds
            }
        });
    } catch (err) {
        console.error('Помилка пошуку за інгредієнтами:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера',
            details: err.message
        });
    }
});

// GET - Отримати рецепт за ID
app.get('/api/recipes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // Валідація ID
        let recipeId;
        try {
            recipeId = validateId(id, 'ID рецепту');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        
        const result = await pool.request()
            .input('id', sql.Int, recipeId)
            .query(`
                SELECT
                    r.*,
                    c.category_name,
                    CONCAT(u.first_name, ' ', u.last_name) AS author,
                    u.email AS author_email,
                    ISNULL((SELECT AVG(CAST(rating AS FLOAT)) FROM Ratings WHERE recipe_id = r.recipe_id), 0) AS average_rating
                FROM Recipes r
                INNER JOIN Categories c ON r.category_id = c.category_id
                INNER JOIN Users u ON r.author_id = u.user_id
                WHERE r.recipe_id = @id
            `);
        
        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }
        
        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Помилка отримання рецепту:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});



// GET - Отримати всі рецепти
app.get('/api/recipes', async (req, res) => {
    try {
        const { category, limit, offset } = req.query;

        let query = `
            SELECT
                r.recipe_id,
                r.title,
                r.description,
                r.instructions,
                r.cooking_time,
                r.servings,
                r.image_url,
                r.created_at,
                r.updated_at,
                c.category_id,
                c.category_name,
                CONCAT(u.first_name, ' ', u.last_name) AS author,
                (SELECT AVG(CAST(rating AS FLOAT)) FROM Ratings WHERE recipe_id = r.recipe_id) AS average_rating
            FROM Recipes r
            INNER JOIN Categories c ON r.category_id = c.category_id
            INNER JOIN Users u ON r.author_id = u.user_id
        `;

        const conditions = [];
        const request = pool.request();

        if (category) {
            conditions.push('c.category_id = @category');
            request.input('category', sql.Int, category);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY r.created_at DESC';

        if (limit) {
            query += ' OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY';
            request.input('offset', sql.Int, offset || 0);
            request.input('limit', sql.Int, limit);
        }

        const result = await request.query(query);

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка отримання рецептів:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});



// POST - Створити новий рецепт
app.post('/api/recipes', async (req, res) => {
    try {
        const { title, description, instructions, cooking_time, servings, category_id, author_id } = req.body;
        
        if (!title || !instructions || !cooking_time || !category_id || !author_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'Не всі обов\'язкові поля заповнені' 
            });
        }
        
        const result = await pool.request()
            .input('title', sql.NVarChar, title)
            .input('description', sql.NVarChar, description)
            .input('instructions', sql.NVarChar, instructions)
            .input('cooking_time', sql.Int, cooking_time)
            .input('servings', sql.Int, servings)
            .input('category_id', sql.Int, category_id)
            .input('author_id', sql.Int, author_id)
            .query(`
                INSERT INTO Recipes (title, description, instructions, cooking_time, servings, category_id, author_id)
                OUTPUT INSERTED.recipe_id
                VALUES (@title, @description, @instructions, @cooking_time, @servings, @category_id, @author_id)
            `);
        
        res.status(201).json({
            success: true,
            message: 'Рецепт створено успішно',
            recipe_id: result.recordset[0].recipe_id
        });
    } catch (err) {
        console.error('Помилка створення рецепту:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Помилка сервера' 
        });
    }
});

// PUT - Оновити рецепт
app.put('/api/recipes/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let recipeId;
        try {
            recipeId = validateId(id, 'ID рецепту');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        const { title, description, instructions, cooking_time, servings, category_id, image_url } = req.body;
        const user_id = req.user.user_id;

        // Перевіряємо, чи є користувач автором рецепту або адміном
        const checkResult = await pool.request()
            .input('id', sql.Int, recipeId)
            .input('user_id', sql.Int, user_id)
            .query(`
                SELECT r.author_id, STRING_AGG(ro.role_name, ',') AS user_roles
                FROM Recipes r
                LEFT JOIN UserRoles ur ON ur.user_id = @user_id
                LEFT JOIN Roles ro ON ur.role_id = ro.role_id
                WHERE r.recipe_id = @id
                GROUP BY r.author_id
            `);

        if (checkResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        const recipe = checkResult.recordset[0];
        const isAuthor = recipe.author_id === user_id;
        const isAdmin = recipe.user_roles && recipe.user_roles.includes('admin'); // Припускаємо, що 'admin' - це назва ролі адміна

        if (!isAuthor && !isAdmin) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав на редагування цього рецепту'
            });
        }

        const result = await pool.request()
            .input('id', sql.Int, recipeId)
            .input('title', sql.NVarChar, title)
            .input('description', sql.NVarChar, description)
            .input('instructions', sql.NVarChar, instructions)
            .input('cooking_time', sql.Int, cooking_time)
            .input('servings', sql.Int, servings)
            .input('category_id', sql.Int, category_id)
            .input('image_url', sql.NVarChar, image_url)
            .query(`
                UPDATE Recipes
                SET title = @title,
                    description = @description,
                    instructions = @instructions,
                    cooking_time = @cooking_time,
                    servings = @servings,
                    category_id = @category_id,
                    image_url = @image_url,
                    updated_at = GETDATE()
                WHERE recipe_id = @id
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        res.json({
            success: true,
            message: 'Рецепт оновлено успішно'
        });
    } catch (err) {
        console.error('Помилка оновлення рецепту:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// DELETE - Видалити рецепт
app.delete('/api/recipes/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let recipeId;
        try {
            recipeId = validateId(id, 'ID рецепту');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        const user_id = req.user.user_id;

        // Перевіряємо, чи є користувач автором рецепту або адміном
        const checkResult = await pool.request()
            .input('id', sql.Int, recipeId)
            .input('user_id', sql.Int, user_id)
            .query(`
                SELECT r.author_id, STRING_AGG(ro.role_name, ',') AS user_roles
                FROM Recipes r
                LEFT JOIN UserRoles ur ON ur.user_id = @user_id
                LEFT JOIN Roles ro ON ur.role_id = ro.role_id
                WHERE r.recipe_id = @id
                GROUP BY r.author_id
            `);

        if (checkResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        const recipe = checkResult.recordset[0];
        const isAuthor = recipe.author_id === user_id;
        const isAdmin = recipe.user_roles && recipe.user_roles.includes('admin'); // Припускаємо, що 'admin' - це назва ролі адміна

        if (!isAuthor && !isAdmin) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав на видалення цього рецепту'
            });
        }

        const result = await pool.request()
            .input('id', sql.Int, recipeId)
            .query('DELETE FROM Recipes WHERE recipe_id = @id');

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        res.json({
            success: true,
            message: 'Рецепт видалено успішно'
        });
    } catch (err) {
        console.error('Помилка видалення рецепту:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// =====================================================
// API ENDPOINTS - ІНГРЕДІЄНТИ
// =====================================================

// GET - Отримати всі інгредієнти
app.get('/api/ingredients', async (req, res) => {
    try {
        const result = await pool.request().query(`
            SELECT
                ingredient_id,
                ingredient_name AS name,
                created_at
            FROM Ingredients
            ORDER BY ingredient_name
        `);

        res.json({
            success: true,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка отримання інгредієнтів:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// GET - Пошук інгредієнтів за назвою (для автодоповнення)
app.get('/api/ingredients/search', async (req, res) => {
    try {
        const { query, limit = 20 } = req.query;

        if (!query || query.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Параметр пошуку обов\'язковий'
            });
        }

        const result = await pool.request()
            .input('query', sql.NVarChar, `%${query.trim()}%`)
            .input('limit', sql.Int, parseInt(limit))
            .query(`
                SELECT TOP (@limit)
                    ingredient_id,
                    ingredient_name AS name
                FROM Ingredients
                WHERE ingredient_name LIKE @query
                ORDER BY ingredient_name
            `);

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка пошуку інгредієнтів:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// POST - Створити новий інгредієнт
app.post('/api/ingredients', authenticateToken, async (req, res) => {
    try {
        const { name, unit } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                error: 'Назва інгредієнта обов\'язкова'
            });
        }

        // Перевіряємо, чи інгредієнт вже існує
        const existingIngredient = await pool.request()
            .input('name', sql.NVarChar, name)
            .query('SELECT ingredient_id FROM Ingredients WHERE ingredient_name = @name');

        if (existingIngredient.recordset.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Такий інгредієнт вже існує'
            });
        }

        const result = await pool.request()
            .input('name', sql.NVarChar, name)
            .query(`
                INSERT INTO Ingredients (ingredient_name)
                OUTPUT INSERTED.ingredient_id
                VALUES (@name)
            `);

        res.status(201).json({
            success: true,
            message: 'Інредієнт створено успішно',
            ingredient_id: result.recordset[0].ingredient_id
        });
    } catch (err) {
        console.error('Помилка створення інгредієнта:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// =====================================================
// API ENDPOINTS - ІНГРЕДІЄНТИ РЕЦЕПТІВ
// =====================================================

// GET - Отримати інгредієнти для рецепту
app.get('/api/recipes/:id/ingredients', async (req, res) => {
    try {
        // Перевірка підключення до БД
        if (!pool) {
            console.error('Помилка: БД не підключена');
            return res.status(500).json({
                success: false,
                error: 'База даних не підключена'
            });
        }

        const { id } = req.params;
        let recipeId;
        try {
            recipeId = validateId(id, 'ID рецепту');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }

        console.log(`Запит інгредієнтів для рецепту ID: ${recipeId}`);

        const result = await pool.request()
            .input('id', sql.Int, recipeId)
            .query(`
                SELECT
                    ri.quantity,
                    i.ingredient_name AS name,
                    i.ingredient_id
                FROM RecipeIngredients ri
                INNER JOIN Ingredients i ON ri.ingredient_id = i.ingredient_id
                WHERE ri.recipe_id = @id
                ORDER BY i.ingredient_name
            `);

        console.log(`Отримано інгредієнтів для рецепту ${recipeId}:`, result.recordset.length);
        if (result.recordset.length > 0) {
            console.log('Дані інгредієнтів:', result.recordset);
        }

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка отримання інгредієнтів рецепту:', err);
        console.error('Деталі помилки:', {
            message: err.message,
            code: err.code,
            number: err.number,
            originalError: err.originalError
        });
        res.status(500).json({
            success: false,
            error: 'Помилка сервера',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// POST - Додати інгредієнти до рецепту
app.post('/api/recipes/:id/ingredients', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let recipeId;
        try {
            recipeId = validateId(id, 'ID рецепту');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        const { ingredients } = req.body; // Масив об'єктів { ingredient_id, quantity }
        const user_id = req.user.user_id;

        if (!ingredients || !Array.isArray(ingredients)) {
            return res.status(400).json({
                success: false,
                error: 'Масив інгредієнтів обов\'язковий'
            });
        }

        // Перевіряємо, чи є користувач автором рецепту або адміном
        const checkResult = await pool.request()
            .input('id', sql.Int, recipeId)
            .input('user_id', sql.Int, user_id)
            .query(`
                SELECT r.author_id, STRING_AGG(ro.role_name, ',') AS user_roles
                FROM Recipes r
                LEFT JOIN UserRoles ur ON ur.user_id = @user_id
                LEFT JOIN Roles ro ON ur.role_id = ro.role_id
                WHERE r.recipe_id = @id
                GROUP BY r.author_id
            `);

        if (checkResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        const recipe = checkResult.recordset[0];
        const isAuthor = recipe.author_id === user_id;
        const isAdmin = recipe.user_roles && recipe.user_roles.includes('admin');

        if (!isAuthor && !isAdmin) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав на редагування цього рецепту'
            });
        }

        // Видаляємо існуючі інгредієнти
        await pool.request()
            .input('id', sql.Int, recipeId)
            .query('DELETE FROM RecipeIngredients WHERE recipe_id = @id');

        // Додаємо нові інгредієнти
        for (const ingredient of ingredients) {
            await pool.request()
                .input('recipe_id', sql.Int, recipeId)
                .input('ingredient_id', sql.Int, ingredient.ingredient_id)
                .input('quantity', sql.NVarChar, ingredient.quantity)
                .query(`
                    INSERT INTO RecipeIngredients (recipe_id, ingredient_id, quantity)
                    VALUES (@recipe_id, @ingredient_id, @quantity)
                `);
        }

        res.json({
            success: true,
            message: 'Інредієнти оновлено успішно'
        });
    } catch (err) {
        console.error('Помилка додавання інгредієнтів:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});


// =====================================================
// API ENDPOINTS - КАТЕГОРІЇ
// =====================================================

app.get('/api/categories', async (req, res) => {
    try {
        const result = await pool.request().query(`
            SELECT
                c.category_id,
                c.category_name,
                c.icon,
                COUNT(r.recipe_id) AS recipes_count
            FROM Categories c
            LEFT JOIN Recipes r ON c.category_id = r.category_id
            GROUP BY c.category_id, c.category_name, c.icon
            ORDER BY c.category_name
        `);

        res.json({
            success: true,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка отримання категорій:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// POST - Створити нову категорію
app.post('/api/categories', authenticateToken, async (req, res) => {
    try {
        const { category_name, icon } = req.body;

        if (!category_name) {
            return res.status(400).json({
                success: false,
                error: 'Назва категорії обов\'язкова'
            });
        }

        // Перевіряємо, чи категорія вже існує
        const existingCategory = await pool.request()
            .input('category_name', sql.NVarChar, category_name)
            .query('SELECT category_id FROM Categories WHERE category_name = @category_name');

        if (existingCategory.recordset.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Категорія з такою назвою вже існує'
            });
        }

        const result = await pool.request()
            .input('category_name', sql.NVarChar, category_name)
            .input('icon', sql.NVarChar, icon || '📁')
            .query(`
                INSERT INTO Categories (category_name, icon)
                OUTPUT INSERTED.category_id
                VALUES (@category_name, @icon)
            `);

        res.status(201).json({
            success: true,
            message: 'Категорію створено успішно',
            category_id: result.recordset[0].category_id
        });
    } catch (err) {
        console.error('Помилка створення категорії:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// PUT - Оновити категорію
app.put('/api/categories/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let categoryId;
        try {
            categoryId = validateId(id, 'ID категорії');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        const user_id = req.user.user_id;

        // Перевіряємо, чи користувач є адміном
        const adminCheck = await pool.request()
            .input('user_id', sql.Int, user_id)
            .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

        if (adminCheck.recordset.length === 0) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав на редагування категорій'
            });
        }

        const { category_name, icon } = req.body;

        if (!category_name) {
            return res.status(400).json({
                success: false,
                error: 'Назва категорії обов\'язкова'
            });
        }

        // Перевіряємо, чи категорія існує
        const existingCategory = await pool.request()
            .input('id', sql.Int, categoryId)
            .query('SELECT category_id FROM Categories WHERE category_id = @id');

        if (existingCategory.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Категорію не знайдено'
            });
        }

        // Перевіряємо, чи нова назва не конфліктує з існуючими
        const nameCheck = await pool.request()
            .input('category_name', sql.NVarChar, category_name)
            .input('id', sql.Int, categoryId)
            .query('SELECT category_id FROM Categories WHERE category_name = @category_name AND category_id != @id');

        if (nameCheck.recordset.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Категорія з такою назвою вже існує'
            });
        }

        const result = await pool.request()
            .input('id', sql.Int, categoryId)
            .input('category_name', sql.NVarChar, category_name)
            .input('icon', sql.NVarChar, icon || '📁')
            .query(`
                UPDATE Categories
                SET category_name = @category_name, icon = @icon
                WHERE category_id = @id
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                success: false,
                error: 'Категорію не знайдено'
            });
        }

        res.json({
            success: true,
            message: 'Категорію оновлено успішно'
        });
    } catch (err) {
        console.error('Помилка оновлення категорії:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// DELETE - Видалити категорію
app.delete('/api/categories/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let categoryId;
        try {
            categoryId = validateId(id, 'ID категорії');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        const user_id = req.user.user_id;

        // Перевіряємо, чи користувач є адміном
        const adminCheck = await pool.request()
            .input('user_id', sql.Int, user_id)
            .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

        if (adminCheck.recordset.length === 0) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав на видалення категорій'
            });
        }

        // Перевіряємо, чи категорія існує
        const existingCategory = await pool.request()
            .input('id', sql.Int, categoryId)
            .query('SELECT category_id FROM Categories WHERE category_id = @id');

        if (existingCategory.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Категорію не знайдено'
            });
        }

        // Перевіряємо, чи є рецепти в цій категорії
        const recipesCheck = await pool.request()
            .input('id', sql.Int, categoryId)
            .query('SELECT COUNT(*) as count FROM Recipes WHERE category_id = @id');

        if (recipesCheck.recordset[0].count > 0) {
            return res.status(409).json({
                success: false,
                error: 'Неможливо видалити категорію, яка містить рецепти'
            });
        }

        const result = await pool.request()
            .input('id', sql.Int, categoryId)
            .query('DELETE FROM Categories WHERE category_id = @id');

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                success: false,
                error: 'Категорію не знайдено'
            });
        }

        res.json({
            success: true,
            message: 'Категорію видалено успішно'
        });
    } catch (err) {
        console.error('Помилка видалення категорії:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// =====================================================
// API ENDPOINTS - КОРИСТУВАЧІ
// =====================================================

app.get('/api/users', async (req, res) => {
    try {
        const result = await pool.request().query(`
            SELECT 
                u.user_id,
                u.first_name,
                u.last_name,
                u.email,
                u.created_at,
                STRING_AGG(r.role_name, ', ') AS roles
            FROM Users u
            LEFT JOIN UserRoles ur ON u.user_id = ur.user_id
            LEFT JOIN Roles r ON ur.role_id = r.role_id
            GROUP BY u.user_id, u.first_name, u.last_name, u.email, u.created_at
            ORDER BY u.created_at DESC
        `);
        
        res.json({
            success: true,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка отримання користувачів:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Помилка сервера' 
        });
    }
});

// GET - Отримати користувача за ID
app.get('/api/users/:id', async (req, res) => {
    try {
        const { id } = req.params;
        let userId;
        try {
            userId = validateId(id, 'ID користувача');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }

        const result = await pool.request()
            .input('id', sql.Int, userId)
            .query(`
                SELECT
                    u.user_id,
                    u.first_name,
                    u.last_name,
                    u.email,
                    u.bio,
                    u.created_at
                FROM Users u
                WHERE u.user_id = @id
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Користувача не знайдено'
            });
        }

        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Помилка отримання користувача:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// OPTIONS - Обробка preflight для DELETE
app.options('/api/users/:id', cors());

// DELETE - Видалити користувача
app.delete('/api/users/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let userId;
        try {
            userId = validateId(id, 'ID користувача');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        const user_id = req.user.user_id;

        // Перевіряємо, чи користувач є адміном
        const adminCheck = await pool.request()
            .input('user_id', sql.Int, user_id)
            .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

        if (adminCheck.recordset.length === 0) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав на видалення користувачів'
            });
        }

        // Перевіряємо, чи користувач існує
        const userCheck = await pool.request()
            .input('id', sql.Int, userId)
            .query('SELECT user_id FROM Users WHERE user_id = @id');

        if (userCheck.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Користувача не знайдено'
            });
        }

        // Видаляємо користувача (каскадне видалення обробить залежні записи)
        const result = await pool.request()
            .input('id', sql.Int, userId)
            .query('DELETE FROM Users WHERE user_id = @id');

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                success: false,
                error: 'Користувача не знайдено'
            });
        }

        res.json({
            success: true,
            message: 'Користувача видалено успішно'
        });
    } catch (err) {
        console.error('Помилка видалення користувача:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// PUT - Оновити користувача
app.put('/api/users/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let userId;
        try {
            userId = validateId(id, 'ID користувача');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        const { first_name, last_name, email, bio, role_id } = req.body;
        const user_id = req.user.user_id;

        // Перевіряємо, чи користувач оновлює свій власний профіль або є адміном
        if (userId !== user_id) {
            // Перевіряємо, чи є користувач адміном
            const adminCheck = await pool.request()
                .input('user_id', sql.Int, user_id)
                .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

            if (adminCheck.recordset.length === 0) {
                return res.status(403).json({
                    success: false,
                    error: 'Немає прав на редагування цього профілю'
                });
            }
        }

        // Перевірка наявності користувача з таким email (якщо email змінюється)
        const existingUser = await pool.request()
            .input('email', sql.NVarChar, email)
            .input('id', sql.Int, userId)
            .query('SELECT user_id FROM Users WHERE email = @email AND user_id != @id');

        if (existingUser.recordset.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Користувач з таким email вже існує'
            });
        }

        // Build dynamic UPDATE query for provided fields
        const updateFields = [];
        const request = pool.request().input('id', sql.Int, userId);

        if (first_name !== undefined) {
            updateFields.push('first_name = @first_name');
            request.input('first_name', sql.NVarChar, first_name);
        }
        if (last_name !== undefined) {
            updateFields.push('last_name = @last_name');
            request.input('last_name', sql.NVarChar, last_name);
        }
        if (email !== undefined) {
            updateFields.push('email = @email');
            request.input('email', sql.NVarChar, email);
        }
        if (bio !== undefined) {
            updateFields.push('bio = @bio');
            request.input('bio', sql.NVarChar(1000), bio);
        }

        let result;
        if (updateFields.length > 0) {
            const query = `
                UPDATE Users
                SET ${updateFields.join(', ')}
                WHERE user_id = @id
            `;
            result = await request.query(query);

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Користувача не знайдено'
                });
            }
        }

        // Якщо передано role_id, оновлюємо роль (тільки для адмінів)
        if (role_id !== undefined) {
            const adminCheck = await pool.request()
                .input('user_id', sql.Int, user_id)
                .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

            if (adminCheck.recordset.length === 0) {
                return res.status(403).json({
                    success: false,
                    error: 'Немає прав на зміну ролі'
                });
            }

            // Видаляємо існуючі ролі користувача
            await pool.request()
                .input('user_id', sql.Int, userId)
                .query('DELETE FROM UserRoles WHERE user_id = @user_id');

            // Додаємо нову роль
            await pool.request()
                .input('user_id', sql.Int, userId)
                .input('role_id', sql.Int, role_id)
                .query('INSERT INTO UserRoles (user_id, role_id) VALUES (@user_id, @role_id)');
        }

        res.json({
            success: true,
            message: 'Профіль оновлено успішно'
        });
    } catch (err) {
        console.error('Помилка оновлення користувача:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// =====================================================
// API ENDPOINTS - АВТОРИЗАЦІЯ
// =====================================================

// POST - Реєстрація користувача
app.post('/api/auth/register', async (req, res) => {
    try {
        const { first_name, last_name, email, password } = req.body;

        if (!first_name || !last_name || !email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Всі поля обов\'язкові'
            });
        }

        // Перевірка наявності користувача з таким email
        const existingUser = await pool.request()
            .input('email', sql.NVarChar, email)
            .query('SELECT user_id FROM Users WHERE email = @email');

        if (existingUser.recordset.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Користувач з таким email вже існує'
            });
        }

        // Хешування паролю
        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        // Створення користувача
        const result = await pool.request()
            .input('first_name', sql.NVarChar, first_name)
            .input('last_name', sql.NVarChar, last_name)
            .input('email', sql.NVarChar, email)
            .input('password_hash', sql.NVarChar, password_hash)
            .query(`
                INSERT INTO Users (first_name, last_name, email, password_hash)
                OUTPUT INSERTED.user_id
                VALUES (@first_name, @last_name, @email, @password_hash)
            `);

        // Призначення ролі користувача за замовчуванням (role_id = 2 для звичайного користувача)
        await pool.request()
            .input('user_id', sql.Int, result.recordset[0].user_id)
            .query('INSERT INTO UserRoles (user_id, role_id) VALUES (@user_id, 2)');

        // Створення JWT токену
        const token = jwt.sign(
            {
                user_id: result.recordset[0].user_id,
                email: email,
                first_name: first_name,
                last_name: last_name
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            success: true,
            message: 'Користувач зареєстрований успішно',
            data: {
                user_id: result.recordset[0].user_id,
                first_name,
                last_name,
                email,
                token
            }
        });
    } catch (err) {
        console.error('Помилка реєстрації:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// POST - Вхід користувача
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Email та пароль обов\'язкові'
            });
        }

        const result = await pool.request()
            .input('email', sql.NVarChar, email)
            .query(`
                SELECT
                    u.user_id,
                    u.first_name,
                    u.last_name,
                    u.email,
                    u.bio,
                    u.password_hash,
                    STRING_AGG(r.role_name, ', ') AS roles
                FROM Users u
                LEFT JOIN UserRoles ur ON u.user_id = ur.user_id
                LEFT JOIN Roles r ON ur.role_id = r.role_id
                WHERE u.email = @email
                GROUP BY u.user_id, u.first_name, u.last_name, u.email, u.bio, u.password_hash
            `);

        if (result.recordset.length === 0) {
            return res.status(401).json({
                success: false,
                error: 'Невірний email або пароль'
            });
        }

        const user = result.recordset[0];

        // Перевірка паролю
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                error: 'Невірний email або пароль'
            });
        }

        // Створення JWT токену
        const token = jwt.sign(
            {
                user_id: user.user_id,
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            data: {
                user_id: user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                roles: user.roles,
                token
            }
        });
    } catch (err) {
        console.error('Помилка авторизації:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// GET - Перевірка токену
app.get('/api/auth/verify', authenticateToken, async (req, res) => {
    try {
        const result = await pool.request()
            .input('user_id', sql.Int, req.user.user_id)
            .query(`
                SELECT
                    u.user_id,
                    u.first_name,
                    u.last_name,
                    u.email,
                    STRING_AGG(r.role_name, ', ') AS roles
                FROM Users u
                LEFT JOIN UserRoles ur ON u.user_id = ur.user_id
                LEFT JOIN Roles r ON ur.role_id = r.role_id
                WHERE u.user_id = @user_id
                GROUP BY u.user_id, u.first_name, u.last_name, u.email
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Користувач не знайдений'
            });
        }

        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Помилка перевірки токену:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// =====================================================
// API ENDPOINTS - ОБРАНЕ
// =====================================================

// GET - Отримати обране користувача
app.get('/api/favorites/user/:userId', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.user_id;

        // Перевіряємо, чи користувач запитує своє власне обране або є адміном
        if (parseInt(userId) !== currentUserId) {
            const adminCheck = await pool.request()
                .input('user_id', sql.Int, currentUserId)
                .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

            if (adminCheck.recordset.length === 0) {
                return res.status(403).json({
                    success: false,
                    error: 'Немає прав на перегляд цього списку обраного'
                });
            }
        }

        const result = await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                SELECT
                    r.recipe_id,
                    r.title,
                    r.cooking_time,
                    r.image_url,
                    (SELECT AVG(CAST(rating AS FLOAT)) FROM Ratings WHERE recipe_id = r.recipe_id) AS average_rating
                FROM Favorites f
                INNER JOIN Recipes r ON f.recipe_id = r.recipe_id
                WHERE f.user_id = @userId
                ORDER BY f.added_at DESC
            `);

        res.json({
            success: true,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка отримання обраного:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// POST - Додати до обраного
app.post('/api/favorites', authenticateToken, async (req, res) => {
    try {
        const { recipe_id } = req.body;
        const user_id = req.user.user_id;

        // Перевіряємо, чи рецепт існує
        const recipeCheck = await pool.request()
            .input('recipe_id', sql.Int, recipe_id)
            .query('SELECT recipe_id FROM Recipes WHERE recipe_id = @recipe_id');

        if (recipeCheck.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        // Перевіряємо, чи рецепт вже в обраному
        const favoriteCheck = await pool.request()
            .input('user_id', sql.Int, user_id)
            .input('recipe_id', sql.Int, recipe_id)
            .query('SELECT 1 FROM Favorites WHERE user_id = @user_id AND recipe_id = @recipe_id');

        if (favoriteCheck.recordset.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Рецепт вже в обраному'
            });
        }

        await pool.request()
            .input('user_id', sql.Int, user_id)
            .input('recipe_id', sql.Int, recipe_id)
            .query(`
                INSERT INTO Favorites (user_id, recipe_id)
                VALUES (@user_id, @recipe_id)
            `);

        res.json({
            success: true,
            message: 'Додано до обраного'
        });
    } catch (err) {
        console.error('Помилка додавання до обраного:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// DELETE - Видалити з обраного
app.delete('/api/favorites/:recipeId', authenticateToken, async (req, res) => {
    try {
        const { recipeId } = req.params;
        const user_id = req.user.user_id;

        const result = await pool.request()
            .input('user_id', sql.Int, user_id)
            .input('recipeId', sql.Int, recipeId)
            .query(`
                DELETE FROM Favorites
                WHERE user_id = @user_id AND recipe_id = @recipeId
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено в обраному'
            });
        }

        res.json({
            success: true,
            message: 'Видалено з обраного'
        });
    } catch (err) {
        console.error('Помилка видалення з обраного:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// GET - Статистика користувача
app.get('/api/users/:id/statistics', async (req, res) => {
    try {
        const { id } = req.params;
        let userId;
        try {
            userId = validateId(id, 'ID користувача');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }
        
        const result = await pool.request()
            .input('id', sql.Int, userId)
            .query(`
                SELECT 
                    (SELECT COUNT(*) FROM Favorites WHERE user_id = @id) AS favorites_count,
                    (SELECT COUNT(*) FROM ViewHistory WHERE user_id = @id) AS views_count,
                    (SELECT COUNT(*) FROM Ratings WHERE user_id = @id) AS ratings_count
            `);
        
        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Помилка отримання статистики:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Помилка сервера' 
        });
    }
});

// =====================================================
// API ENDPOINTS - КОМЕНТАРІ
// =====================================================


// GET - Отримати коментарі для рецепту
app.get('/api/recipes/:id/comments', async (req, res) => {
    try {
        const { id } = req.params;
        let recipeId;
        try {
            recipeId = validateId(id, 'ID рецепту');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }

        const result = await pool.request()
            .input('id', sql.Int, recipeId)
            .query(`
                SELECT
                    c.comment_id,
                    c.comment_text AS comment,
                    c.created_at,
                    c.updated_at,
                    u.first_name,
                    u.last_name,
                    u.user_id
                FROM Comments c
                INNER JOIN Users u ON c.user_id = u.user_id
                WHERE c.recipe_id = @id
                ORDER BY c.created_at DESC
            `);

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Помилка отримання коментарів:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// POST - Додати коментар до рецепту
app.post('/api/recipes/:id/comments', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let recipeId;
        try {
            recipeId = validateId(id, 'ID рецепту');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }

        const { comment } = req.body;
        const user_id = req.user.user_id;

        if (!comment || comment.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Коментар обов\'язковий'
            });
        }

        // Перевіряємо, чи рецепт існує
        const recipeCheck = await pool.request()
            .input('recipe_id', sql.Int, recipeId)
            .query('SELECT recipe_id FROM Recipes WHERE recipe_id = @recipe_id');

        if (recipeCheck.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        const result = await pool.request()
            .input('recipe_id', sql.Int, recipeId)
            .input('user_id', sql.Int, user_id)
            .input('comment_text', sql.NVarChar, comment.trim())
            .query(`
                INSERT INTO Comments (recipe_id, user_id, comment_text)
                OUTPUT INSERTED.comment_id, INSERTED.created_at
                VALUES (@recipe_id, @user_id, @comment_text)
            `);

        res.status(201).json({
            success: true,
            message: 'Коментар додано успішно',
            data: {
                comment_id: result.recordset[0].comment_id,
                created_at: result.recordset[0].created_at
            }
        });
    } catch (err) {
        console.error('Помилка додавання коментаря:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// PUT - Оновити коментар
app.put('/api/comments/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let commentId;
        try {
            commentId = validateId(id, 'ID коментаря');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }

        const { comment, rating } = req.body;
        const user_id = req.user.user_id;

        if (!comment || comment.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Коментар обов\'язковий'
            });
        }

        // Перевіряємо, чи коментар існує і належить користувачу
        const commentCheck = await pool.request()
            .input('comment_id', sql.Int, commentId)
            .input('user_id', sql.Int, user_id)
            .query('SELECT comment_id FROM Comments WHERE comment_id = @comment_id AND user_id = @user_id');

        if (commentCheck.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Коментар не знайдено або немає прав на редагування'
            });
        }

        await pool.request()
            .input('comment_id', sql.Int, commentId)
            .input('comment_text', sql.NVarChar, comment.trim())
            .query(`
                UPDATE Comments
                SET comment_text = @comment_text, updated_at = GETDATE()
                WHERE comment_id = @comment_id
            `);

        res.json({
            success: true,
            message: 'Коментар оновлено успішно'
        });
    } catch (err) {
        console.error('Помилка оновлення коментаря:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// DELETE - Видалити коментар
app.delete('/api/comments/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let commentId;
        try {
            commentId = validateId(id, 'ID коментаря');
        } catch (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError.message
            });
        }

        const user_id = req.user.user_id;

        // Перевіряємо, чи коментар існує і чи користувач є автором
        const commentCheck = await pool.request()
            .input('comment_id', sql.Int, commentId)
            .query('SELECT user_id FROM Comments WHERE comment_id = @comment_id');

        if (commentCheck.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Коментар не знайдено'
            });
        }

        const commentData = commentCheck.recordset[0];
        const isAuthor = commentData.user_id === user_id;

        // Перевіряємо, чи користувач є адміном
        const adminCheck = await pool.request()
            .input('user_id', sql.Int, user_id)
            .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

        const isAdmin = adminCheck.recordset.length > 0;

        if (!isAuthor && !isAdmin) {
            return res.status(403).json({
                success: false,
                error: 'Немає прав на видалення цього коментаря'
            });
        }

        await pool.request()
            .input('comment_id', sql.Int, commentId)
            .query('DELETE FROM Comments WHERE comment_id = @comment_id');

        res.json({
            success: true,
            message: 'Коментар видалено успішно'
        });
    } catch (err) {
        console.error('Помилка видалення коментаря:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// =====================================================
// API ENDPOINTS - РЕЙТИНГИ
// =====================================================

// POST - Додати або оновити рейтинг рецепту
app.post('/api/ratings', authenticateToken, async (req, res) => {
    try {
        const { recipe_id, rating } = req.body;
        const user_id = req.user.user_id;

        // Валідація вхідних даних
        if (!recipe_id || !rating) {
            return res.status(400).json({
                success: false,
                error: 'ID рецепту та рейтинг обов\'язкові'
            });
        }

        const parsedRating = parseInt(rating);
        if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
            return res.status(400).json({
                success: false,
                error: 'Рейтинг має бути від 1 до 5'
            });
        }

        // Перевіряємо, чи рецепт існує
        const recipeCheck = await pool.request()
            .input('recipe_id', sql.Int, recipe_id)
            .query('SELECT recipe_id FROM Recipes WHERE recipe_id = @recipe_id');

        if (recipeCheck.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Рецепт не знайдено'
            });
        }

        // Спробуємо оновити існуючий рейтинг або додати новий
        const result = await pool.request()
            .input('user_id', sql.Int, user_id)
            .input('recipe_id', sql.Int, recipe_id)
            .input('rating', sql.Int, parsedRating)
            .query(`
                MERGE Ratings AS target
                USING (SELECT @user_id AS user_id, @recipe_id AS recipe_id, @rating AS rating) AS source
                ON target.user_id = source.user_id AND target.recipe_id = source.recipe_id
                WHEN MATCHED THEN
                    UPDATE SET rating = source.rating, updated_at = GETDATE()
                WHEN NOT MATCHED THEN
                    INSERT (user_id, recipe_id, rating) VALUES (source.user_id, source.recipe_id, source.rating);
            `);

        res.json({
            success: true,
            message: 'Рейтинг збережено успішно'
        });
    } catch (err) {
        console.error('Помилка збереження рейтингу:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// GET - Отримати рейтинг користувача для рецепту
app.get('/api/ratings/user/:userId/recipe/:recipeId', authenticateToken, async (req, res) => {
    try {
        const { userId, recipeId } = req.params;
        const currentUserId = req.user.user_id;

        // Перевіряємо, чи користувач запитує свій власний рейтинг або є адміном
        if (parseInt(userId) !== currentUserId) {
            const adminCheck = await pool.request()
                .input('user_id', sql.Int, currentUserId)
                .query('SELECT role_id FROM UserRoles WHERE user_id = @user_id AND role_id = 1');

            if (adminCheck.recordset.length === 0) {
                return res.status(403).json({
                    success: false,
                    error: 'Немає прав на перегляд цього рейтингу'
                });
            }
        }

        const result = await pool.request()
            .input('user_id', sql.Int, userId)
            .input('recipe_id', sql.Int, recipeId)
            .query(`
                SELECT rating, created_at, updated_at
                FROM Ratings
                WHERE user_id = @user_id AND recipe_id = @recipe_id
            `);

        if (result.recordset.length === 0) {
            return res.json({
                success: true,
                data: null,
                message: 'Рейтинг не знайдено'
            });
        }

        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Помилка отримання рейтингу:', err);
        res.status(500).json({
            success: false,
            error: 'Помилка сервера'
        });
    }
});

// =====================================================
// ЗАПУСК СЕРВЕРА
// =====================================================

async function startServer() {
    await connectDB();

    console.log('Routes registered:');
    console.log('DELETE /api/users/:id - registered');

    app.listen(PORT, () => {
        console.log(`🚀 Сервер запущено на http://localhost:${PORT}`);
        console.log(`📚 Відкрийте http://localhost:${PORT} у браузері`);
    });
}

startServer();

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public'))); // ← путь к папке public

// 🔥 Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'PC Components Store API',
      version: '1.0.0',
      description: 'API для интернет-магазина комплектующих ПК',
      contact: {
        name: 'API Support',
        email: 'support@pcstore.com'
      }
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer'
        }
      }
    }
  },
  apis: [path.join(__dirname, 'server.js')]
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Подключение к базе данных
const dbPath = path.join(__dirname, 'database', 'pcstore.db');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Ошибка подключения к pcstore.db:', err);
    } else {
        console.log('✅ Подключение к pcstore.db установлено');
        initializeDatabase();
    }
});

// Инициализация таблиц
function initializeDatabase() {
    const tables = [
        `CREATE TABLE IF NOT EXISTS components (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price DECIMAL(10,2) NOT NULL,
            stock INTEGER NOT NULL DEFAULT 0,
            description TEXT,
            specs TEXT,
            image_url TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT NOT NULL,
            phone TEXT,
            address TEXT,
            registration_date DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS cart (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            component_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 1,
            added_date DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            total_amount DECIMAL(10,2) NOT NULL,
            status TEXT DEFAULT 'pending',
            order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            shipping_address TEXT
        )`,
        
        `CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            component_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            price DECIMAL(10,2) NOT NULL
        )`,
        
        `CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )`
    ];

    tables.forEach((sql, index) => {
        db.run(sql, (err) => {
            if (err) {
                console.error(`❌ Ошибка создания таблицы ${index + 1}:`, err);
            } else {
                console.log(`✅ Таблица ${index + 1} готова`);
            }
            
            if (index === tables.length - 1) {
                checkAndAddTestData();
            }
        });
    });
}

// Добавление тестовых данных
function checkAndAddTestData() {
    db.get('SELECT COUNT(*) as count FROM components', (err, result) => {
        if (err) return;
        
        if (result.count === 0) {
            console.log('💻 Добавляем тестовые компоненты ПК...');
            addTestComponents();
        } else {
            addAdminIfNeeded();
        }
    });
}

function addTestComponents() {
    const components = [
        ['Intel Core i9-13900K', 'Процессор', 58990, 15, 'Игровой процессор 24 ядра', 'LGA 1700, 5.8 GHz, 36 MB cache'],
        ['AMD Ryzen 9 7950X', 'Процессор', 54990, 12, 'Мощный процессор для работы и игр', 'AM5, 5.7 GHz, 16 ядер'],
        ['ASUS ROG Strix RTX 4090', 'Видеокарта', 189990, 8, 'Флагманская видеокарта', '24 GB GDDR6X, 384-bit'],
        ['Gigabyte RX 7900 XTX', 'Видеокарта', 89990, 10, 'Высокопроизводительная видеокарта', '24 GB GDDR6, 384-bit'],
        ['ASUS ROG Maximus Z790', 'Материнская плата', 45990, 20, 'Игровая материнская плата', 'LGA 1700, DDR5, Wi-Fi 6E'],
        ['Corsair Vengeance 32GB', 'Оперативная память', 12990, 50, 'Игровая оперативная память', 'DDR5 6000MHz, CL30'],
        ['Samsung 990 Pro 2TB', 'Накопитель', 15990, 40, 'Сверхбыстрый SSD', 'NVMe PCIe 4.0, 7450 MB/s'],
        ['Corsair RM1000x', 'Блок питания', 18990, 35, 'Модульный блок питания', '1000W, 80+ Gold'],
        ['NZXT Kraken Z73', 'Охлаждение', 15990, 45, 'Премиальная СВО', '360mm, LCD дисплей'],
        ['Lian Li O11 Dynamic', 'Корпус', 12990, 30, 'Популярный корпус', 'Mid-Tower, Tempered Glass']
    ];
    
    components.forEach(component => {
        db.run(
            'INSERT INTO components (name, category, price, stock, description, specs) VALUES (?, ?, ?, ?, ?, ?)',
            component
        );
    });
    
    addTestUsers();
}

function addTestUsers() {
    const users = [
        ['gamer123', 'gamer@mail.ru', 'password123', 'Алексей Иванов', '+7-999-123-45-67', 'Москва, ул. Геймеров, 15'],
        ['tech_pro', 'tech@mail.ru', 'password123', 'Мария Петрова', '+7-999-765-43-21', 'СПб, пр. Технический, 42']
    ];
    
    users.forEach(user => {
        db.run(
            'INSERT OR IGNORE INTO users (username, email, password, full_name, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
            user
        );
    });
    
    addAdminIfNeeded();
}

function addAdminIfNeeded() {
    db.run(
        'INSERT OR IGNORE INTO admins (username, password) VALUES (?, ?)',
        ['admin', 'admin123']
    );
    console.log('🎉 Магазин ПК готов к работе!');
    console.log(`📚 Swagger документация доступна по адресу: http://localhost:${PORT}/api-docs`);
}

// 📍 Маршруты

/**
 * @swagger
 * /:
 *   get:
 *     summary: Главная страница
 *     description: Возвращает HTML главной страницы магазина
 *     responses:
 *       200:
 *         description: HTML страница
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// 🖥️ Компоненты

/**
 * @swagger
 * /api/components:
 *   get:
 *     summary: Получить список компонентов
 *     description: Возвращает список компьютерных компонентов с возможностью фильтрации и сортировки
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Фильтр по категории
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Поиск по названию или описанию
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, price_asc, price_desc, name_asc, name_desc]
 *         description: Параметры сортировки
 *     responses:
 *       200:
 *         description: Список компонентов
 */
app.get('/api/components', (req, res) => {
    const { category, search, sort } = req.query;
    
    let sql = 'SELECT * FROM components WHERE 1=1';
    const params = [];
    
    if (category && category !== 'all') {
        sql += ' AND category = ?';
        params.push(category);
    }
    
    if (search) {
        sql += ' AND (name LIKE ? OR description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
    }
    
    sql += ' ORDER BY ' + (sort === 'price_asc' ? 'price ASC' : 
                          sort === 'price_desc' ? 'price DESC' : 
                          sort === 'name_asc' ? 'name ASC' : 
                          sort === 'name_desc' ? 'name DESC' : 'created_at DESC');
    
    db.all(sql, params, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

/**
 * @swagger
 * /api/components/categories:
 *   get:
 *     summary: Получить список категорий
 *     responses:
 *       200:
 *         description: Список категорий
 */
app.get('/api/components/categories', (req, res) => {
    db.all('SELECT DISTINCT category FROM components', [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows.map(row => row.category));
    });
});

/**
 * @swagger
 * /api/components/{id}:
 *   get:
 *     summary: Получить компонент по ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Компонент
 */
app.get('/api/components/:id', (req, res) => {
    const componentId = req.params.id;
    
    db.get('SELECT * FROM components WHERE id = ?', [componentId], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: 'Компонент не найден' });
            return;
        }
        res.json(row);
    });
});

/**
 * @swagger
 * /api/components:
 *   post:
 *     summary: Добавить новый компонент
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - category
 *               - price
 *               - stock
 *             properties:
 *               name:
 *                 type: string
 *               category:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *               description:
 *                 type: string
 *               specs:
 *                 type: string
 *     responses:
 *       200:
 *         description: Компонент успешно создан
 */
app.post('/api/components', (req, res) => {
    const { name, category, price, stock, description, specs } = req.body;
    db.run(
        'INSERT INTO components (name, category, price, stock, description, specs) VALUES (?, ?, ?, ?, ?, ?)',
        [name, category, price, stock, description, specs],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ id: this.lastID, success: true });
        }
    );
});

/**
 * @swagger
 * /api/components/{id}:
 *   put:
 *     summary: Обновить компонент
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               category:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *               description:
 *                 type: string
 *               specs:
 *                 type: string
 *     responses:
 *       200:
 *         description: Компонент успешно обновлен
 */
app.put('/api/components/:id', (req, res) => {
    const componentId = req.params.id;
    const { name, category, price, stock, description, specs } = req.body;
    
    db.run(
        `UPDATE components 
         SET name = ?, category = ?, price = ?, stock = ?, description = ?, specs = ?
         WHERE id = ?`,
        [name, category, price, stock, description, specs, componentId],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ success: true, updated: this.changes });
        }
    );
});

/**
 * @swagger
 * /api/components/{id}:
 *   delete:
 *     summary: Удалить компонент
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Компонент успешно удален
 */
app.delete('/api/components/:id', (req, res) => {
    const componentId = req.params.id;
    
    db.run('DELETE FROM components WHERE id = ?', [componentId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, deleted: this.changes });
    });
});

// 👥 Пользователи

/**
 * @swagger
 * /api/user/register:
 *   post:
 *     summary: Регистрация пользователя
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - password
 *               - full_name
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               full_name:
 *                 type: string
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Пользователь успешно зарегистрирован
 */
app.post('/api/user/register', (req, res) => {
    const { username, email, password, full_name, phone, address } = req.body;
    
    db.get('SELECT * FROM users WHERE username = ? OR email = ?', [username, email], (err, user) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (user) {
            res.status(400).json({ error: 'Пользователь уже существует' });
            return;
        }
        
        db.run(
            'INSERT INTO users (username, email, password, full_name, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
            [username, email, password, full_name, phone, address],
            function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                res.json({ success: true, user: { id: this.lastID, username, full_name, email } });
            }
        );
    });
});

/**
 * @swagger
 * /api/user/login:
 *   post:
 *     summary: Вход пользователя
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Успешный вход
 */
app.post('/api/user/login', (req, res) => {
    const { username, password } = req.body;
    
    db.get('SELECT id, username, email, full_name, phone, address FROM users WHERE username = ? AND password = ?', 
    [username, password], (err, user) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (user) {
            res.json({ success: true, user });
        } else {
            res.status(401).json({ error: 'Неверные данные' });
        }
    });
});

// 🛒 Корзина

/**
 * @swagger
 * /api/cart/{userId}:
 *   get:
 *     summary: Получить корзину пользователя
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Содержимое корзины
 */
app.get('/api/cart/:userId', (req, res) => {
    const userId = req.params.userId;
    
    db.all(`
        SELECT c.*, cart.quantity, cart.id as cart_item_id 
        FROM cart 
        JOIN components c ON cart.component_id = c.id 
        WHERE cart.user_id = ?
    `, [userId], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

/**
 * @swagger
 * /api/cart:
 *   post:
 *     summary: Добавить товар в корзину
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - user_id
 *               - component_id
 *             properties:
 *               user_id:
 *                 type: integer
 *               component_id:
 *                 type: integer
 *               quantity:
 *                 type: integer
 *                 default: 1
 *     responses:
 *       200:
 *         description: Товар добавлен в корзину
 */
app.post('/api/cart', (req, res) => {
    const { user_id, component_id, quantity } = req.body;
    
    db.get('SELECT * FROM cart WHERE user_id = ? AND component_id = ?', [user_id, component_id], (err, item) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (item) {
            db.run('UPDATE cart SET quantity = quantity + ? WHERE user_id = ? AND component_id = ?', 
            [quantity || 1, user_id, component_id], function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                res.json({ message: 'Товар добавлен в корзину' });
            });
        } else {
            db.run('INSERT INTO cart (user_id, component_id, quantity) VALUES (?, ?, ?)', 
            [user_id, component_id, quantity || 1], function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                res.json({ id: this.lastID, message: 'Товар добавлен в корзину' });
            });
        }
    });
});

/**
 * @swagger
 * /api/cart/{cartItemId}:
 *   delete:
 *     summary: Удалить товар из корзины
 *     parameters:
 *       - in: path
 *         name: cartItemId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Товар удален из корзины
 */
app.delete('/api/cart/:cartItemId', (req, res) => {
    const cartItemId = req.params.cartItemId;
    
    db.run('DELETE FROM cart WHERE id = ?', [cartItemId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Товар удален из корзины' });
    });
});

/**
 * @swagger
 * /api/cart/update/{cartItemId}:
 *   put:
 *     summary: Обновить количество товара в корзине
 *     parameters:
 *       - in: path
 *         name: cartItemId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - quantity
 *             properties:
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *     responses:
 *       200:
 *         description: Количество обновлено
 */
app.put('/api/cart/update/:cartItemId', (req, res) => {
    const cartItemId = req.params.cartItemId;
    const { quantity } = req.body;
    
    if (!quantity || quantity < 1) {
        return res.status(400).json({ error: 'Неверное количество' });
    }
    
    db.run('UPDATE cart SET quantity = ? WHERE id = ?', [quantity, cartItemId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, updated: this.changes });
    });
});

// 📦 Заказы

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Создать новый заказ
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - user_id
 *               - items
 *               - shipping_address
 *             properties:
 *               user_id:
 *                 type: integer
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     component_id:
 *                       type: integer
 *                     quantity:
 *                       type: integer
 *               shipping_address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Заказ успешно создан
 */
app.post('/api/orders', (req, res) => {
    const { user_id, items, shipping_address } = req.body;
    
    if (!items || items.length === 0) {
        return res.status(400).json({ error: 'Нет товаров для заказа' });
    }
    
    db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        try {
            let totalAmount = 0;
            const promises = items.map(item => {
                return new Promise((resolve, reject) => {
                    db.get('SELECT price, stock FROM components WHERE id = ?', [item.component_id], (err, component) => {
                        if (err) {
                            reject(err);
                            return;
                        }
                        
                        if (!component) {
                            reject(new Error(`Товар с ID ${item.component_id} не найден`));
                            return;
                        }
                        
                        if (component.stock < item.quantity) {
                            reject(new Error(`Недостаточно товара "${item.component_id}" на складе`));
                            return;
                        }
                        
                        totalAmount += component.price * item.quantity;
                        resolve({ component, item });
                    });
                });
            });
            
            Promise.all(promises)
                .then(results => {
                    db.run(
                        'INSERT INTO orders (user_id, total_amount, shipping_address) VALUES (?, ?, ?)',
                        [user_id, totalAmount, shipping_address],
                        function(err) {
                            if (err) {
                                db.run('ROLLBACK');
                                res.status(500).json({ error: err.message });
                                return;
                            }
                            
                            const orderId = this.lastID;
                            
                            const orderItemPromises = results.map(({ component, item }) => {
                                return new Promise((resolve, reject) => {
                                    db.run(
                                        'INSERT INTO order_items (order_id, component_id, quantity, price) VALUES (?, ?, ?, ?)',
                                        [orderId, item.component_id, item.quantity, component.price],
                                        function(err) {
                                            if (err) {
                                                reject(err);
                                            } else {
                                                db.run(
                                                    'UPDATE components SET stock = stock - ? WHERE id = ?',
                                                    [item.quantity, item.component_id],
                                                    function(err) {
                                                        if (err) {
                                                            reject(err);
                                                        } else {
                                                            resolve();
                                                        }
                                                    }
                                                );
                                            }
                                        }
                                    );
                                });
                            });
                            
                            Promise.all(orderItemPromises)
                                .then(() => {
                                    db.run('DELETE FROM cart WHERE user_id = ?', [user_id], function(err) {
                                        if (err) {
                                            db.run('ROLLBACK');
                                            res.status(500).json({ error: err.message });
                                            return;
                                        }
                                        
                                        db.run('COMMIT', function(err) {
                                            if (err) {
                                                res.status(500).json({ error: err.message });
                                                return;
                                            }
                                            
                                            res.json({ 
                                                success: true, 
                                                order_id: orderId,
                                                message: 'Заказ успешно создан'
                                            });
                                        });
                                    });
                                })
                                .catch(error => {
                                    db.run('ROLLBACK');
                                    res.status(500).json({ error: error.message });
                                });
                        }
                    );
                })
                .catch(error => {
                    db.run('ROLLBACK');
                    res.status(400).json({ error: error.message });
                });
                
        } catch (error) {
            db.run('ROLLBACK');
            res.status(500).json({ error: error.message });
        }
    });
});

/**
 * @swagger
 * /api/orders/user/{userId}:
 *   get:
 *     summary: Получить заказы пользователя
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Список заказов пользователя
 */
app.get('/api/orders/user/:userId', (req, res) => {
    const userId = req.params.userId;
    
    db.all(
        `SELECT o.* FROM orders o WHERE o.user_id = ? ORDER BY o.order_date DESC`,
        [userId],
        (err, orders) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            if (!orders || orders.length === 0) {
                res.json([]);
                return;
            }
            
            const ordersWithItems = [];
            let processed = 0;
            
            orders.forEach(order => {
                db.all(
                    `SELECT oi.component_id, oi.quantity, oi.price 
                     FROM order_items oi 
                     WHERE oi.order_id = ?`,
                    [order.id],
                    (err, items) => {
                        if (err) {
                            res.status(500).json({ error: err.message });
                            return;
                        }
                        
                        ordersWithItems.push({
                            ...order,
                            items: items || []
                        });
                        
                        processed++;
                        
                        if (processed === orders.length) {
                            ordersWithItems.sort((a, b) => 
                                new Date(b.order_date) - new Date(a.order_date)
                            );
                            res.json(ordersWithItems);
                        }
                    }
                );
            });
        }
    );
});

// 🔐 Админ

/**
 * @swagger
 * /api/admin/login:
 *   post:
 *     summary: Вход администратора
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Успешный вход администратора
 */
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    
    db.get('SELECT * FROM admins WHERE username = ? AND password = ?', [username, password], (err, admin) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (admin) {
            res.json({ success: true, user: { username: admin.username } });
        } else {
            res.status(401).json({ error: 'Неверные данные' });
        }
    });
});

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     summary: Получить статистику для администратора
 *     responses:
 *       200:
 *         description: Статистика магазина
 */
app.get('/api/admin/stats', (req, res) => {
    const stats = {};
    
    db.get('SELECT COUNT(*) as count FROM components', (err, result) => {
        if (err) {
            console.error(err);
        } else {
            stats.total_components = result.count;
        }
        
        db.get('SELECT COUNT(*) as count FROM users', (err, result) => {
            if (err) {
                console.error(err);
            } else {
                stats.total_users = result.count;
            }
            
            db.get('SELECT COUNT(*) as count FROM orders', (err, result) => {
                if (err) {
                    console.error(err);
                } else {
                    stats.total_orders = result.count;
                }
                
                db.get('SELECT SUM(total_amount) as total FROM orders', (err, result) => {
                    if (err) {
                        console.error(err);
                    } else {
                        stats.total_revenue = result.total || 0;
                    }
                    
                    db.get('SELECT COUNT(*) as count FROM components WHERE stock < 5', (err, result) => {
                        if (err) {
                            console.error(err);
                        } else {
                            stats.low_stock_components = result.count;
                        }
                        
                        res.json(stats);
                    });
                });
            });
        });
    });
});

// 🚀 Запуск сервера
app.listen(PORT, () => {
    console.log(`🛒 Магазин ПК запущен: http://localhost:${PORT}`);
    console.log(`📚 Swagger документация: http://localhost:${PORT}/api-docs`);
    console.log(`💻 Тестовый администратор: admin / admin123`);
    console.log(`👤 Тестовый пользователь: gamer123 / password123`);
});
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000; // 兼容云平台动态端口

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// 连接数据库（文件会保存在运行目录）
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) {
        console.error('数据库连接失败:', err);
    } else {
        console.log('已连接到 SQLite 数据库');
        initDatabase();
    }
});

// 初始化数据表
function initDatabase() {
    db.run(`
        CREATE TABLE IF NOT EXISTS trainings (
            id TEXT PRIMARY KEY,
            campus TEXT NOT NULL,
            time TEXT NOT NULL,
            className TEXT NOT NULL,
            count TEXT NOT NULL,
            teacher TEXT NOT NULL,
            location TEXT NOT NULL,
            createdBy TEXT NOT NULL,
            createdAt TEXT NOT NULL
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            time TEXT NOT NULL,
            operator TEXT NOT NULL,
            action TEXT NOT NULL,
            detail TEXT NOT NULL
        )
    `, (err) => {
        if (!err) {
            // 插入一条初始化日志（可选）
            console.log('数据表初始化完成');
        }
    });
}

// ---------- API 路由 ----------

// 获取所有训练记录
app.get('/api/trainings', (req, res) => {
    db.all('SELECT * FROM trainings', [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// 添加一条训练记录
app.post('/api/trainings', (req, res) => {
    const { id, campus, time, className, count, teacher, location, createdBy, createdAt } = req.body;
    db.run(
        'INSERT INTO trainings (id, campus, time, className, count, teacher, location, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, campus, time, className, count, teacher, location, createdBy, createdAt],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ success: true, id });
        }
    );
});

// 删除一条训练记录
app.delete('/api/trainings/:id', (req, res) => {
    const id = req.params.id;
    db.run('DELETE FROM trainings WHERE id = ?', id, function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, changes: this.changes });
    });
});

// 获取所有操作日志
app.get('/api/logs', (req, res) => {
    db.all('SELECT * FROM logs ORDER BY time DESC', [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// 添加操作日志
app.post('/api/logs', (req, res) => {
    const { time, operator, action, detail } = req.body;
    db.run(
        'INSERT INTO logs (time, operator, action, detail) VALUES (?, ?, ?, ?)',
        [time, operator, action, detail],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ success: true, id: this.lastID });
        }
    );
});

// 重置为示例数据（可选，用于初始化）
app.post('/api/reset', (req, res) => {
    // 清空 trainings 表
    db.run('DELETE FROM trainings', [], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        // 此处可以插入示例数据，但为了简化，我们只清空
        res.json({ success: true, message: '数据已清空' });
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
});
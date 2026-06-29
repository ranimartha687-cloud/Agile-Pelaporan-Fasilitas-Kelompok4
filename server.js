const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const multer = require("multer");
const path = require("path");

const app = express();
const PORT = 3000;

/* =========================
   MIDDLEWARE
========================= */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* =========================
   DATABASE
========================= */
const db = new sqlite3.Database("./database.db", (err) => {
    if (err) {
        console.error("Database Error:", err.message);
    } else {
        console.log("Database Connected");
    }
});

db.serialize(() => {

    db.run(`
        CREATE TABLE IF NOT EXISTS laporan (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama TEXT,
            lokasi TEXT,
            kategori TEXT,
            deskripsi TEXT,
            status TEXT DEFAULT 'Dilaporkan',
            foto TEXT
        )
    `);

    db.run(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT,
        username TEXT UNIQUE,
        password TEXT,
        role TEXT
    )
`);

    db.run(`
        INSERT OR IGNORE INTO users
        (id, username, password, role)
        VALUES
        (1,'admin','admin123','admin')
    `);

    db.run(`
        INSERT OR IGNORE INTO users
        (id,nama,username,password,role)
        VALUES
        (1,'Administrator','admin','admin123','admin')
    `);

    db.run(`
        INSERT OR IGNORE INTO users
        (id,nama,username,password,role)
        VALUES
        (2,'User Demo','user1','123','user')
    `);
});

/* =========================
   MULTER
========================= */
const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, "uploads/");
    },
    filename(req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

/* =========================
   HOME
========================= */
app.get("/", (req, res) => {
    res.redirect("/login.html");
});

/* =========================
   LOGIN
========================= */
app.post("/login", (req, res) => {

    const { username, password } = req.body;

    db.get(
        "SELECT * FROM users WHERE username=? AND password=?",
        [username, password],
        (err, user) => {

            if (err) {
                return res.status(500).json({
                    success: false,
                    error: err.message
                });
            }

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Username atau password salah"
                });
            }

            res.json({
                success: true,
                username: user.username,
                role: user.role
            });
        }
    );
});

/* =========================
   REGISTER
========================= */
app.post("/register", (req, res) => {

    const { nama, username, password } = req.body;

    if (!nama || !username || !password) {
        return res.json({
            success: false,
            message: "Semua data wajib diisi"
        });
    }

    db.get(
        "SELECT * FROM users WHERE username = ?",
        [username],
        (err, user) => {

            if (err) {
                return res.status(500).json({
                    success: false,
                    message: err.message
                });
            }

            if (user) {
                return res.json({
                    success: false,
                    message: "Username sudah digunakan"
                });
            }

            db.run(
                `INSERT INTO users(nama,username,password,role)
                 VALUES(?,?,?,?)`,
                [nama, username, password, "user"],
                function(err){

                    if(err){
                        return res.status(500).json({
                            success:false,
                            message:err.message
                        });
                    }

                    res.json({
                        success:true,
                        message:"Registrasi berhasil"
                    });

                }
            );

        }
    );

});

/* =========================
   TAMBAH LAPORAN
========================= */
app.post("/laporan", upload.single("foto"), (req, res) => {

    const { nama, lokasi, kategori, deskripsi } = req.body;

    const foto = req.file
        ? req.file.filename
        : "";

    db.run(
        `
        INSERT INTO laporan
        (nama,lokasi,kategori,deskripsi,foto)
        VALUES(?,?,?,?,?)
        `,
        [
            nama,
            lokasi,
            kategori,
            deskripsi,
            foto
        ],
        function (err) {

            if (err) {
                return res.status(500).send(err.message);
            }

            res.send("Laporan berhasil dikirim");
        }
    );
});

/* =========================
   GET LAPORAN
========================= */
app.get("/laporan", (req, res) => {

    db.all(
        "SELECT * FROM laporan ORDER BY id DESC",
        [],
        (err, rows) => {

            if (err) {
                return res.status(500).send(err.message);
            }

            res.json(rows);
        }
    );
});

/* =========================
   DETAIL LAPORAN
========================= */
app.get("/laporan/:id", (req, res) => {

    db.get(
        "SELECT * FROM laporan WHERE id=?",
        [req.params.id],
        (err, row) => {

            if (err) {
                return res.status(500).send(err.message);
            }

            res.json(row);
        }
    );
});

/* =========================
   UPDATE STATUS
========================= */
app.put("/laporan/:id/status", (req, res) => {

    const { status } = req.body;

    db.run(
        "UPDATE laporan SET status=? WHERE id=?",
        [status, req.params.id],
        function (err) {

            if (err) {
                return res.status(500).send(err.message);
            }

            res.send("Status berhasil diubah");
        }
    );
});

/* =========================
   DELETE LAPORAN
========================= */
app.delete("/laporan/:id", (req, res) => {

    db.run(
        "DELETE FROM laporan WHERE id=?",
        [req.params.id],
        function (err) {

            if (err) {
                return res.status(500).send(err.message);
            }

            res.send("Laporan berhasil dihapus");
        }
    );
});

/* =========================
   TEST
========================= */
app.get("/test", (req, res) => {
    res.send("SIKERFA Server Aktif");
});

/* =========================
   START SERVER
========================= */
app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
    console.log(`Login page : http://localhost:${PORT}/login.html`);
});
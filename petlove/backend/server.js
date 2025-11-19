// server.js
const express = require("express");
const mysql = require("mysql2");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

// MySQL
const db = mysql.createPool({
  host: "localhost",
  user: "admin_sistema",      // usuário criado no SQL
  password: "Admin123!",      // senha do usuário
  database: "apadrinhamento"
});

db.getConnection((err, conn) => {
  if(err) { console.log("Erro MySQL:", err); return; }
  console.log("MySQL conectado!");
});

//JWT 
function auth(req, res, next) {
  const header = req.headers["authorization"];
  if(!header) return res.status(401).json({ erro: "Token não fornecido" });

  const token = header.split(" ")[1];
  jwt.verify(token, "segredo123", (err, decoded) => {
    if(err) return res.status(401).json({ erro: "Token inválido" });
    req.userId = decoded.id;
    next();
  });
}

// ================= Rotas =================

// Registro de usuário
app.post("/register", async (req, res) => {
  const { nome_completo, email, cpf, telefone, senha, grupo_id } = req.body;
  if(!nome_completo || !email || !cpf || !senha || !grupo_id)
    return res.status(400).json({ erro: "Preencha todos os campos obrigatórios" });

  const hash = await bcrypt.hash(senha, 8);

  db.query(
    "INSERT INTO usuarios (nome_completo, email, cpf, telefone, senha_hash, grupo_id) VALUES (?, ?, ?, ?, ?, ?)",
    [nome_completo, email, cpf, telefone, hash, grupo_id],
    (err, results) => {
      if(err) return res.status(500).json({ erro: err.sqlMessage });
      res.json({ msg: "Usuário registrado com sucesso" });
    }
  );
});

// Login
app.post("/login", (req, res) => {
  const { email, senha } = req.body;
  if(!email || !senha) return res.status(400).json({ erro: "Email e senha obrigatórios" });

  db.query("SELECT * FROM usuarios WHERE email = ?", [email], async (err, results) => {
    if(err) return res.status(500).json({ erro: err.sqlMessage });
    if(results.length === 0) return res.status(400).json({ erro: "Usuário não encontrado" });

    const user = results[0];
    const senhaValida = await bcrypt.compare(senha, user.senha_hash);
    if(!senhaValida) return res.status(400).json({ erro: "Senha incorreta" });

    const token = jwt.sign({ id: user.id_usuario }, "segredo123", { expiresIn: "1h" });
    res.json({ token, nome: user.nome_completo, grupo: user.grupo_id });
  });
});

//CRUD Animais 
app.get("/animais", auth, (req, res) => {
  db.query("SELECT * FROM animais", (err, results) => {
    if(err) return res.status(500).json({ erro: err.sqlMessage });
    res.json(results);
  });
});

app.post("/animais", auth, (req, res) => {
  const { nome_animal, idade, sexo, especie, cor, id_abrigo } = req.body;
  db.query(
    "INSERT INTO animais (nome_animal, idade, sexo, especie, cor, id_abrigo) VALUES (?, ?, ?, ?, ?, ?)",
    [nome_animal, idade, sexo, especie, cor, id_abrigo],
    (err, results) => {
      if(err) return res.status(500).json({ erro: err.sqlMessage });
      res.json({ msg: "Animal cadastrado!" });
    }
  );
});

//CRUD Padrinhos 
app.get("/padrinhos", auth, (req, res) => {
  db.query("SELECT * FROM padrinhos", (err, results) => {
    if(err) return res.status(500).json({ erro: err.sqlMessage });
    res.json(results);
  });
});

app.post("/padrinhos", auth, (req, res) => {
  const { nome_completo, email, cpf, telefone } = req.body;
  db.query(
    "CALL cadastrar_padrinho(?, ?, ?, ?)",
    [nome_completo, email, cpf, telefone],
    (err, results) => {
      if(err) return res.status(500).json({ erro: err.sqlMessage });
      res.json({ msg: "Padrinho cadastrado!" });
    }
  );
});

// ================= CRUD Apadrinhamentos =================
app.get("/apadrinhamentos", auth, (req, res) => {
  db.query("SELECT * FROM apadrinhamentos", (err, results) => {
    if(err) return res.status(500).json({ erro: err.sqlMessage });
    res.json(results);
  });
});

app.post("/apadrinhamentos", auth, (req, res) => {
  const { id_padrinho, id_animal, data_inicio } = req.body;
  db.query(
    "INSERT INTO apadrinhamentos (id_padrinho, id_animal, data_inicio) VALUES (?, ?, ?)",
    [id_padrinho, id_animal, data_inicio],
    (err, results) => {
      if(err) return res.status(500).json({ erro: err.sqlMessage });
      res.json({ msg: "Apadrinhamento registrado!" });
    }
  );
});

// ================= CRUD Contribuições =================
app.get("/contribuicoes", auth, (req, res) => {
  db.query("SELECT * FROM contribuicoes", (err, results) => {
    if(err) return res.status(500).json({ erro: err.sqlMessage });
    res.json(results);
  });
});

app.post("/contribuicoes", auth, (req, res) => {
  const { id_apadrinhamento, valor } = req.body;
  db.query(
    "CALL registrar_contribuicao(?, ?)",
    [id_apadrinhamento, valor],
    (err, results) => {
      if(err) return res.status(500).json({ erro: err.sqlMessage });
      res.json({ msg: "Contribuição registrada!" });
    }
  );
});


const PORT = 8080;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));

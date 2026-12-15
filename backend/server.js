
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Conexão com o banco SQLite
const db = new sqlite3.Database('./fittrack.db', (err) => {
  if (err) {
    console.error('Erro ao conectar no SQLite:', err.message);
  } else {
    console.log('Banco SQLite conectado (fittrack.db).');
  }
});

// Criação da tabela e exemplos iniciais
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS treinos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exercicio TEXT NOT NULL,
      grupo_muscular TEXT NOT NULL,
      series_reps TEXT NOT NULL,
      carga_kg REAL DEFAULT 0,
      observacao TEXT,
      local_gps TEXT,
      foto_uri TEXT,
      concluido INTEGER DEFAULT 0
    )
  `);

  db.get('SELECT COUNT(*) AS total FROM treinos', (err, row) => {
    if (!err && row.total === 0) {
      const stmt = db.prepare(`
        INSERT INTO treinos
        (exercicio, grupo_muscular, series_reps, carga_kg, observacao, local_gps, concluido)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run('Supino Reto', 'Peito', '4x10', 40, 'Descanso de 60s', '-1.7518, -47.0656', 1);
      stmt.run('Agachamento Livre', 'Pernas', '4x12', 60, 'Foco na postura', '-1.7518, -47.0656', 0);
      stmt.run('Caminhada Rápida', 'Cardio', '1x30min', 0, 'Ritmo constante', '-1.7490, -47.0620', 0);

      stmt.finalize();
    }
  });
});

// Listagem geral e filtros
app.get('/treinos', (req, res) => {
  const { grupo, concluido, busca } = req.query;

  let sql = 'SELECT * FROM treinos WHERE 1=1';
  const params = [];

  if (grupo && grupo !== 'Todos') {
    sql += ' AND grupo_muscular = ?';
    params.push(grupo);
  }

  if (concluido === '1' || concluido === '0') {
    sql += ' AND concluido = ?';
    params.push(Number(concluido));
  }

  if (busca && busca.trim() !== '') {
    sql += ' AND (LOWER(exercicio) LIKE ? OR LOWER(observacao) LIKE ?)';
    const termo = `%${busca.trim().toLowerCase()}%`;
    params.push(termo, termo);
  }

  sql += ' ORDER BY id DESC';

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao listar treinos.' });
    }

    return res.json(rows);
  });
});

// Cadastro de novo treino
app.post('/treinos', (req, res) => {
  const {
    exercicio,
    grupo_muscular,
    series_reps,
    carga_kg = 0,
    observacao = '',
    local_gps = null,
    foto_uri = null,
    concluido = 0,
  } = req.body;

  if (!exercicio || !grupo_muscular || !series_reps) {
    return res.status(400).json({
      erro: 'Preencha exercício, grupo muscular e séries/repetições.'
    });
  }

  const sql = `
    INSERT INTO treinos
    (exercicio, grupo_muscular, series_reps, carga_kg, observacao, local_gps, foto_uri, concluido)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    sql,
    [
      exercicio.trim(),
      grupo_muscular.trim(),
      series_reps.trim(),
      Number(carga_kg) || 0,
      observacao.trim(),
      local_gps,
      foto_uri,
      concluido ? 1 : 0,
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ erro: 'Erro ao cadastrar treino.' });
      }

      db.get('SELECT * FROM treinos WHERE id = ?', [this.lastID], (errSelect, criado) => {
        if (errSelect) {
          return res.status(500).json({ erro: 'Treino salvo, mas erro ao buscar.' });
        }

        return res.status(201).json(criado);
      });
    }
  );
});

// Atualização de treino
app.patch('/treinos/:id', (req, res) => {
  const { id } = req.params;
  const { carga_kg, observacao, concluido } = req.body;

  db.get('SELECT * FROM treinos WHERE id = ?', [id], (err, atual) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao buscar treino.' });
    }

    if (!atual) {
      return res.status(404).json({ erro: 'Treino não encontrado.' });
    }

    const novaCarga = carga_kg !== undefined ? Number(carga_kg) : atual.carga_kg;
    const novaObs = observacao !== undefined ? String(observacao).trim() : atual.observacao;
    const novoStatus = concluido !== undefined ? (concluido ? 1 : 0) : atual.concluido;

    db.run(
      'UPDATE treinos SET carga_kg = ?, observacao = ?, concluido = ? WHERE id = ?',
      [novaCarga, novaObs, novoStatus, id],
      (errUpdate) => {
        if (errUpdate) {
          return res.status(500).json({ erro: 'Erro ao atualizar treino.' });
        }

        db.get('SELECT * FROM treinos WHERE id = ?', [id], (errFinal, atualizado) => {
          if (errFinal) {
            return res.status(500).json({ erro: 'Erro ao buscar treino atualizado.' });
          }

          return res.json(atualizado);
        });
      }
    );
  });
});

// NOVA ROTA: excluir exercício
app.delete('/treinos/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM treinos WHERE id = ?', [id], function (err) {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao excluir exercício.' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ erro: 'Exercício não encontrado.' });
    }

    return res.json({
      mensagem: 'Exercício excluído com sucesso!',
      id: Number(id)
    });
  });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});

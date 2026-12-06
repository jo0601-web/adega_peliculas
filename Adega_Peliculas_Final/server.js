const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const SENHA_ADMIN = process.env.ADMIN_SENHA;
if (!SENHA_ADMIN) {
    console.error('Defina ADMIN_SENHA antes de iniciar.');
    process.exit(1);
}
const PORTA = process.env.PORT || 3000;
const HORARIOS = ['08:00', '09:30', '11:00', '13:30', '15:00', '16:30'];
const arquivoBanco = process.env.DB_PATH || path.join(__dirname, 'dados.db');
fs.mkdirSync(path.dirname(arquivoBanco), { recursive: true });
const db = new Database(arquivoBanco);
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS precos (pelicula TEXT, vidro TEXT, minimo REAL, maximo REAL, PRIMARY KEY (pelicula, vidro));
CREATE TABLE IF NOT EXISTS agendamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT, hora TEXT, nome TEXT, whatsapp TEXT, veiculo TEXT, servico TEXT, valor REAL DEFAULT 0, status TEXT DEFAULT 'Pendente');
CREATE TABLE IF NOT EXISTS orcamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, criado TEXT DEFAULT CURRENT_TIMESTAMP, veiculo TEXT, pelicula TEXT, vidros TEXT, minimo REAL, maximo REAL, status TEXT DEFAULT 'Pendente');
CREATE TABLE IF NOT EXISTS bloqueios (data TEXT, hora TEXT, PRIMARY KEY (data, hora));
`);
if (!db.prepare('PRAGMA table_info(agendamentos)').all().some(c => c.name === 'orcamento_id'))
    db.exec('ALTER TABLE agendamentos ADD COLUMN orcamento_id INTEGER REFERENCES orcamentos(id)');
for (const [table, columns] of [['orcamentos', ['nome', 'whatsapp', 'email']], ['agendamentos', ['email']]]) {
    for (const col of columns)
        if (!db.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === col))
            db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} TEXT DEFAULT ''`);
}
const emailOk = e => !e || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
if (!db.prepare('SELECT COUNT(*) n FROM precos').get().n) {
    const base = { Comum: [60, 90, 40, 60, 80, 120], 'Fumê': [90, 130, 60, 90, 110, 160], 'Cerâmica': [250, 380, 150, 220, 300, 450], Nano: [350, 520, 200, 300, 400, 600] };
    const ins = db.prepare('INSERT INTO precos VALUES (?,?,?,?)');
    for (const [p, v] of Object.entries(base)) {
        ins.run(p, 'laterais', v[0], v[1]);
        ins.run(p, 'traseiro', v[2], v[3]);
        ins.run(p, 'parabrisa', v[4], v[5]);
    }
}
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
const dataValida = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const futuro = (d, h) => dataValida(d) && new Date(d + 'T' + h + ':00-03:00').getTime() > Date.now();
app.get('/api/precos', (req, res) => res.json(db.prepare('SELECT * FROM precos').all()));
app.get('/peliculas-automotivas.html', (req, res) => res.redirect('/'));
const texto = (s, max = 80) => String(s || '').trim().slice(0, max);
function autenticar(req, res, next) {
    const [tipo, cred] = (req.headers.authorization || '').split(' ');
    const senha = tipo === 'Basic' ? Buffer.from(cred || '', 'base64').toString().split(':').slice(1).join(':') : '';
    if (senha === SENHA_ADMIN)
        return next();
    res.set('WWW-Authenticate', 'Basic realm="Painel"').status(401).json({ erro: 'Acesso negado' });
}
app.get('/api/horarios', (req, res) => {
    const { data } = req.query;
    if (!dataValida(data))
        return res.status(400).json({ erro: 'Data inválida' });
    const ocupados = new Set([
        ...db.prepare("SELECT hora FROM agendamentos WHERE data=? AND status!='Cancelado'").all(data).map((r) => r.hora),
        ...db.prepare('SELECT hora FROM bloqueios WHERE data=?').all(data).map((r) => r.hora),
    ]);
    res.json(HORARIOS.map((hora) => ({ hora, livre: futuro(data, hora) && !ocupados.has(hora) })));
});
app.post('/api/orcamento', (req, res) => {
    const veiculo = texto(req.body.veiculo);
    const pelicula = texto(req.body.pelicula, 20);
    const vidros = (Array.isArray(req.body.vidros) ? req.body.vidros : []).filter((v) => ['laterais', 'traseiro', 'parabrisa'].includes(v));
    if (!veiculo || !vidros.length)
        return res.status(400).json({ erro: 'Informe o veículo e ao menos um vidro' });
    const linhas = db.prepare('SELECT * FROM precos WHERE pelicula=?').all(pelicula).filter((l) => vidros.includes(l.vidro));
    if (!linhas.length)
        return res.status(400).json({ erro: 'Película inválida' });
    let minimo = 0;
    let maximo = 0;
    for (const linha of linhas) {
        minimo += linha.minimo;
        maximo += linha.maximo;
    }
    const email = texto(req.body.email, 254);
    if (!emailOk(email))
        return res.status(400).json({ erro: 'E-mail inválido' });
    const novo = db.prepare('INSERT INTO orcamentos (veiculo, pelicula, vidros, minimo, maximo,nome,whatsapp,email) VALUES (?,?,?,?,?,?,?,?)').run(veiculo, pelicula, vidros.join(','), minimo, maximo, texto(req.body.nome), texto(req.body.whatsapp, 20), email);
    res.json({ minimo, maximo, id: novo.lastInsertRowid });
});
app.post('/api/agendamentos', (req, res) => {
    const { data, hora } = req.body;
    const nome = texto(req.body.nome);
    const whatsapp = texto(req.body.whatsapp, 20);
    const email = texto(req.body.email, 254);
    if (!HORARIOS.includes(hora) || !futuro(data, hora))
        return res.status(400).json({ erro: 'Data ou horário inválido' });
    if (!nome || (!whatsapp && !email) || (whatsapp && !/^\d{10,11}$/.test(whatsapp.replace(/\D/g, ''))) || !emailOk(email))
        return res.status(400).json({ erro: 'Informe nome e contato válido' });
    const registrar = db.transaction(() => {
        const ocupado = db.prepare("SELECT 1 FROM agendamentos WHERE data=? AND hora=? AND status!='Cancelado'").get(data, hora)
            || db.prepare('SELECT 1 FROM bloqueios WHERE data=? AND hora=?').get(data, hora);
        if (ocupado)
            return null;
        const qid = req.body.orcamento_id || null;
        if (qid && !db.prepare("SELECT id FROM orcamentos WHERE id=? AND status='Pendente'").get(qid))
            return -1;
        if (qid)
            db.prepare("UPDATE orcamentos SET status='Aprovado' WHERE id=?").run(qid);
        return db.prepare('INSERT INTO agendamentos (data, hora, nome, whatsapp, veiculo, servico, orcamento_id,email) VALUES (?,?,?,?,?,?,?,?)')
            .run(data, hora, nome, whatsapp, texto(req.body.veiculo), texto(req.body.servico, 120), qid, email).lastInsertRowid;
    });
    const id = registrar.immediate();
    if (id === -1)
        return res.status(409).json({ erro: 'Orçamento indisponível' });
    if (!id)
        return res.status(409).json({ erro: 'Esse horário acabou de ser ocupado. Escolha outro.' });
    res.status(201).json({ id });
});
const admin = express.Router();
admin.use(autenticar);
admin.get('/resumo', (req, res) => {
    const hoje = req.query.data;
    if (!dataValida(hoje))
        return res.status(400).json({ erro: 'Data inválida' });
    res.json({
        agendamentosHoje: db.prepare("SELECT COUNT(*) n FROM agendamentos WHERE data=? AND status IN ('Pendente','Confirmado')").get(hoje).n,
        orcamentosPendentes: db.prepare("SELECT COUNT(*) n FROM orcamentos WHERE status='Pendente'").get().n,
        faturamentoMes: db.prepare("SELECT COALESCE(SUM(valor),0) n FROM agendamentos WHERE status='Concluído' AND substr(data,1,7)=?").get(hoje.slice(0, 7)).n,
    });
});
admin.get('/agenda', (req, res) => {
    if (!dataValida(req.query.data))
        return res.status(400).json({ erro: 'Data inválida' });
    res.json(db.prepare("SELECT * FROM agendamentos WHERE data=? AND status IN ('Pendente','Confirmado') ORDER BY hora").all(req.query.data));
});
admin.get('/historico', (req, res) => res.json(db.prepare("SELECT * FROM agendamentos WHERE status IN ('Concluído','Cancelado') ORDER BY data DESC,hora DESC").all()));
admin.patch('/agendamentos/:id', (req, res) => {
    const { status, valor } = req.body;
    if (!['Pendente', 'Confirmado', 'Concluído', 'Cancelado'].includes(status))
        return res.status(400).json({ erro: 'Status inválido' });
    if (valor != null && (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0))
        return res.status(400).json({ erro: 'Valor inválido' });
    const atual = db.prepare('SELECT * FROM agendamentos WHERE id=?').get(req.params.id);
    if (!atual)
        return res.status(404).json({ erro: 'Agendamento não encontrado' });
    if (status !== 'Cancelado' && atual.status === 'Cancelado' && (db.prepare("SELECT 1 FROM agendamentos WHERE data=? AND hora=? AND status!='Cancelado'").get(atual.data, atual.hora) || db.prepare('SELECT 1 FROM bloqueios WHERE data=? AND hora=?').get(atual.data, atual.hora)))
        return res.status(409).json({ erro: 'Horário ocupado' });
    db.transaction(() => { db.prepare('UPDATE agendamentos SET status=?, valor=COALESCE(?, valor) WHERE id=?').run(status, valor ?? null, req.params.id); if (atual.orcamento_id)
        db.prepare('UPDATE orcamentos SET status=? WHERE id=?').run(status === 'Concluído' ? 'Finalizado' : status === 'Cancelado' ? 'Cancelado' : 'Aprovado', atual.orcamento_id); })();
    res.json({ ok: true });
});
admin.post('/bloqueios', (req, res) => {
    if (!dataValida(req.body.data) || !HORARIOS.includes(req.body.hora))
        return res.status(400).json({ erro: 'Dados inválidos' });
    if (db.prepare("SELECT 1 FROM agendamentos WHERE data=? AND hora=? AND status!='Cancelado'").get(req.body.data, req.body.hora))
        return res.status(409).json({ erro: 'Horário ocupado' });
    db.prepare('INSERT OR IGNORE INTO bloqueios VALUES (?,?)').run(req.body.data, req.body.hora);
    res.json({ ok: true });
});
admin.get('/orcamentos', (req, res) => res.json(db.prepare('SELECT * FROM orcamentos ORDER BY id DESC LIMIT 100').all()));
admin.get('/precos', (req, res) => res.json(db.prepare('SELECT * FROM precos').all()));
admin.put('/precos', (req, res) => {
    const { pelicula, vidro, minimo, maximo } = req.body;
    if (!Number.isFinite(minimo) || !Number.isFinite(maximo) || minimo < 0 || maximo < minimo)
        return res.status(400).json({ erro: 'Valores inválidos' });
    db.prepare('UPDATE precos SET minimo=?, maximo=? WHERE pelicula=? AND vidro=?').run(minimo, maximo, pelicula, vidro);
    res.json({ ok: true });
});
admin.get('/clientes', (req, res) => res.json(db.prepare("SELECT nome, whatsapp,email, COUNT(*) visitas, MAX(data) ultima FROM agendamentos GROUP BY CASE WHEN whatsapp IS NOT NULL AND whatsapp != '' THEN whatsapp ELSE email END ORDER BY ultima DESC").all()));
app.use('/api/admin', admin);
app.listen(PORTA, () => console.log(`Rodando em http://localhost:${PORTA}`));

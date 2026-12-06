-- Script para banco novo. O servidor inicializa automaticamente.
CREATE TABLE IF NOT EXISTS precos (pelicula TEXT, vidro TEXT, minimo REAL, maximo REAL, PRIMARY KEY (pelicula, vidro));
CREATE TABLE IF NOT EXISTS agendamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT, hora TEXT, nome TEXT, whatsapp TEXT, veiculo TEXT, servico TEXT, valor REAL DEFAULT 0, status TEXT DEFAULT 'Pendente');
CREATE TABLE IF NOT EXISTS orcamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, criado TEXT DEFAULT CURRENT_TIMESTAMP, veiculo TEXT, pelicula TEXT, vidros TEXT, minimo REAL, maximo REAL, status TEXT DEFAULT 'Pendente');
CREATE TABLE IF NOT EXISTS bloqueios (data TEXT, hora TEXT, PRIMARY KEY (data, hora));
ALTER TABLE agendamentos ADD COLUMN orcamento_id INTEGER REFERENCES orcamentos(id);
ALTER TABLE agendamentos ADD COLUMN email TEXT DEFAULT '';
ALTER TABLE orcamentos ADD COLUMN nome TEXT DEFAULT '';
ALTER TABLE orcamentos ADD COLUMN whatsapp TEXT DEFAULT '';
ALTER TABLE orcamentos ADD COLUMN email TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS emprestimos (
  id INTEGER PRIMARY KEY,
  item TEXT NOT NULL,
  pessoa TEXT NOT NULL,
  data TEXT NOT NULL,
  devolvido_em TEXT
) STRICT;

import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('sga.db');

export const initDB = () => {

  db.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    -- ═══════════════════════════════════════════════════
    -- MÓDULO: FISCALIZAÇÕES
    -- ═══════════════════════════════════════════════════

    CREATE TABLE IF NOT EXISTS fiscalizacoes (
      id            INTEGER PRIMARY KEY,
      client_uuid   TEXT UNIQUE,
      entidade      TEXT,
      status        TEXT,
      justificativa TEXT,
      data_inicio   TEXT,
      latitude      REAL,
      longitude     REAL,
      raw_json      TEXT,
      sync_status   INTEGER DEFAULT 0  -- 0=sincronizado, 1=pendente
    );

    CREATE TABLE IF NOT EXISTS caderno_campo (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      client_uuid     TEXT UNIQUE,
      fiscalizacao_id INTEGER,
      tecnico_id      INTEGER,
      anotacao        TEXT,
      created_at      TEXT DEFAULT CURRENT_TIMESTAMP,
      sync_status     INTEGER DEFAULT 1,
      FOREIGN KEY (fiscalizacao_id) REFERENCES fiscalizacoes (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS termo_notificacao (
      id                          INTEGER PRIMARY KEY AUTOINCREMENT,
      client_uuid                 TEXT UNIQUE,
      fiscalizacao_id             INTEGER,
      tecnico_id                  INTEGER,
      data_emissao                TEXT,
      prazo_correcao              TEXT,
      descricao_irregularidades   TEXT,
      artigos_infraccionados      TEXT,
      corrigido                   INTEGER DEFAULT 0,
      sync_status                 INTEGER DEFAULT 1,
      FOREIGN KEY (fiscalizacao_id) REFERENCES fiscalizacoes (id)
    );

    CREATE TABLE IF NOT EXISTS termo_advertencia (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      client_uuid         TEXT UNIQUE,
      fiscalizacao_id     INTEGER,
      tecnico_id          INTEGER,
      data_emissao        TEXT,
      fundamentacao_legal TEXT,
      prazo_correcao      TEXT,
      corrigido           INTEGER DEFAULT 0,
      sync_status         INTEGER DEFAULT 1,
      FOREIGN KEY (fiscalizacao_id) REFERENCES fiscalizacoes (id)
    );

    CREATE TABLE IF NOT EXISTS auto_infracao (
      id                      INTEGER PRIMARY KEY AUTOINCREMENT,
      client_uuid             TEXT UNIQUE,
      fiscalizacao_id         INTEGER,
      tecnico_id              INTEGER,
      data_lavratura          TEXT,
      artigos_infraccionados  TEXT,
      descricao_fatos         TEXT,
      valor_multa_base        REAL,
      corrigido               INTEGER DEFAULT 0,
      sync_status             INTEGER DEFAULT 1,
      FOREIGN KEY (fiscalizacao_id) REFERENCES fiscalizacoes (id)
    );

    CREATE TABLE IF NOT EXISTS auto_interdicao_embargo (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      client_uuid           TEXT UNIQUE,
      fiscalizacao_id       INTEGER,
      tecnico_id            INTEGER,
      data_interdicao       TEXT,
      escopo_interdicao     TEXT,
      prazo_regularizacao   TEXT,
      medidas_necessarias   TEXT,
      corrigido             INTEGER DEFAULT 0,
      sync_status           INTEGER DEFAULT 1,
      FOREIGN KEY (fiscalizacao_id) REFERENCES fiscalizacoes (id)
    );

    CREATE TABLE IF NOT EXISTS termo_apreensao (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      client_uuid           TEXT UNIQUE,
      fiscalizacao_id       INTEGER,
      tecnico_id            INTEGER,
      data_apreensao        TEXT,
      itens_apreendidos     TEXT,
      local_guarda          TEXT,
      condicoes_devolucao   TEXT,
      realizado             INTEGER DEFAULT 0,
      sync_status           INTEGER DEFAULT 1,
      FOREIGN KEY (fiscalizacao_id) REFERENCES fiscalizacoes (id)
    );

    -- ═══════════════════════════════════════════════════
    -- MÓDULO: VISTORIAS TÉCNICAS
    -- ═══════════════════════════════════════════════════

    CREATE TABLE IF NOT EXISTS vistorias (
      id_local              TEXT PRIMARY KEY,
      licenciamento_id      INTEGER NOT NULL,
      checklist_id          INTEGER NOT NULL,
      checklist_preenchido  TEXT,
      contato_relacionado   TEXT,
      observacoes           TEXT,
      anexos_uris           TEXT DEFAULT '[]',
      data_vistoria         TEXT,
      sync_status           INTEGER DEFAULT 1  -- 0=sincronizado, 1=pendente
    );

    CREATE TABLE IF NOT EXISTS licenciamentos (
      codigo_interno  INTEGER PRIMARY KEY,
      entidade        TEXT,
      status          TEXT,
      raw_json        TEXT,
      updated_at      TEXT
    );

    CREATE TABLE IF NOT EXISTS checklists (
      id        INTEGER PRIMARY KEY,
      raw_json  TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- ═══════════════════════════════════════════════════
    -- FILA DE SINCRONIZAÇÃO UNIFICADA
    -- Ordem importa: fiscalizacao deve ser enviada antes dos auxiliares
    -- ═══════════════════════════════════════════════════

    CREATE TABLE IF NOT EXISTS sync_queue (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      modulo          TEXT NOT NULL,       -- 'fiscalizacao' | 'vistoria' | 'caderno' | 'notificacao' | etc.
      referencia_id   TEXT,               -- client_uuid ou id_local da entidade principal
      parent_uuid     TEXT,               -- client_uuid da fiscalização pai (para ordenação)
      endpoint        TEXT NOT NULL,
      metodo          TEXT NOT NULL,
      payload         TEXT NOT NULL,
      created_at      TEXT DEFAULT CURRENT_TIMESTAMP,
      tentativas      INTEGER DEFAULT 0,
      ultimo_erro     TEXT
    );
  `);

  const migrations = [
    `ALTER TABLE sync_queue ADD COLUMN modulo TEXT`,
    `ALTER TABLE sync_queue ADD COLUMN referencia_id TEXT`,
    `ALTER TABLE sync_queue ADD COLUMN parent_uuid TEXT`,
    `ALTER TABLE caderno_campo ADD COLUMN client_uuid TEXT`,
    `ALTER TABLE caderno_campo ADD COLUMN sync_status INTEGER DEFAULT 1`,
    `ALTER TABLE termo_notificacao ADD COLUMN client_uuid TEXT`,
    `ALTER TABLE termo_notificacao ADD COLUMN sync_status INTEGER DEFAULT 1`,
    `ALTER TABLE termo_advertencia ADD COLUMN client_uuid TEXT`,
    `ALTER TABLE termo_advertencia ADD COLUMN sync_status INTEGER DEFAULT 1`,
    `ALTER TABLE auto_infracao ADD COLUMN client_uuid TEXT`,
    `ALTER TABLE auto_infracao ADD COLUMN sync_status INTEGER DEFAULT 1`,
    `ALTER TABLE auto_interdicao_embargo ADD COLUMN client_uuid TEXT`,
    `ALTER TABLE auto_interdicao_embargo ADD COLUMN sync_status INTEGER DEFAULT 1`,
    `ALTER TABLE termo_apreensao ADD COLUMN client_uuid TEXT`,
    `ALTER TABLE termo_apreensao ADD COLUMN sync_status INTEGER DEFAULT 1`,
  ];

  for (const migration of migrations) {
    try { db.execSync(migration); } catch (_) {  }
  }
};

export default db;
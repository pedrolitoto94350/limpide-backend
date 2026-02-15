const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Chemin vers la base de données
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../database/dev.db');

// Création de l'instance de base de données
const db = new sqlite3.Database(dbPath);

// Fonctions utilitaires pour la base de données (promisifiées)
const dbUtils = {
  // Exécuter une requête avec retour d'ID
  run: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  },

  // Récupérer une seule ligne
  get: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  // Récupérer plusieurs lignes
  all: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  // Exécuter une transaction
  transaction: async (callback) => {
    await dbUtils.run('BEGIN TRANSACTION');
    try {
      const result = await callback();
      await dbUtils.run('COMMIT');
      return result;
    } catch (error) {
      await dbUtils.run('ROLLBACK');
      throw error;
    }
  },

  // Fermer la connexion
  close: () => {
    return new Promise((resolve, reject) => {
      db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
};

// Modèles de base de données
const models = {
  // User model
  User: {
    create: async (userData) => {
      const { email, password, name, role = 'user' } = userData;
      const sql = `
        INSERT INTO users (email, password, name, role) 
        VALUES (?, ?, ?, ?)
      `;
      const id = await dbUtils.run(sql, [email, password, name, role]);
      return { id, email, name, role };
    },

    findByEmail: async (email) => {
      return await dbUtils.get('SELECT * FROM users WHERE email = ?', [email]);
    },

    findById: async (id) => {
      return await dbUtils.get('SELECT id, email, name, role, created_at FROM users WHERE id = ?', [id]);
    },

    update: async (id, updates) => {
      const fields = [];
      const values = [];
      
      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined) {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      });
      
      if (fields.length === 0) return null;
      
      values.push(id);
      const sql = `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
      await dbUtils.run(sql, values);
      return await models.User.findById(id);
    }
  },

  // Client model
  Client: {
    create: async (clientData) => {
      const { user_id, name, email, phone, address, city, status = 'prospect', notes } = clientData;
      const sql = `
        INSERT INTO clients (user_id, name, email, phone, address, city, status, notes) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const id = await dbUtils.run(sql, [user_id, name, email, phone, address, city, status, notes]);
      return await models.Client.findById(id);
    },

    findById: async (id) => {
      return await dbUtils.get('SELECT * FROM clients WHERE id = ?', [id]);
    },

    findByUserId: async (user_id) => {
      return await dbUtils.all('SELECT * FROM clients WHERE user_id = ? ORDER BY created_at DESC', [user_id]);
    },

    update: async (id, updates) => {
      const fields = [];
      const values = [];
      
      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined) {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      });
      
      if (fields.length === 0) return null;
      
      values.push(id);
      const sql = `UPDATE clients SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
      await dbUtils.run(sql, values);
      return await models.Client.findById(id);
    },

    delete: async (id) => {
      return await dbUtils.run('DELETE FROM clients WHERE id = ?', [id]);
    }
  },

  // Project model
  Project: {
    create: async (projectData) => {
      const { user_id, client_id, name, description, template = 'basic', status = 'draft', price } = projectData;
      const sql = `
        INSERT INTO projects (user_id, client_id, name, description, template, status, price) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      const id = await dbUtils.run(sql, [user_id, client_id, name, description, template, status, price]);
      return await models.Project.findById(id);
    },

    findById: async (id) => {
      return await dbUtils.get(`
        SELECT p.*, c.name as client_name, c.email as client_email 
        FROM projects p
        LEFT JOIN clients c ON p.client_id = c.id
        WHERE p.id = ?
      `, [id]);
    },

    findByUserId: async (user_id) => {
      return await dbUtils.all(`
        SELECT p.*, c.name as client_name 
        FROM projects p
        LEFT JOIN clients c ON p.client_id = c.id
        WHERE p.user_id = ? 
        ORDER BY p.created_at DESC
      `, [user_id]);
    },

    update: async (id, updates) => {
      const fields = [];
      const values = [];
      
      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined) {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      });
      
      if (fields.length === 0) return null;
      
      values.push(id);
      const sql = `UPDATE projects SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
      await dbUtils.run(sql, values);
      return await models.Project.findById(id);
    },

    delete: async (id) => {
      return await dbUtils.run('DELETE FROM projects WHERE id = ?', [id]);
    }
  },

  // Activity Log model
  ActivityLog: {
    create: async (logData) => {
      const { user_id, action, entity_type, entity_id, details } = logData;
      const sql = `
        INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details) 
        VALUES (?, ?, ?, ?, ?)
      `;
      return await dbUtils.run(sql, [user_id, action, entity_type, entity_id, details]);
    },

    findByUserId: async (user_id, limit = 50) => {
      return await dbUtils.all(`
        SELECT * FROM activity_logs 
        WHERE user_id = ? 
        ORDER BY created_at DESC 
        LIMIT ?
      `, [user_id, limit]);
    }
  }
};

module.exports = { db, dbUtils, models };
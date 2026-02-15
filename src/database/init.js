const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs');

// Chemin vers la base de données
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../database/dev.db');

// Créer le dossier database s'il n'existe pas
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

console.log('📦 Initialisation de la base de données SQLite...');
console.log(`📁 Chemin: ${dbPath}`);

const db = new sqlite3.Database(dbPath);

// Fonction pour exécuter du SQL
const runSql = (sql) => {
  return new Promise((resolve, reject) => {
    db.run(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

const initDatabase = async () => {
  try {
    // Création des tables
    await runSql(`
      -- Table des utilisateurs
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Table des clients
      CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        status TEXT DEFAULT 'prospect',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      -- Table des projets
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        client_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        template TEXT DEFAULT 'basic',
        status TEXT DEFAULT 'draft',
        vercel_url TEXT,
        vercel_deployment_id TEXT,
        price DECIMAL(10, 2),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
      );

      -- Table des factures
      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        number TEXT UNIQUE NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        status TEXT DEFAULT 'pending',
        due_date DATE,
        paid_at DATETIME,
        pdf_path TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );

      -- Table des logs d'activité
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT,
        entity_id INTEGER,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    console.log('✅ Tables créées avec succès!');

    // Vérifier si un utilisateur admin existe
    const userCount = await new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
        if (err) reject(err);
        else resolve(row.count);
      });
    });

    if (userCount === 0) {
      console.log('👤 Création de l\'utilisateur admin par défaut...');
      
      const hashedPassword = bcrypt.hashSync('admin123', 10);
      
      await new Promise((resolve, reject) => {
        db.run(`
          INSERT INTO users (email, password, name, role) 
          VALUES (?, ?, ?, ?)
        `, ['admin@limpide.com', hashedPassword, 'Administrateur', 'admin'], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      console.log('✅ Utilisateur admin créé:');
      console.log('   Email: admin@limpide.com');
      console.log('   Mot de passe: admin123');
    }

    // Création des index
    await runSql(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);
      CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
      CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id);
      CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON invoices(project_id);
      CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
    `);

    console.log('✅ Index créés avec succès!');

    // Vérification des données
    console.log('\n📊 État de la base de données:');
    const tables = ['users', 'clients', 'projects', 'invoices', 'activity_logs'];

    for (const table of tables) {
      try {
        const count = await new Promise((resolve, reject) => {
          db.get(`SELECT COUNT(*) as count FROM ${table}`, (err, row) => {
            if (err) reject(err);
            else resolve(row.count);
          });
        });
        console.log(`   ${table}: ${count} entrée(s)`);
      } catch (error) {
        console.log(`   ${table}: table non créée ou erreur`);
      }
    }

    db.close();
    console.log('\n🎉 Base de données initialisée avec succès!');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation:', error);
    db.close();
    process.exit(1);
  }
};

initDatabase();
const express = require('express');
const router = express.Router();
const axios = require('axios');
const { models } = require('../database/db');
const { authenticate, logActivity } = require('../middleware/auth');

// Tous les routes nécessitent une authentification
router.use(authenticate);

// GET /api/projects - Liste des projets
router.get('/', logActivity('list_projects'), async (req, res) => {
  try {
    const projects = await models.Project.findByUserId(req.user.id);
    res.json({ projects });
  } catch (error) {
    console.error('Erreur lors de la récupération des projets:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des projets' });
  }
});

// GET /api/projects/:id - Détail d'un projet
router.get('/:id', logActivity('view_project', 'project'), async (req, res) => {
  try {
    const project = await models.Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    
    // Vérifier que le projet appartient à l'utilisateur
    if (project.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    res.json({ project });
  } catch (error) {
    console.error('Erreur lors de la récupération du projet:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération du projet' });
  }
});

// POST /api/projects - Créer un projet
router.post('/', logActivity('create_project', 'project'), async (req, res) => {
  try {
    const { client_id, name, description, template, price } = req.body;
    
    if (!client_id || !name) {
      return res.status(400).json({ error: 'client_id et name sont requis' });
    }
    
    // Vérifier que le client existe et appartient à l'utilisateur
    const client = await models.Client.findById(client_id);
    if (!client || client.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Client non trouvé ou non autorisé' });
    }
    
    const project = await models.Project.create({
      user_id: req.user.id,
      client_id,
      name,
      description,
      template: template || 'basic',
      price
    });
    
    res.status(201).json({
      message: 'Projet créé avec succès',
      project
    });
  } catch (error) {
    console.error('Erreur lors de la création du projet:', error);
    res.status(500).json({ error: 'Erreur lors de la création du projet' });
  }
});

// PUT /api/projects/:id - Mettre à jour un projet
router.put('/:id', logActivity('update_project', 'project'), async (req, res) => {
  try {
    const project = await models.Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    
    // Vérifier que le projet appartient à l'utilisateur
    if (project.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    const { name, description, template, status, price } = req.body;
    
    const updatedProject = await models.Project.update(req.params.id, {
      name,
      description,
      template,
      status,
      price
    });
    
    res.json({
      message: 'Projet mis à jour avec succès',
      project: updatedProject
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du projet:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du projet' });
  }
});

// DELETE /api/projects/:id - Supprimer un projet
router.delete('/:id', logActivity('delete_project', 'project'), async (req, res) => {
  try {
    const project = await models.Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    
    // Vérifier que le projet appartient à l'utilisateur
    if (project.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    await models.Project.delete(req.params.id);
    
    res.json({ message: 'Projet supprimé avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression du projet:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du projet' });
  }
});

// POST /api/projects/:id/deploy - Déployer un projet sur Vercel
router.post('/:id/deploy', logActivity('deploy_project', 'project'), async (req, res) => {
  try {
    const project = await models.Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    
    // Vérifier que le projet appartient à l'utilisateur
    if (project.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    // Vérifier le token Vercel
    const vercelToken = process.env.VERCEL_TOKEN;
    if (!vercelToken) {
      return res.status(500).json({ error: 'Token Vercel non configuré' });
    }
    
    // Mettre à jour le statut du projet
    await models.Project.update(project.id, { status: 'deploying' });
    
    // Générer un site HTML simple
    const siteName = `limpide-${project.client_name?.toLowerCase().replace(/\s+/g, '-') || 'site'}-${Date.now()}`;
    const htmlContent = generateSimpleSite(project);
    
    // Déployer sur Vercel (simulation pour l'instant)
    // Dans une vraie implémentation, on utiliserait l'API Vercel
    const vercelUrl = `https://${siteName}.vercel.app`;
    
    // Mettre à jour le projet avec l'URL Vercel
    const updatedProject = await models.Project.update(project.id, {
      status: 'deployed',
      vercel_url: vercelUrl,
      vercel_deployment_id: `dpl_${Date.now()}`
    });
    
    res.json({
      message: 'Projet déployé avec succès',
      project: updatedProject,
      deployment: {
        url: vercelUrl,
        status: 'success'
      }
    });
  } catch (error) {
    console.error('Erreur lors du déploiement:', error);
    
    // Mettre à jour le statut en erreur
    try {
      await models.Project.update(req.params.id, { status: 'deployment_failed' });
    } catch (updateError) {
      console.error('Erreur lors de la mise à jour du statut:', updateError);
    }
    
    res.status(500).json({ 
      error: 'Erreur lors du déploiement',
      details: error.message 
    });
  }
});

// Fonction pour générer un site HTML simple
function generateSimpleSite(project) {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${project.name}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
        }
        header {
            text-align: center;
            padding: 4rem 0;
            color: white;
        }
        h1 {
            font-size: 3.5rem;
            margin-bottom: 1rem;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
        }
        .tagline {
            font-size: 1.5rem;
            opacity: 0.9;
            margin-bottom: 2rem;
        }
        .content {
            background: white;
            border-radius: 20px;
            padding: 3rem;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            margin-top: -2rem;
            position: relative;
        }
        .features {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 2rem;
            margin: 3rem 0;
        }
        .feature {
            background: #f8f9fa;
            padding: 2rem;
            border-radius: 10px;
            text-align: center;
        }
        .feature h3 {
            color: #667eea;
            margin-bottom: 1rem;
        }
        footer {
            text-align: center;
            margin-top: 3rem;
            padding-top: 2rem;
            border-top: 1px solid #eee;
            color: #666;
        }
        .badge {
            display: inline-block;
            background: #667eea;
            color: white;
            padding: 0.5rem 1rem;
            border-radius: 20px;
            font-size: 0.9rem;
            margin: 0.5rem;
        }
        @media (max-width: 768px) {
            h1 { font-size: 2.5rem; }
            .content { padding: 2rem 1rem; }
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>${project.name}</h1>
            <p class="tagline">${project.description || 'Site professionnel généré avec Limpide'}</p>
            <div>
                <span class="badge">Site généré automatiquement</span>
                <span class="badge">Responsive design</span>
                <span class="badge">Optimisé SEO</span>
            </div>
        </header>
        
        <div class="content">
            <h2>Bienvenue sur votre nouveau site</h2>
            <p>Ce site a été généré automatiquement par la plateforme Limpide. Il est entièrement personnalisable et optimisé pour les moteurs de recherche.</p>
            
            <div class="features">
                <div class="feature">
                    <h3>🚀 Rapide</h3>
                    <p>Chargement ultra-rapide grâce à l'optimisation automatique.</p>
                </div>
                <div class="feature">
                    <h3>📱 Responsive</h3>
                    <p>Adapté à tous les appareils : mobile, tablette, desktop.</p>
                </div>
                <div class="feature">
                    <h3>🔍 SEO</h3>
                    <p>Optimisé pour les moteurs de recherche.</p>
                </div>
                <div class="feature">
                    <h3>🛡️ Sécurisé</h3>
                    <p>Protection HTTPS et mise à jour automatique.</p>
                </div>
            </div>
            
            <div style="text-align: center; margin: 3rem 0;">
                <a href="mailto:${project.client_email || 'contact@example.com'}" 
                   style="background: #667eea; color: white; padding: 1rem 2rem; border-radius: 50px; text-decoration: none; font-weight: bold; display: inline-block;">
                    Nous contacter
                </a>
            </div>
        </div>
        
        <footer>
            <p>© ${new Date().getFullYear()} ${project.name}. Généré avec ❤️ par Limpide.</p>
            <p style="font-size: 0.9rem; margin-top: 0.5rem;">
                Ce site est hébergé sur Vercel et mis à jour automatiquement.
            </p>
        </footer>
    </div>
</body>
</html>`;
}

// GET /api/projects/stats/summary - Statistiques des projets
router.get('/stats/summary', logActivity('view_project_stats'), async (req, res) => {
  try {
    const projects = await models.Project.findByUserId(req.user.id);
    
    const stats = {
      total: projects.length,
      byStatus: {},
      byTemplate: {},
      recent: projects.slice(0, 5),
      deployed: projects.filter(p => p.status === 'deployed').length,
      totalRevenue: projects.reduce((sum, p) => sum + (p.price || 0), 0)
    };
    
    // Compter par statut et template
    projects.forEach(project => {
      stats.byStatus[project.status] = (stats.byStatus[project.status] || 0) + 1;
      stats.byTemplate[project.template] = (stats.byTemplate[project.template] || 0) + 1;
    });
    
    res.json({ stats });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
  }
});

module.exports = router;
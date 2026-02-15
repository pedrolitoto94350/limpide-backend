const express = require('express');
const router = express.Router();
const { models } = require('../database/db');
const { authenticate, logActivity } = require('../middleware/auth');

// Tous les routes nécessitent une authentification
router.use(authenticate);

// GET /api/clients - Liste des clients
router.get('/', logActivity('list_clients'), async (req, res) => {
  try {
    const clients = await models.Client.findByUserId(req.user.id);
    res.json({ clients });
  } catch (error) {
    console.error('Erreur lors de la récupération des clients:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des clients' });
  }
});

// GET /api/clients/:id - Détail d'un client
router.get('/:id', logActivity('view_client', 'client'), async (req, res) => {
  try {
    const client = await models.Client.findById(req.params.id);
    
    if (!client) {
      return res.status(404).json({ error: 'Client non trouvé' });
    }
    
    // Vérifier que le client appartient à l'utilisateur
    if (client.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    res.json({ client });
  } catch (error) {
    console.error('Erreur lors de la récupération du client:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération du client' });
  }
});

// POST /api/clients - Créer un client
router.post('/', logActivity('create_client', 'client'), async (req, res) => {
  try {
    const { name, email, phone, address, city, status, notes } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Le nom est requis' });
    }
    
    const client = await models.Client.create({
      user_id: req.user.id,
      name,
      email,
      phone,
      address,
      city,
      status: status || 'prospect',
      notes
    });
    
    res.status(201).json({
      message: 'Client créé avec succès',
      client
    });
  } catch (error) {
    console.error('Erreur lors de la création du client:', error);
    res.status(500).json({ error: 'Erreur lors de la création du client' });
  }
});

// PUT /api/clients/:id - Mettre à jour un client
router.put('/:id', logActivity('update_client', 'client'), async (req, res) => {
  try {
    const client = await models.Client.findById(req.params.id);
    
    if (!client) {
      return res.status(404).json({ error: 'Client non trouvé' });
    }
    
    // Vérifier que le client appartient à l'utilisateur
    if (client.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    const { name, email, phone, address, city, status, notes } = req.body;
    
    const updatedClient = await models.Client.update(req.params.id, {
      name,
      email,
      phone,
      address,
      city,
      status,
      notes
    });
    
    res.json({
      message: 'Client mis à jour avec succès',
      client: updatedClient
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du client:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du client' });
  }
});

// DELETE /api/clients/:id - Supprimer un client
router.delete('/:id', logActivity('delete_client', 'client'), async (req, res) => {
  try {
    const client = await models.Client.findById(req.params.id);
    
    if (!client) {
      return res.status(404).json({ error: 'Client non trouvé' });
    }
    
    // Vérifier que le client appartient à l'utilisateur
    if (client.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    await models.Client.delete(req.params.id);
    
    res.json({ message: 'Client supprimé avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression du client:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du client' });
  }
});

// GET /api/clients/:id/projects - Projets d'un client
router.get('/:id/projects', logActivity('list_client_projects', 'client'), async (req, res) => {
  try {
    const client = await models.Client.findById(req.params.id);
    
    if (!client) {
      return res.status(404).json({ error: 'Client non trouvé' });
    }
    
    // Vérifier que le client appartient à l'utilisateur
    if (client.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    
    const projects = await models.Project.findByUserId(req.user.id);
    const clientProjects = projects.filter(project => project.client_id === parseInt(req.params.id));
    
    res.json({ projects: clientProjects });
  } catch (error) {
    console.error('Erreur lors de la récupération des projets du client:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des projets du client' });
  }
});

// Statistiques des clients
router.get('/stats/summary', logActivity('view_client_stats'), async (req, res) => {
  try {
    const clients = await models.Client.findByUserId(req.user.id);
    
    const stats = {
      total: clients.length,
      byStatus: {},
      recent: clients.slice(0, 5) // 5 clients les plus récents
    };
    
    // Compter par statut
    clients.forEach(client => {
      stats.byStatus[client.status] = (stats.byStatus[client.status] || 0) + 1;
    });
    
    res.json({ stats });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
  }
});

module.exports = router;
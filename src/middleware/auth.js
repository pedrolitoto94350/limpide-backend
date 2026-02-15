const jwt = require('jsonwebtoken');
const { models } = require('../database/db');

// Middleware d'authentification
const authenticate = async (req, res, next) => {
  try {
    // Récupérer le token depuis l'en-tête Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token d\'authentification manquant' });
    }

    const token = authHeader.split(' ')[1];
    
    // Vérifier le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Vérifier que l'utilisateur existe toujours
    const user = await models.User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'Utilisateur non trouvé' });
    }

    // Ajouter l'utilisateur à la requête
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token invalide' });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expiré' });
    }
    
    console.error('Erreur d\'authentification:', error);
    return res.status(500).json({ error: 'Erreur d\'authentification' });
  }
};

// Middleware pour vérifier les rôles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    next();
  };
};

// Middleware pour logger l'activité
const logActivity = (action, entityType = null) => {
  return async (req, res, next) => {
    // Sauvegarder la fonction res.json originale
    const originalJson = res.json;
    
    // Override pour intercepter la réponse
    res.json = function(data) {
      // Restaurer la fonction originale
      res.json = originalJson;
      
      // Loguer l'activité après l'envoi de la réponse
      if (req.user && res.statusCode < 400) { // Seulement si succès
        try {
          const entityId = req.params.id || null;
          const details = JSON.stringify({
            method: req.method,
            path: req.path,
            statusCode: res.statusCode
          });
          
          models.ActivityLog.create({
            user_id: req.user.id,
            action,
            entity_type: entityType,
            entity_id: entityId,
            details
          });
        } catch (error) {
          console.error('Erreur lors du log d\'activité:', error);
        }
      }
      
      // Appeler la fonction originale
      return originalJson.call(this, data);
    };
    
    next();
  };
};

module.exports = {
  authenticate,
  authorize,
  logActivity
};
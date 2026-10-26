// Build route middleware for one role; mount it after requireAuth so the session is available.
const requireRole = (role) => (req, res, next) => {
  if (req.session.role !== role) {
    return res.status(403).json({ message: "You do not have permission to access this resource" });
  }

  next();
};

module.exports = requireRole;

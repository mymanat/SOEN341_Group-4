const requireRecruiter = (req, res, next) => {
  if (req.session.role !== "RECRUITER") {
    return res.status(403).json({ message: "Recruiter access required" });
  }

  next();
};

module.exports = requireRecruiter;

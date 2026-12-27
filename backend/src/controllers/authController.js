function createAuthController(authService) {
  return {
    async login(req, res) {
      res.json({ data: await authService.login(req.validated.body) });
    },
  };
}

module.exports = { createAuthController };

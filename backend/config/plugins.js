module.exports = ({ env }) => ({
  'users-permissions': {
    config: {
      jwt: {
        expiresIn: env('JWT_EXPIRES_IN', '7d'),
      },
      // fullName is the only profile field we added to the user model.
      register: {
        allowedFields: ['fullName'],
      },
    },
  },
});

// All backend settings, read from environment variables in one place.
// Locally they come from backend/.env; when hosted, the host sets them.

const config = {
  port: process.env.PORT || 4000,
};

export default config;

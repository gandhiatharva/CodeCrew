// All backend settings, read from environment variables in one place.
// Locally they come from backend/.env; when hosted, they are set in the host's dashboard.

const config = {
  port: process.env.PORT || 4000,

  // Address of the frontend. Only this origin is allowed to connect (CORS).
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
};

export default config;

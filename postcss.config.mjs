// The current interface uses authored CSS and does not require a PostCSS plugin.
// Keeping this config explicit prevents platform-specific Tailwind native
// bindings from being loaded during local production builds.
const config = { plugins: {} };

export default config;

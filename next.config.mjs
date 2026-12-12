export default {
  reactStrictMode: true,
  // pdf.js can try to load the optional "canvas" package; the browser does not need it.
  webpack: (config) => { config.resolve.alias.canvas = false; return config; },
};

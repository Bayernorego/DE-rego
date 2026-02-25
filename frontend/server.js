/**
 * DE-REGO — Node.js Frontend Server
 * Serves static HTML/CSS/JS files with compression & security headers
 * For local development and as a Vercel-compatible server
 */

const express = require('express');
const path = require('path');
const compression = require('compression');
const helmet = require('helmet');

const app = express();
const PORT = process.env.PORT || 3000;

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://js.paystack.co", "https://fonts.googleapis.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      connectSrc: ["'self'", "https://api.derego.com", "https://api.paystack.co"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Compression for performance
app.use(compression());

// Cache static assets
app.use('/css', express.static(path.join(__dirname, 'css'), {
  maxAge: '1y',
  etag: true,
}));
app.use('/js', express.static(path.join(__dirname, 'js'), {
  maxAge: '1y',
  etag: true,
}));

// Serve static files
app.use(express.static(__dirname, { index: false }));

// Page routes
const pages = {
  '/': 'index.html',
  '/menu': 'menu.html',
  '/cart': 'cart.html',
  '/auth': 'auth.html',
  '/dashboard': 'dashboard.html',
};

Object.entries(pages).forEach(([route, file]) => {
  app.get(route, (req, res) => {
    res.sendFile(path.join(__dirname, file));
  });
});

// 404
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🍽️  DE-Rego Restaurant Frontend`);
  console.log(`✅  Running at: http://localhost:${PORT}`);
  console.log(`📄  Pages:`);
  console.log(`    Home:      http://localhost:${PORT}/`);
  console.log(`    Menu:      http://localhost:${PORT}/menu`);
  console.log(`    Cart:      http://localhost:${PORT}/cart`);
  console.log(`    Auth:      http://localhost:${PORT}/auth`);
  console.log(`    Dashboard: http://localhost:${PORT}/dashboard\n`);
});

module.exports = app;

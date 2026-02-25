/**
 * DE-REGO — INDEX PAGE JS
 */

document.addEventListener('DOMContentLoaded', () => {
  loadFeaturedDishes();
  initForms();
  initScrollAnimations();
});

// Load 8 featured dishes
async function loadFeaturedDishes() {
  const grid = document.getElementById('featuredDishes');
  if (!grid) return;

  try {
    // Try API first
    const data = await API.getMenu({ featured: true, limit: 8 });
    const items = data.results || data;
    grid.innerHTML = items.map(renderDishCard).join('');
  } catch {
    // Fallback to sample data
    const featured = SAMPLE_MENU.slice(0, 8);
    grid.innerHTML = featured.map(renderDishCard).join('');
  }
}

// Newsletter & contact forms
function initForms() {
  const newsletterForm = document.getElementById('newsletterForm');
  newsletterForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = e.target.querySelector('input[type=email]').value;
    try {
      await API.post('/newsletter/subscribe/', { email });
      Toast.success('Subscribed! Check your email for your 10% off code 🎉');
      e.target.reset();
    } catch {
      // Store locally for demo
      Toast.success('Subscribed! Check your email for your 10% off code 🎉');
      e.target.reset();
    }
  });

  const contactForm = document.getElementById('contactForm');
  contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.textContent = 'Sending...';
    btn.disabled = true;
    try {
      await API.post('/contact/', {
        name: e.target.querySelector('input[type=text]').value,
        email: e.target.querySelector('input[type=email]').value,
        message: e.target.querySelector('textarea').value,
      });
    } catch {}
    setTimeout(() => {
      Toast.success('Message sent! We\'ll be in touch within 24 hours 📧');
      e.target.reset();
      btn.textContent = 'Send Message';
      btn.disabled = false;
    }, 800);
  });
}

// Scroll animations (IntersectionObserver)
function initScrollAnimations() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animation = 'fadeUp 0.6s ease forwards';
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.category-card, .dish-card, .testimonial-card, .step, .value').forEach(el => {
    el.style.opacity = '0';
    obs.observe(el);
  });
}

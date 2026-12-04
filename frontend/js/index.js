import getUserDataFromToken, { clearUserSession } from './decoder_token.js';

const server_url = `http://localhost:5089/`;

function createSession(user) {
  if (!user) {
    sessionStorage.removeItem('userSession');
    return null;
  }

  const session = {
    isAuthenticated: true,
    id: user.id,
    login: user.login,
    email: user.email,
    roles: user.roles,
    token: user.token,
    startedAt: new Date().toISOString()
  };

  sessionStorage.setItem('userSession', JSON.stringify(session));
  return session;
}

function renderHeaderSession(session) {
  const sessionInfo = document.getElementById('userSessionInfo');
  const logoutBtn = document.getElementById('logoutBtn');

  if (!sessionInfo) return;

  if (session && session.isAuthenticated) {
    const rolesText = session.roles.length ? ` (${session.roles.join(', ')})` : '';
    sessionInfo.textContent = `Сесія: ${session.login || session.email || 'Користувач'}${rolesText}`;
    if (logoutBtn) {
      logoutBtn.style.display = 'inline-block';
      logoutBtn.onclick = () => {
        clearUserSession('token');
        window.location.reload();
      };
    }
  } else {
    sessionInfo.textContent = 'Гість';
    if (logoutBtn) {
      logoutBtn.style.display = 'none';
    }
  }
}

async function get_products(token) {
  try {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(server_url + 'api/products', {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : (data.value ?? []);
  } catch (error) {
    console.error('Помилка запиту товарів:', error);
    return [];
  }
}

async function add_products(products) {
  const div_products = document.getElementById('products');
  if (!div_products) return;

  div_products.innerHTML = '';

  if (!products || products.length === 0) {
    div_products.innerHTML = '<p style="color: #94a3b8;">Товарів поки немає.</p>';
    return;
  }

  products.forEach((product) => {
    const imgSrc =
      product.productImages && product.productImages.length > 0
        ? product.productImages[0].imageUrl
        : 'default.jpeg';

    const card = `
      <article class="product-card">
        <div class="product-img-wrap">
          <img src="./img/${imgSrc}" alt="${product.name}" onerror="this.src='./img/default.jpeg'">
        </div>
        <div class="product-body">
          <h4 class="product-title">${product.name}</h4>
          <p class="product-desc">${product.description ?? ''}</p>
          <div class="product-meta">
            <span class="product-price">${product.price} ₴</span>
            <span class="product-qty">В наявності: ${product.quantity}</span>
          </div>
          <button type="button" class="add-cart-btn">Add to Cart</button>
        </div>
      </article>
    `;
    div_products.innerHTML += card;
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = getUserDataFromToken('token');
  const session = createSession(user);
  renderHeaderSession(session);

  const products = await get_products(session?.token);
  await add_products(products);
});
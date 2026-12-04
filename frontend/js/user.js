import getUserDataFromToken, { clearUserSession } from './decoder_token.js';

const server_url = `http://localhost:5089/`;

const btn_login = document.getElementById('login');
const btn_reg = document.getElementById('register');
const authForm = document.getElementById('authForm');
const usernameGroup = document.getElementById('usernameGroup');
const submitAuthBtn = document.getElementById('submitAuthBtn');
const authMessage = document.getElementById('authMessage');
const sessionStatus = document.getElementById('sessionStatus');
const logoutBtn = document.getElementById('logoutBtn');

let mode = 'login'; // 'login' | 'register'

function setMessage(text, type = 'info') {
  if (!authMessage) return;
  authMessage.textContent = text;
  authMessage.className = `message message-${type}`;
}

function setMode(newMode) {
  mode = newMode;
  if (mode === 'login') {
    btn_login?.classList.add('active');
    btn_reg?.classList.remove('active');
    if (usernameGroup) usernameGroup.style.display = 'none';
    if (submitAuthBtn) submitAuthBtn.textContent = 'Увійти';
  } else {
    btn_reg?.classList.add('active');
    btn_login?.classList.remove('active');
    if (usernameGroup) usernameGroup.style.display = 'flex';
    if (submitAuthBtn) submitAuthBtn.textContent = 'Зареєструватися';
  }
  setMessage('');
}

function renderSession() {
  const user = getUserDataFromToken('token');

  if (user && !user.isExpired) {
    sessionStorage.setItem(
      'userSession',
      JSON.stringify({
        isAuthenticated: true,
        id: user.id,
        login: user.login,
        email: user.email,
        roles: user.roles,
        token: user.token
      })
    );

    if (sessionStatus) {
      sessionStatus.innerHTML = `
        <p><span class="badge badge-active">Активна сесія</span></p>
        <p><strong>Логін:</strong> ${user.login ?? '—'}</p>
        <p><strong>Email:</strong> ${user.email ?? '—'}</p>
        <p><strong>Ролі:</strong> ${user.roles.length ? user.roles.join(', ') : 'User'}</p>
      `;
    }

    if (logoutBtn) {
      logoutBtn.style.display = 'inline-block';
      logoutBtn.onclick = () => {
        clearUserSession('token');
        renderSession();
        setMessage('Сесію завершено.', 'info');
      };
    }
  } else {
    if (sessionStatus) {
      sessionStatus.innerHTML = `
        <p><span class="badge badge-guest">Не авторизовано</span></p>
        <p class="muted-text">Увійдіть або зареєструйтесь, щоб створити сесію.</p>
      `;
    }
    if (logoutBtn) {
      logoutBtn.style.display = 'none';
    }
  }
}

async function get_token(email, password) {
  const res = await fetch(server_url + 'api/users/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email,
      password
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Помилка входу (статус ${res.status})`);
  }

  return data.token;
}

async function login(email, password) {
  try {
    setMessage('Виконується вхід...', 'info');
    const token = await get_token(email, password);
    if (!token) {
      throw new Error('Сервер не повернув токен');
    }

    localStorage.setItem('token', token);
    renderSession();
    setMessage('Вхід успішний! Сесію створено.', 'success');
  } catch (err) {
    console.error('Login error:', err);
    setMessage(err.message || 'Помилка авторизації', 'error');
  }
}

async function register(email, password, userName = '') {
  try {
    setMessage('Реєстрація користувача...', 'info');
    const finalUserName = userName.trim() || email.split('@')[0];

    const res = await fetch(server_url + 'api/users/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userName: finalUserName,
        email,
        password
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.message || `Помилка реєстрації (статус ${res.status})`);
    }

    if (data.token) {
      localStorage.setItem('token', data.token);
      renderSession();
      setMessage('Користувача додано до бази! Сесію створено.', 'success');
    } else {
      setMessage('Користувача успішно зареєстровано! Тепер виконайте вхід.', 'success');
      setMode('login');
    }
  } catch (err) {
    console.error('Register error:', err);
    setMessage(err.message || 'Помилка реєстрації', 'error');
  }
}

btn_login?.addEventListener('click', () => setMode('login'));
btn_reg?.addEventListener('click', () => setMode('register'));

authForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('inputEmail')?.value.trim();
  const password = document.getElementById('inputPassword')?.value;
  const userName = document.getElementById('inputUsername')?.value.trim() || '';

  if (!email || !password) {
    setMessage('Заповніть email та пароль.', 'error');
    return;
  }

  if (mode === 'login') {
    await login(email, password);
  } else {
    await register(email, password, userName);
  }
});

setMode('login');
renderSession();
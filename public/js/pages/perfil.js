let currentProfileTab = 'personal';

async function renderPerfil(container) {
  try {
    const [profileResponse, preferencesResponse] = await Promise.all([
      fetch('/api/profile'),
      fetch('/api/preferences')
    ]);
    if (!profileResponse.ok || !preferencesResponse.ok) {
      throw new Error('No se pudo cargar el perfil');
    }
    const user = await profileResponse.json();
    const preferences = await preferencesResponse.json();
    applyPreferences(preferences);
    const escape = value => String(value || '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Perfil de usuario</h1>
          <div class="page-subtitle">Visualiza y actualiza tu información personal.</div>
        </div>
      </div>
      <div class="profile-layout">
        <nav class="profile-nav" aria-label="Secciones del perfil">
          <button class="profile-nav-button ${currentProfileTab === 'personal' ? 'active' : ''}" type="button" data-profile-tab="personal" ${currentProfileTab === 'personal' ? 'aria-current="page"' : ''}>Información personal</button>
          <button class="profile-nav-button ${currentProfileTab === 'preferences' ? 'active' : ''}" type="button" data-profile-tab="preferences" ${currentProfileTab === 'preferences' ? 'aria-current="page"' : ''}>Preferencias</button>
        </nav>
        <div class="profile-content">
          ${currentProfileTab === 'personal' ? `
            <section class="table-card profile-panel">
              <h2 class="modal-section-title">Información personal</h2>
              <form id="profile-form">
                <div class="modal-grid-2">
                  <div class="form-group"><label>Nombres *</label><input id="profile-names" class="form-control" value="${escape(user.nombres)}" required></div>
                  <div class="form-group"><label>Apellidos *</label><input id="profile-surnames" class="form-control" value="${escape(user.apellidos)}" required></div>
                  <div class="form-group"><label>Correo electrónico *</label><input id="profile-email" type="email" class="form-control" value="${escape(user.correo)}" required></div>
                  <div class="form-group"><label>DNI</label><input class="form-control" value="${escape(user.dni)}" disabled></div>
                  <div class="form-group"><label>Rol</label><input class="form-control" value="${escape(user.rol)}" disabled></div>
                  <div class="form-group"><label>Área/Servicio</label><input class="form-control" value="${escape(user.area)}" disabled></div>
                </div>
                <div class="modal-actions"><button class="btn-submit-navy" type="submit">Guardar cambios</button></div>
              </form>
            </section>
            <section class="table-card profile-panel">
              <h2 class="modal-section-title">Cambiar contraseña</h2>
              <form id="profile-password-form">
                <div class="form-group"><label>Contraseña actual *</label><div class="password-input-wrap"><input id="profile-current-password" type="password" class="form-control" autocomplete="current-password" required>${passwordToggleMarkup('profile-current-password')}</div></div>
                <div class="form-group"><label>Nueva contraseña (mínimo 12 caracteres) *</label><div class="password-input-wrap"><input id="profile-new-password" type="password" class="form-control" minlength="12" autocomplete="new-password" required>${passwordToggleMarkup('profile-new-password')}</div></div>
                <div class="form-group"><label>Confirmar nueva contraseña *</label><div class="password-input-wrap"><input id="profile-confirm-password" type="password" class="form-control" minlength="12" autocomplete="new-password" required>${passwordToggleMarkup('profile-confirm-password')}</div></div>
                <div id="profile-password-error" role="alert" style="display:none;color:#b91c1c;"></div>
                <div class="modal-actions"><button class="btn-submit-navy" type="submit">Actualizar contraseña</button></div>
              </form>
            </section>
          ` : `
            <section class="table-card profile-panel">
              <h2 class="page-title">Preferencias</h2>
              <p class="page-subtitle">Personaliza la configuración de tu experiencia en el sistema.</p>
              <form id="preferences-form">
                <div class="modal-section-title">Apariencia</div>
                <div class="form-group"><label for="pref-theme">Tema</label><select id="pref-theme" class="form-control">
                  <option value="light" ${preferences.theme === 'light' ? 'selected' : ''}>Claro</option>
                  <option value="dark" ${preferences.theme === 'dark' ? 'selected' : ''}>Oscuro</option>
                  <option value="system" ${preferences.theme === 'system' ? 'selected' : ''}>Sistema</option>
                </select><small class="preference-hint">Sistema usa una paleta propia de SISLUCMA, independiente de la configuración de tu dispositivo.</small></div>
                <div class="modal-section-title">Notificaciones</div>
                <label><input type="checkbox" id="pref-low-stock" ${preferences.lowStockAlerts ? 'checked' : ''}> Alertas de stock bajo</label><br>
                <label><input type="checkbox" id="pref-expiring" ${preferences.expiringAlerts ? 'checked' : ''}> Productos próximos a vencer</label><br>
                <label><input type="checkbox" id="pref-expired" ${preferences.expiredAlerts ? 'checked' : ''}> Productos vencidos</label>
                <div class="modal-section-title" style="margin-top:16px;">Idioma y formato</div>
                <div class="modal-grid-3">
                  <div class="form-group"><label for="pref-language">Idioma</label><select id="pref-language" class="form-control"><option value="es" ${preferences.language === 'es' ? 'selected' : ''}>Español</option><option value="en" ${preferences.language === 'en' ? 'selected' : ''}>Inglés</option></select></div>
                  <div class="form-group"><label for="pref-date">Formato de fecha</label><select id="pref-date" class="form-control"><option value="DD/MM/YYYY" ${preferences.dateFormat === 'DD/MM/YYYY' ? 'selected' : ''}>DD/MM/AAAA</option><option value="MM/DD/YYYY" ${preferences.dateFormat === 'MM/DD/YYYY' ? 'selected' : ''}>MM/DD/AAAA</option><option value="YYYY-MM-DD" ${preferences.dateFormat === 'YYYY-MM-DD' ? 'selected' : ''}>AAAA-MM-DD</option></select></div>
                  <div class="form-group"><label for="pref-time">Formato de hora</label><select id="pref-time" class="form-control"><option value="24h" ${preferences.timeFormat === '24h' ? 'selected' : ''}>24 horas</option><option value="12h" ${preferences.timeFormat === '12h' ? 'selected' : ''}>12 horas</option></select></div>
                </div>
                <div class="modal-actions"><button class="btn-submit-navy" type="submit">Guardar cambios</button></div>
              </form>
            </section>
          `}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-profile-tab]').forEach(button => {
      button.addEventListener('click', () => {
        currentProfileTab = button.dataset.profileTab;
        renderPerfil(container);
      });
    });

    const profileForm = document.getElementById('profile-form');
    if (profileForm) profileForm.addEventListener('submit', async event => {
      event.preventDefault();
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombres: document.getElementById('profile-names').value,
          apellidos: document.getElementById('profile-surnames').value,
          correo: document.getElementById('profile-email').value
        })
      });
      const result = await response.json();
      if (!response.ok) return alert(result.error || 'No se pudo guardar el perfil');
      currentUser = result;
      document.querySelector('.user-name').textContent = `${result.nombres} ${result.apellidos}`;
      showSuccessModal('Perfil actualizado correctamente');
    });

    const passwordForm = document.getElementById('profile-password-form');
    if (passwordForm) passwordForm.addEventListener('submit', async event => {
      event.preventDefault();
      const error = document.getElementById('profile-password-error');
      const newPassword = document.getElementById('profile-new-password').value;
      if (newPassword !== document.getElementById('profile-confirm-password').value) {
        error.textContent = 'Las contraseñas nuevas no coinciden.';
        error.style.display = 'block';
        return;
      }
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: document.getElementById('profile-current-password').value,
          newPassword
        })
      });
      const result = await response.json();
      if (!response.ok) {
        error.textContent = result.error || 'No se pudo actualizar la contraseña';
        error.style.display = 'block';
        return;
      }
      showSuccessModal('Contraseña actualizada correctamente');
    });

    const preferencesForm = document.getElementById('preferences-form');
    if (preferencesForm) {
      preferencesForm.addEventListener('submit', async event => {
      event.preventDefault();
      const submitButton = preferencesForm.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      try {
        const response = await fetch('/api/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            theme: document.getElementById('pref-theme').value,
            lowStockAlerts: document.getElementById('pref-low-stock').checked,
            expiringAlerts: document.getElementById('pref-expiring').checked,
            expiredAlerts: document.getElementById('pref-expired').checked,
            language: document.getElementById('pref-language').value,
            dateFormat: document.getElementById('pref-date').value,
            timeFormat: document.getElementById('pref-time').value
          })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'No se pudieron guardar las preferencias');
        currentUser.preferences = result;
        applyPreferences(result);
        showSuccessModal('Preferencias guardadas correctamente');
      } catch (error) {
        alert(error.message || 'No se pudieron guardar las preferencias');
      } finally {
        submitButton.disabled = false;
      }
      });
    }
  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error al cargar perfil: ${err.message}</div>`;
  }
}


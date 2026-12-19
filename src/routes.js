// Each route pairs an HTTP method and path with an access rule and controller.
import * as auth from './controllers/authController.js'
import * as bank from './controllers/bankController.js'
import * as settings from './controllers/settingsController.js'
import * as admin from './controllers/adminController.js'

// Registration can be switched off independently of login.
export const routes = {
  'GET /': { access: 'public', handle: auth.home },
  'GET /login': { access: 'public', handle: auth.credentials },
  'POST /login': { access: 'public', handle: auth.credentials },
  'GET /register': { access: 'registration', handle: auth.credentials },
  'POST /register': { access: 'registration', handle: auth.credentials },

  'GET /dashboard': { access: 'user', handle: bank.dashboard },
  'POST /transfer': { access: 'user', handle: bank.moveMoney },

  'GET /settings': { access: 'user', handle: settings.settings },
  'POST /theme': { access: 'user', handle: settings.theme },
  'POST /password': { access: 'user', handle: settings.password },
  'POST /revoke': { access: 'user', handle: settings.revoke },
  'POST /logout': { access: 'user', handle: auth.logout },

  'GET /admin': { access: 'admin', handle: admin.activity },
}

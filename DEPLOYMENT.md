# GitHub Pages deployment

The React frontend is deployed to GitHub Pages. Shared invoices, employee and client records, pricing, vehicle settings, and billing history continue to use the existing Google Apps Script/Sheets backend.

1. Deploy the updated `google-apps-script/Code.gs` as a new Apps Script web app version. Keep its web app URL and spreadsheet access settings.
2. In the GitHub repository, add an Actions secret named `VITE_GOOGLE_SCRIPT_URL` with the deployed Apps Script `/exec` URL.
3. In repository **Settings → Pages**, choose **GitHub Actions** as the build and deployment source.
4. Push to `main` or run **Deploy GitHub Pages** from the Actions tab. The site will be available at `https://shabash01.github.io/maanbilling/`.

GitHub Pages serves only static files; the Apps Script endpoint remains responsible for shared, persistent application data.

## Initial administrator setup

1. In the Apps Script project, open **Project Settings → Script Properties** and add `ADMIN_BOOTSTRAP_TOKEN` with a long, unique, temporary value. Do not put this token in the repository or a frontend environment variable.
2. Deploy `google-apps-script/Code.gs` as a new Web App version, keeping the existing `/exec` URL.
3. Open `https://shabash01.github.io/maanbilling/admin/Password/`, enter the one-time token, and create the administrator login. The backend deletes the token after a successful creation. A new token must be configured by a project editor before another administrator can be bootstrapped.
4. Sign in, open **Administration → Employee Management → User Accounts**, and create or update manager accounts there.

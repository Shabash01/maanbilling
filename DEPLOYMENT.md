# GitHub Pages deployment

The React frontend is deployed to GitHub Pages. Shared invoices, employee and client records, pricing, vehicle settings, and billing history continue to use the existing Google Apps Script/Sheets backend.

1. Deploy the updated `google-apps-script/Code.gs` as a new Apps Script web app version. Keep its web app URL and spreadsheet access settings.
2. In the GitHub repository, add an Actions secret named `VITE_GOOGLE_SCRIPT_URL` with the deployed Apps Script `/exec` URL.
3. In repository **Settings → Pages**, choose **GitHub Actions** as the build and deployment source.
4. Push to `main` or run **Deploy GitHub Pages** from the Actions tab. The site will be available at `https://shabash01.github.io/maanbilling/`.

GitHub Pages serves only static files; the Apps Script endpoint remains responsible for shared, persistent application data.

# Uploaded landing page integration

The supplied Vite production build is hosted independently of the existing Next.js dashboard to avoid CSS and runtime conflicts. Its Dashboard links target `/dashboard`, which opens Farm Overview.

Extract the supplied `DairySense-landing-assets.zip` into the repository root. It contains `public/landing/index.html`, bundled JavaScript and CSS, and the original WebP artwork. Do not commit the original ZIP's node_modules, npm cache or nested .git directory.

On Windows PowerShell (from the repository root):
```powershell
Expand-Archive -Path "$HOME\Downloads\DairySense-landing-assets.zip" -DestinationPath . -Force
git add public/landing
git commit -m "Install interactive DairySense landing page artwork and build"
git push origin main
```

The Next.js configuration activates the new homepage only when every required asset exists, so a partial upload will not break the current homepage. Restart the development server or rebuild the deployment after installing the files.

Verify that / loads the new landing page, the interactive cow responds to pointer/touch, and /dashboard opens Farm Overview. The existing cattle registry, stable, sensor and backend code remains in place.

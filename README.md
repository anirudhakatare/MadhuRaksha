# MadhuRaksha - static site for Vercel

index.html is the whole app (design, light/dark mode and the model). No server, no build step.

## Deploy on Vercel
1. Push these files to a GitHub repo (index.html must be in the repo root).
2. On vercel.com choose Add New, then Project, and import the repo.
3. Framework Preset: Other. Leave build and output settings empty. Click Deploy.
Every later push to GitHub redeploys automatically.

## Retrain the model (optional)
Inside the training folder run: python export_model.py
It reads diabetes.csv and writes model.json. Copy the printed numbers into the const M = {...} line near the top of the script in index.html.

Research prototype for a college project. Not a medical device.

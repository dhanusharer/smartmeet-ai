@echo off
echo ========================================================
echo Pushing SmartMeet AI v2 to GitHub (dhanusharer)
echo ========================================================

git init
git add .
git commit -m "Deploy SmartMeet AI v2 - Multi-Agent Intelligence Engine"
git branch -M main
git remote add origin https://github.com/dhanusharer/smartmeet-ai.git
git push -u origin main

echo ========================================================
echo Done! Now go to https://vercel.com/new to deploy in 1 click!
echo ========================================================
pause

# ClassRescue
Timetable disruption manager built for AIgnite 2026 (ACES, Computer Engineering, JSPM's RSCOE, Pune).
Language understanding is rule-based JavaScript; no API, key or backend. Data is kept in LocalStorage.

## Run
Install Node.js 18 or newer, unzip, open a terminal in the ClassRescue folder:

    npm install
    npm run dev       # open http://localhost:5173
    npm run build     # production files in dist/
    npm run preview

## Demo test
1. Reset Demo.
2. Report "Patil sir is on leave after 11". SY-B DSA is affected.
3. Suggested Solutions: Deshmukh is recommended (Joshi is also valid). Click Approve & Apply Change.
4. Copy or regenerate the notice in Student Notices.
5. Report "Lab 2 PCs are down today". No valid solution (Lab 1 is free only 12–1).
6. Reload the page: changes remain.
Also try the same message with a "?" (no duplicate is added) and "Patil is absent" (asks for the time).

## Host on Vercel
Push the folder to a GitHub repository, then in vercel.com choose Add New > Project, import it, keep the Vite preset and Deploy.
Or run `npx vercel` inside the folder.

## Limits
One day, one teacher or room per message, English phrases only.

# Osama Shahid — Portfolio

AI Data Engineer portfolio. Interactive 3D data-stream hero (Three.js), buttery smooth scrolling (Lenis + GSAP ScrollTrigger), custom cursor, magnetic buttons, animated counters.

**Live:** https://osamazaidi.com

## Projects featured

- **SparkLens** — https://sparklens.osamazaidi.com — client-side Spark event-log viewer (case study: /projects/spark-event-log-viewer/)
- **sql-rag** — https://sql-rag.osamazaidi.com — natural-language to SQL studio (case study: /projects/text-to-sql-rag/)
- **pharma-rag** — https://pharma-rag.osamazaidi.com — pharmaceutical Q&A over DailyMed drug labels (case study: /projects/pharma-rag/)
- **RAGDrop** — https://ragdrop.osamazaidi.com — ephemeral chat-with-your-CSV RAG (case study: /projects/ragdrop/)
- **PrivateWire** — personal WireGuard VPN (Kotlin client + server provisioning)
- **OsuConnect** — https://osuconnect.osamazaidi.com — self-hosted chat platform

## Structure

- `index.html` — homepage: profile, experience, projects, skills, writing index
- `projects/` — project case-study pages (SEO landing pages for each tool)
- `blog/` — technical articles on Spark, Databricks and AWS data engineering
- `css/style.css` — homepage themes and layout; `css/article.css` — article/project pages
- `robots.txt`, `sitemap.xml`, `vercel.json` — SEO + canonical-host redirects (www and *.vercel.app → osamazaidi.com)
- `js/main.js` — smooth scroll, reveals, counters, cursor, nav
- `js/hero3d.js` — Three.js particle stream background (ES module)
- `assets/photo.jpg` — profile photo (compressed for web)
- `assets/Osama_Shahid_Resume.pdf` — current one-page CV

## Deploy

Static site, no build step. This repo is connected to the `osama-shahid-portfolio` Vercel project — every push to `main` auto-deploys to production at osamazaidi.com.

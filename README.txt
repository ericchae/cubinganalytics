MMEGA website
===========

What is in this folder
  index.html     About page: introduction, what MEGA is, methodology, scoreboard
  top100.html    Top 100 table
  check.html     Look up any WCA ID
  assets/        styles, scripts, fonts
  data/          the numbers the pages show (this is the only part that changes)

See it on your own computer
  Double-click index.html. It works without any server.
  The data in this folder is SAMPLE DATA (made-up cubers) so you can see the design.
  The scoreboard on the About page uses the real test results from your own run.

Put in the real data
  1. Run the notebook (ega_model_and_site_data.ipynb) in Google Colab, Runtime -> Run all.
  2. Step 8 downloads ega_site_data.zip. Unzip it. It contains a folder called data.
  3. Delete the data folder in this website folder and put the new one in its place.
     The yellow "sample data" bar disappears by itself.
  4. Open index.html again and check the Top 100 page.

Publish it for free
  Any "static site" host works, because this site is only plain files:
  GitHub Pages, Netlify (drag the whole folder onto Netlify Drop), or Cloudflare Pages.
  Upload this whole folder (index.html must be at the top level) and the host gives you
  a free web address. A custom domain name is the only thing that costs money.

Keeping it fresh
  The WCA updates its results regularly. To refresh MEGA, run the notebook again,
  replace the data folder, and upload the folder again. Takes about 15 to 20 minutes.

Required credit (already in the footer of every page)
  This information is based on competition results owned and maintained by the World Cube
  Association, published at https://worldcubeassociation.org/results as of <export date>.

Automatic weekly update (GitHub Actions)
  .github/workflows/update-data.yml runs four times a day (03:23, 09:23, 15:23 and 21:23 UTC; GitHub often starts scheduled runs late), after the WCA's daily export (and any time you press
  "Run workflow" on the repository's Actions tab). It downloads the latest WCA export, runs
  pipeline/mega_model_and_site_data.ipynb, checks the result with pipeline/check_and_install.py,
  replaces the data folder and commits it. GitHub Pages then republishes the site.
  If the check fails, nothing is replaced and the run shows a red cross.

Past rankings (date picker on the Top 100 page)
  Step 9 of the notebook trains one model per calendar year, using only results known before
  1 January of that year, and writes one small file per year to data/hist/. The page loads a
  year only when someone picks a date in it. If data/hist/ is missing, the date picker hides itself.
  Warning thresholds ("Limited data" / "Very limited data") are the LIMITED and VERY_LIMITED
  constants at the top of Step 9.

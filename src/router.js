// /writing and /writing/<post> are the blog; everything else is the portfolio.
// Loading them separately keeps Three.js off the blog pages.
if (/^\/writing(\/|$)/.test(location.pathname)) import('./writing.js')
else import('./main.js')

export default function PortfolioDataStatus({ status = "demo", retry, hasFallback = true }) {
  if (status === "ready" || status === "demo") return null;
  const message = status === "loading" ? "Loading current portfolio data."
    : status === "empty" ? "No live content yet." : "Live content is temporarily unavailable.";
  return (
    <div className="portfolio-data-status" role="status">
      <span>{message}{hasFallback ? " Showing the previous public portfolio." : ""}</span>
      {status === "error" && <button type="button" onClick={retry}>Retry live data</button>}
    </div>
  );
}

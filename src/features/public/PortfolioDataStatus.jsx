export default function PortfolioDataStatus({ status = "demo", retry, hasFallback = true }) {
  if (status === "ready" || status === "demo" || (hasFallback && status !== "error")) return null;
  // Static content already covers loading and empty states; keep those transitions silent.
  const message = status === "loading" ? "Loading current portfolio data."
    : status === "empty" ? "No live content yet." : "Live content is temporarily unavailable.";
  return (
    <div className="portfolio-data-status" role="status">
      {!hasFallback && <span>{message}</span>}
      {status === "error" && <button type="button" onClick={retry}>Retry live data</button>}
    </div>
  );
}

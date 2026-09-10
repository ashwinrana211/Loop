export function FullPageLoader() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        fontFamily: "sans-serif",
        color: "var(--color-text-muted)",
      }}
    >
      Loading...
    </div>
  );
}

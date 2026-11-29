// Page background: a faint spec-sheet grid, registration marks, and one warm floor. Static, so it costs nothing to scroll.
export default function Backdrop() {
  return (
    <div className="bd" aria-hidden="true">
      <i className="bd-floor" />
      <i className="bd-grid" />
      <i className="bd-marks" />
    </div>
  )
}

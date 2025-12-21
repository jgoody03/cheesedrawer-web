// src/components/ToggleSwitch.jsx
export default function ToggleSwitch({ checked, onChange, label }) {
  return (
    <label className="toggle-row">
      <span className="toggle-label">{label}</span>
      <button
        type="button"
        className={`toggle-switch ${checked ? "toggle-switch-on" : ""}`}
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
      >
        <span className="toggle-knob" />
      </button>
    </label>
  );
}

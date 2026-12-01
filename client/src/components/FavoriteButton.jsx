import "./FavoriteButton.css";

export default function FavoriteButton({ pressed, disabled, onClick, saved = true }) {
  const label = pressed ? "Unfavorite" : "Favorite";
  return (
    <button
      type="button"
      className="job-favorite"
      aria-label={label}
      aria-pressed={pressed}
      title={saved ? label : "Save this job to favorite it"}
      disabled={!saved || disabled}
      onClick={onClick}
    >
      <span aria-hidden="true">{pressed ? "\u2665" : "\u2661"}</span>
    </button>
  );
}

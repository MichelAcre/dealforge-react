const PlatformDropdown = ({ selectedPlatform, onChange }) => {
  const platforms = [
    { name: "Steam", icon: "bi-steam" },
    { name: "Xbox", icon: "bi-xbox" },
    { name: "Playstation", icon: "bi-playstation" },
    { name: "Nintendo", icon: "bi-nintendo-switch" },
  ];

  const selected = platforms.find(
    (platform) => platform.name === selectedPlatform
  );

  return (
    <div className="dropdown">
      <button
        className="btn btn-dark dropdown-toggle"
        type="button"
        data-bs-toggle="dropdown"
        aria-expanded="false"
      >
        <i className={`bi ${selected?.icon} me-2`}></i>
        {selectedPlatform}
      </button>

      <ul className="dropdown-menu">
        {platforms
          .filter((platform) => platform.name !== selectedPlatform)
          .map((platform) => (
            <li key={platform.name}>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => onChange(platform.name)}
              >
                <i className={`bi ${platform.icon} me-2`}></i>
                {platform.name}
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
};

export default PlatformDropdown;
const SearchBar = ({ search = "", onSearchChange, onSearchSubmit }) => {
  return (
    <div className="d-flex gap-2" style={{ maxWidth: 500 }}>
      <div className="position-relative flex-grow-1">
        <input
          className="df-search"
          placeholder="Seu próximo jogo..."
          value={search}
          onChange={(e) => onSearchChange?.(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSearchSubmit?.()}
          style={{ paddingRight: '3rem' }}
        />
        <button
          type="button"
          onClick={() => onSearchSubmit?.()}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <i className="bi bi-search" style={{ color: 'var(--df-orange)', fontSize: '1.1rem' }} />
        </button>
      </div>
      <button type="button" className="df-search-btn" onClick={() => onSearchSubmit?.()}>
        <i className="bi bi-sliders" />
      </button>
    </div>
  );
};

<<<<<<< HEAD
export default SearchBar;
=======
export default SearchBar;






>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38

import React from 'react';

const SearchBar = () => {
  return (
    <div className="d-flex gap-2" style={{ maxWidth: 500 }}>
        <div className="position-relative flex-grow-1">
            <input
                className="df-search"
                placeholder="Seu próximo jogo..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                style={{ paddingRight: '3rem' }}
            />
            <button onClick={handleSearch} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}>
                <i className="bi bi-search" style={{ color: 'var(--df-orange)', fontSize: '1.1rem' }} />
            </button>
            </div>
        <button className="df-search-btn" onClick={handleSearch}><i className="bi bi-sliders" /></button>
    </div>
  );
};

export default SearchBar;










import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BULLET_STYLES, NUMBER_STYLES } from './listStylesData';

export default function ListDropdown({ mode, activeStyle, onSelect, onHover, onHoverEnd, onClose }) {
  const [search, setSearch] = useState('');
  const menuRef = useRef(null);
  const data = mode === 'bullet' ? BULLET_STYLES : NUMBER_STYLES;

  const [recent, setRecent] = useState([]);
  useEffect(() => {
    const saved = localStorage.getItem(`recent_${mode}_styles`);
    if (saved) {
      try {
        setRecent(JSON.parse(saved));
      } catch (e) {
        setRecent([]);
      }
    }
  }, [mode]);

  const filteredData = useMemo(() => {
    const lowerSearch = search.toLowerCase();
    if (!search.trim()) return data;
    return data.map(group => ({
      ...group,
      items: group.items.filter(item =>
        item.name.toLowerCase().includes(lowerSearch) ||
        item.symbol.toLowerCase().includes(lowerSearch)
      )
    })).filter(group => group.items.length > 0);
  }, [search, data]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    const onDoc = (e) => {
      if (!menuRef.current || menuRef.current.contains(e.target)) return;
      onClose();
    };
    document.addEventListener('mousedown', onDoc, true);
    return () => document.removeEventListener('mousedown', onDoc, true);
  }, [onClose]);

  const handleItemSelect = (item) => {
    const newRecent = [item, ...recent.filter(r => r.id !== item.id)].slice(0, 5);
    setRecent(newRecent);
    localStorage.setItem(`recent_${mode}_styles`, JSON.stringify(newRecent));
    onSelect(item);
  };

  const handleMenuLeave = () => {
    if (onHoverEnd) onHoverEnd();
  };

  return (
    <div
      ref={menuRef}
      className="list-dropdown-menu"
      style={{ zIndex: 9999 }}
      onClick={e => e.stopPropagation()}
      onMouseLeave={handleMenuLeave}
    >
      <div className="list-dropdown-search">
        <input
          autoFocus
          placeholder="Search styles..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      <div className="list-dropdown-content custom-scrollbar" style={{ maxHeight: 340, overflowY: 'auto' }}>
        {recent.length > 0 && !search && (
          <div className="list-dropdown-group">
            <div className="list-dropdown-header">Recent</div>
            {recent.map(item => (
              <Item key={`recent-${item.id}`} item={item} active={activeStyle === item.id} onSelect={handleItemSelect} onHover={onHover} />
            ))}
            <div className="list-dropdown-divider" />
          </div>
        )}

        {filteredData.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: 12 }}>
            No matching styles found
          </div>
        ) : (
          filteredData.map(group => (
            <div key={group.group} className="list-dropdown-group">
              <div className="list-dropdown-header">{group.group}</div>
              {group.items.map(item => (
                <Item key={item.id} item={item} active={activeStyle === item.id} onSelect={handleItemSelect} onHover={onHover} />
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Item({ item, active, onSelect, onHover }) {
  return (
    <div
      className={`list-dropdown-item ${active ? 'active' : ''}`}
      onClick={() => onSelect(item)}
      onMouseEnter={() => onHover(item)}
    >
      <div className="list-dropdown-symbol" style={{ minWidth: 32 }}>
        {item.symbol.length > 4 ? item.symbol.split(' ')[0] : item.symbol}
      </div>
      <div className="list-dropdown-name">{item.name}</div>
      <div className="list-dropdown-preview" dir={item.rtl ? 'rtl' : 'ltr'}>{item.preview}</div>
    </div>
  );
}

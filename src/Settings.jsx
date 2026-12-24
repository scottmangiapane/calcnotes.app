import { useContext } from 'react';

import { AppContext } from './App';
import { PRECISIONS } from './format-output';
import { AUTO_THEMES, THEMES } from './themes';

import './Menu.css';
import './Settings.css';

const DESCRIPTIONS = {
  auto: 'Two decimals, more for small values',
  full: 'Up to 15 significant figures',
};

function precisionLabel(precision) {
  if (precision === 'auto') {
    return 'Auto';
  }
  if (precision === 'full') {
    return 'Full';
  }
  return (precision === 0) ? '0' : '0.' + '0'.repeat(precision);
}

function Option({ description, label, onSelect, selected }) {
  return (
    <button
      aria-pressed={ selected }
      className={ selected ? 'menu-option menu-option-selected settings-option' : 'menu-option settings-option' }
      onClick={ onSelect }
      type='button'>
      <span>{ label }</span>
      <span className='settings-description'>{ description }</span>
    </button>
  );
}

// Auto shows its dark theme on the left and its light theme on the right.
function Swatch({ id }) {
  if (id === 'auto') {
    return (
      <span className='settings-swatch' data-theme={ AUTO_THEMES.dark }>
        <span className='settings-swatch settings-swatch-right' data-theme={ AUTO_THEMES.light } />
      </span>
    );
  }
  return <span className='settings-swatch' data-theme={ id } />;
}

function ThemeOption({ id, label, onSelect, selected }) {
  return (
    <button
      aria-pressed={ selected }
      className={ selected ? 'menu-option menu-option-selected settings-theme' : 'menu-option settings-theme' }
      onClick={ onSelect }
      type='button'>
      <Swatch id={ id } />
      <span>{ label }</span>
    </button>
  );
}

function Settings({ onSelect }) {
  const { state, dispatch } = useContext(AppContext);

  function select(type, data) {
    dispatch({ type, data });
    onSelect?.();
  }

  return (
    <>
      <span className='menu-heading'>Rounding</span>
      { PRECISIONS.map((precision) => (
        <Option
          key={ precision }
          description={ DESCRIPTIONS[precision] }
          label={ precisionLabel(precision) }
          onSelect={ () => select('UPDATE_PRECISION', precision) }
          selected={ precision === state.precision } />
      )) }
      <span className='menu-divider' />
      <span className='menu-heading'>Thousands</span>
      { [false, true].map((separators) => (
        <Option
          key={ String(separators) }
          label={ separators ? '1,000' : '1000' }
          onSelect={ () => select('UPDATE_SEPARATORS', separators) }
          selected={ separators === state.separators } />
      )) }
      <span className='menu-divider' />
      <span className='menu-heading'>Theme</span>
      <span className='settings-themes'>
        { THEMES.map(({ id, label }) => (
          <ThemeOption
            key={ id }
            id={ id }
            label={ label }
            onSelect={ () => select('UPDATE_THEME', id) }
            selected={ id === state.theme } />
        )) }
      </span>
    </>
  );
}

export default Settings;

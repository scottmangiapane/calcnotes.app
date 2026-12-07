import { useContext, useId, useRef } from 'react';

import { AppContext } from './App';
import { PRECISIONS } from './format-output';

import './SettingsMenu.css';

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
      className={ selected ? 'settings-menu-option settings-menu-option-selected' : 'settings-menu-option' }
      onClick={ onSelect }
      type='button'>
      <span>{ label }</span>
      <span className='settings-menu-description'>{ description }</span>
    </button>
  );
}

function SettingsMenu() {
  const id = useId();
  const popoverRef = useRef(null);
  const { state, dispatch } = useContext(AppContext);

  function select(type, data) {
    dispatch({ type, data });
    popoverRef.current.hidePopover();
  }

  return (
    <span className='settings-menu'>
      <button
        aria-label='Settings'
        className='settings-menu-button'
        popoverTarget={ id }
        title='Settings'
        type='button'>
        <svg aria-hidden='true' height='16' viewBox='0 0 24 24' width='16'>
          <path
            d='M10.23 4.61L10.67 2.09A10 10 0 0 1 13.33 2.09L13.77 4.61A7.6 7.6 0 0 1 15.97 5.52L18.07 4.05A10 10 0 0 1 19.95 5.93L18.48 8.03A7.6 7.6 0 0 1 19.39 10.23L21.91 10.67A10 10 0 0 1 21.91 13.33L19.39 13.77A7.6 7.6 0 0 1 18.48 15.97L19.95 18.07A10 10 0 0 1 18.07 19.95L15.97 18.48A7.6 7.6 0 0 1 13.77 19.39L13.33 21.91A10 10 0 0 1 10.67 21.91L10.23 19.39A7.6 7.6 0 0 1 8.03 18.48L5.93 19.95A10 10 0 0 1 4.05 18.07L5.52 15.97A7.6 7.6 0 0 1 4.61 13.77L2.09 13.33A10 10 0 0 1 2.09 10.67L4.61 10.23A7.6 7.6 0 0 1 5.52 8.03L4.05 5.93A10 10 0 0 1 5.93 4.05L8.03 5.52A7.6 7.6 0 0 1 10.23 4.61ZM15.2 12a3.2 3.2 0 1 0 -6.4 0a3.2 3.2 0 1 0 6.4 0Z'
            fill='currentColor'
            fillRule='evenodd' />
        </svg>
      </button>
      <span ref={ popoverRef } id={ id } className='settings-menu-list' popover='auto'>
        <span className='settings-menu-heading'>Rounding</span>
        { PRECISIONS.map((precision) => (
          <Option
            key={ precision }
            description={ DESCRIPTIONS[precision] }
            label={ precisionLabel(precision) }
            onSelect={ () => select('UPDATE_PRECISION', precision) }
            selected={ precision === state.precision } />
        )) }
        <span className='settings-menu-divider' />
        <span className='settings-menu-heading'>Thousands</span>
        { [false, true].map((separators) => (
          <Option
            key={ String(separators) }
            label={ separators ? '1,000' : '1000' }
            onSelect={ () => select('UPDATE_SEPARATORS', separators) }
            selected={ separators === state.separators } />
        )) }
      </span>
    </span>
  );
}

export default SettingsMenu;
